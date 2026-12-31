"""Paso 2 del 3D: convierte lo que saca tres-extrae.cjs en assets/3d/{mapa}.json y sus texturas.

El relieve se ajusta a la altura real (y) de los puntos que publica tarkov.dev: apariciones, loot, llaves…
La altura de cada edificio sale de los puntos que tiene dentro; si no hay ninguno, se estima por su tamaño.
Uso: python3 scripts/tres-monta.py <carpeta de trabajo> [mapa …]
"""
import base64, json, math, os, sys
from multiprocessing import Pool
import cv2, numpy as np
from scipy.interpolate import RBFInterpolator
from scipy.ndimage import gaussian_filter, distance_transform_edt, map_coordinates
from scipy.spatial import cKDTree
from shapely import make_valid
from shapely.geometry import LineString, MultiPoint, Point, Polygon
from shapely.ops import unary_union
from shapely.prepared import prep
from shapely.strtree import STRtree

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SALE = os.path.join(RAIZ, "assets", "3d")
IDX = json.load(open(os.path.join(RAIZ, "data", "en", "index.json")))
# Altura de los bloques sin puntos dentro, en los mapas urbanos: (mínimo, máximo)
ALTOS = {"streets-of-tarkov": (11, 21), "ground-zero": (16, 34)}
ARBOL = {"woods": 1 / 85, "lighthouse": 1 / 170, "interchange": 1 / 170, "customs": 1 / 14, "shoreline": 1 / 26, "reserve": 1 / 12, "terminal": 1 / 40}


# Color exacto con que tres-extrae.cjs dibuja cada superficie → material
PLANO = {"tierra": 0x3B3D33, "bosque": 0x2B3026, "losa": 0x7D7B70, "calle": 0x73716A, "roca": 0x5B594F, "asfalto": 0x55544D, "grava": 0x665B48, "camino": 0x73654C, "via": 0x8F6148, "nave": 0x403F39, "madera": 0x61482F}


def b64(a):
    return base64.b64encode(a.tobytes()).decode()


def polis(g):
    if g.is_empty:
        return []
    if g.geom_type == "Polygon":
        return [g]
    return [p for x in getattr(g, "geoms", []) for p in polis(x)]


def relleno(f):
    """Polígono con agujeros a partir de los subtrazos (regla «nonzero» o «evenodd»)."""
    ps = []
    for _, p in f["p"]:
        if len(p) > 2:
            q = Polygon(p)
            if q.area > 0.02:
                ps.append((q.exterior.is_ccw, q if q.is_valid else make_valid(q)))
    if not ps:
        return None
    ps.sort(key=lambda t: -t[1].area)
    out = ps[0][1]
    s0 = ps[0][0]
    for s, q in ps[1:]:
        out = out.difference(q) if (f["fr"] == "evenodd" or s != s0) and out.intersects(q) else out.union(q)
    return out


def lineas(f):
    for z, p in f["p"]:
        if z and len(p) > 1:
            p = p + [p[0]]
        if len(p) > 1:
            l = LineString(p)
            if l.length > 0.2:
                yield l


def puntos(o, out):
    if isinstance(o, list):
        if len(o) >= 3 and all(type(v) in (int, float) for v in o[:3]):
            out.add(tuple(o[:3]))
        else:
            for x in o:
                puntos(x, out)
    elif isinstance(o, dict):
        for x in o.values():
            puntos(x, out)


def junta(mapa):
    P = set()
    for v in mapa["variants"]:
        for modo in ("pvp", "pve", "season"):
            f = os.path.join(RAIZ, "data", "en", modo, v["id"] + ".json")
            if os.path.exists(f):
                j = json.load(open(f))
                for k in ("spawns", "bosses", "extracts", "containers", "loose", "quests", "locks", "switches", "guns", "btr"):
                    puntos(j.get(k), P)
    return np.array(sorted(P), float)


def en_ext(e, x, z):
    if not e.get("bounds"):
        return True
    return any(min(a[0], b[0]) <= x <= max(a[0], b[0]) and min(a[1], b[1]) <= z <= max(a[1], b[1]) for a, b, *_ in e["bounds"])


def planta_de(geo, x, y, z):
    for i, f in enumerate(geo.get("floors", [])):
        if any(e["height"][0] <= y <= e["height"][1] and en_ext(e, x, z) for e in f["ext"]):
            return i
    return -1


def monta(slug):
    R = json.load(open(os.path.join(ENTRA, slug + ".json")))
    geo, mapa = R["geo"], next(m for m in IDX["maps"] if m["slug"] == slug)
    P = junta(mapa)
    M = np.array([[R["m"][0], R["m"][1]], [R["m"][2], R["m"][3]]])
    O, Mi = np.array(R["O"]), np.linalg.inv(M)
    W, H = R["caja"][2:]
    px = lambda a: (np.asarray(a, float) - O) @ Mi.T  # mundo → píxel
    esc = abs(np.linalg.det(M)) ** 0.5  # metros por píxel
    img = cv2.imread(os.path.join(ENTRA, slug + ".png"), cv2.IMREAD_UNCHANGED)
    sal = {"m": [round(float(v), 7) for v in (O[0], M[0, 0], M[0, 1], O[1], M[1, 0], M[1, 1])], "wh": [W, H], "cosas": [], "capas": []}
    rng = np.random.default_rng(7)

    def mascara(g, k=1.0):
        a = np.zeros((int(H * k), int(W * k)), np.uint8)
        for p in polis(g):
            cv2.fillPoly(a, [np.round(px(p.exterior.coords) * k).astype(np.int32)] + [np.round(px(i.coords) * k).astype(np.int32) for i in p.interiors], 255)
        return a

    def anillos(p, tol):
        q = p.simplify(tol)
        if q.is_empty or q.area < 0.05 or q.geom_type != "Polygon":
            return None
        f = lambda c: [int(round(v * 10)) for x in list(c)[:-1] for v in x]
        return [f(q.exterior.coords)] + [f(i.coords) for i in q.interiors if Polygon(i).area > 0.3]

    def pon(tipo, planta, y0, y1, g, tol=0.08):
        for p in polis(g):
            a = anillos(p, tol)
            if a:
                sal["cosas"].append([tipo, planta, round(float(y0), 1), round(float(y1), 1), a])

    if not geo.get("svgPath"):
        return por_teselas(slug, R, geo, P, img, sal, px, M, O, esc, W, H)

    # ── Formas por clase y planta
    base, F = geo["svgLayer"], R["formas"]
    planta = {f["svg"]: i for i, f in enumerate(geo["floors"]) if f.get("svg")}
    for f in F:
        f["pl"] = -1 if f["g"] == base or f.get("con") == base else planta.get(f["g"], -2)
    tiene = lambda f, *c: any(x in f["c"] for x in c)
    une = lambda fs: unary_union([g for g in map(relleno, fs) if g is not None]) if fs else Polygon()
    suelo_ = [f for f in F if f["pl"] == -1]
    # en el SVG manda el orden: la tierra dibujada después tapa el agua
    agua, seco = Polygon(), Polygon()
    for f in suelo_:
        if tiene(f, "water", "land", "rock", "tarmac") and not tiene(f, "wall", "road_tarmac"):
            g = relleno(f)
            if g is None:
                continue
            g = unary_union(polis(g.buffer(0)))
            if tiene(f, "water"):
                agua, seco = agua.union(g), seco.difference(g)
            else:
                agua, seco = agua.difference(g), seco.union(g)
    if slug not in ALTOS and not agua.is_empty:
        agua = agua.intersection(unary_union([p for p in polis(seco) if p.area > 4000]).buffer(300).buffer(-170)).buffer(0)
    piso0 = une([f for f in suelo_ if tiene(f, "floor")])
    edif = [f for f in suelo_ if tiene(f, "building", "misc", "locked") and not tiene(f, "wall", "floor")]
    ed = unary_union([g for g in map(relleno, edif) if g is not None]).difference(piso0.buffer(0.05)) if edif else Polygon()
    ed = unary_union([p.buffer(0) for p in polis(ed) if p.area > 1.2])
    roca = une([f for f in suelo_ if tiene(f, "rock")]).difference(ed.buffer(1))
    interior = slug == "factory"
    ancho = lambda f: float(f["s"].replace("px", "") or 1) if f.get("s") else 1
    svgm = max(abs(geo["bounds"][0][0] - geo["bounds"][1][0]) / 1000, 0.2)
    vias = unary_union([l.buffer(max(2.5, ancho(f) * 0.55) + 2) for f in suelo_ if tiene(f, "road_tarmac", "road_gravel", "railroad") for l in lineas(f)] or [Polygon()])

    # ── Suelo pintado: se rellenan los huecos de agua, edificios y pisos
    al = img[:, :, 3] > 90
    def pinta(g):
        return mascara(g) > 0
    q1 = pinta(unary_union([ed, piso0]).buffer(0.6))
    q2 = mascara(agua) > 0
    masc = (al | q1 | q2).astype(np.uint8) * 255
    # se tapan los huecos interiores y las calas sin dibujar entre la orilla y el agua
    cierre = max(3, int({"woods": 70, "reserve": 26}.get(slug, 6) / esc / 2)) | 1
    peq = cv2.copyMakeBorder(cv2.resize(masc, None, fx=0.25, fy=0.25, interpolation=cv2.INTER_AREA), 80, 80, 80, 80, cv2.BORDER_CONSTANT)
    peq = cv2.morphologyEx(peq, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (cierre // 2 | 1, cierre // 2 | 1)))[80:-80, 80:-80]
    masc = np.maximum(masc, np.where(cv2.resize(peq, (W, H), interpolation=cv2.INTER_LINEAR) > 170, 255, 0).astype(np.uint8))
    hue, _ = cv2.findContours(masc, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE); cv2.drawContours(masc, hue, -1, 255, -1)
    if not interior and slug not in ALTOS:  # fuera las vías y caminos que asoman solos
        k9 = int(10 / esc) | 1
        masc = cv2.morphologyEx(masc, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k9, k9)))
    n, lab, st, _ = cv2.connectedComponentsWithStats(masc)
    masc = np.where(np.isin(lab, [i for i in range(1, n) if st[i, 4] * esc * esc > (30 if W * esc < 300 else 250)]), 255, 0).astype(np.uint8)

    # lo que queda fuera del terreno no se levanta
    tierra_ = lambda p: masc[tuple(np.clip(np.round(px([p.representative_point().coords[0]])[0]).astype(int), 0, [W - 1, H - 1])[::-1])] > 0
    ed = unary_union([p for p in polis(ed) if tierra_(p)] or [Polygon()])
    roca = unary_union([p for p in polis(roca) if tierra_(p)] or [Polygon()])

    # ── Relieve
    Pl = np.array([planta_de(geo, x, y, z) for x, y, z in P])
    tapa = prep(unary_union([ed, piso0]).buffer(1.5))
    fuera = np.array([not tapa.contains(Point(x, z)) for x, _, z in P])
    c = P[(Pl == -1) & (np.abs(P[:, 1]) < 200)]
    peso = np.where(fuera[(Pl == -1) & (np.abs(P[:, 1]) < 200)], 1.0, 0.0)
    # en cada celda de 9 m, el punto más bajo: el suelo, no los tejados
    celda, celdas = max(5.0, min(9.0, W * esc / 60)), {}
    for (x, y, z), w in zip(c, peso):
        k = (int(x // celda), int(z // celda))
        if k not in celdas or (w, -y) > (celdas[k][3], -celdas[k][1]):
            celdas[k] = (x, y, z, w)
    c = np.array(list(celdas.values()))
    for vuelta in range(5):
        rbf = RBFInterpolator(c[:, [0, 2]], c[:, 1], kernel="linear", smoothing=6 + 10 * (4 - vuelta), neighbors=min(90, len(c)))
        res = c[:, 1] - rbf(c[:, [0, 2]])
        t = cKDTree(c[:, [0, 2]]); _, v = t.query(c[:, [0, 2]], k=min(9, len(c)))
        med = np.median(c[v, 1], axis=1)
        ok = (c[:, 1] - med < 4.2 - 0.5 * vuelta) & (res < 3) & (c[:, 1] - med > -9)
        if ok.sum() < 12 or ok.all():
            break
        c = c[ok]
    paso = max(1.0, max(W, H) * esc / 230)
    nx, ny = int(W * esc / paso) + 2, int(H * esc / paso) + 2
    gx, gy = np.meshgrid(np.linspace(0, W, nx), np.linspace(0, H, ny))
    G = np.stack([gx.ravel(), gy.ravel()], 1) @ M.T + O
    rbf = RBFInterpolator(c[:, [0, 2]], c[:, 1], kernel="linear", smoothing=6, neighbors=min(70, len(c)))
    y = rbf(G).reshape(ny, nx)
    y = np.clip(y, c[:, 1].min() - 4, c[:, 1].max() + 4)
    y = gaussian_filter(y, 1.3)
    cerca = cKDTree(c[:, [0, 2]]).query(G)[0].reshape(ny, nx)
    kg = nx / W
    red = lambda g: cv2.resize(mascara(g), (nx, ny), interpolation=cv2.INTER_AREA) > 100
    # montes: la roca grande abomba el terreno donde no hay puntos que digan lo contrario
    if slug == "factory":
        y[:] = np.median(y)
    grande = unary_union([p for p in polis(roca.buffer(0.5)) if p.area > 260] or [Polygon()])
    if not grande.is_empty:
        d = distance_transform_edt(red(grande)) * paso
        y += gaussian_filter(np.minimum(d * 0.75, 20) * np.clip((cerca - 6) / 28, 0, 1), 1.1)
    aguas = []
    for p in sorted(polis(agua), key=lambda q: -q.area):
        if p.area < 12:
            continue
        m = red(p)
        orilla = cv2.dilate(m.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool) & ~m
        tierra = orilla & (cv2.resize(masc, (nx, ny), interpolation=cv2.INTER_AREA) > 100)
        n2 = float(np.percentile(y[tierra], 22)) if tierra.sum() > 3 else float(np.percentile(y, 3))
        if p.area > 20000:
            n2 = min(n2, float(np.percentile(y[tierra], 8)) if tierra.sum() > 3 else n2)
        hondo = np.minimum(distance_transform_edt(m) * paso * 0.35, 3.0) + 0.7
        y = np.where(m, n2 - hondo, y)
        y = np.where(orilla, np.minimum(np.maximum(y, n2 + 0.15), n2 + 3.5), y)
        a = anillos(p, 0.5)
        if a:
            aguas.append([round(n2, 1), a])
    y = np.where(red(agua), y, gaussian_filter(y, 0.6))
    sal["agua"] = aguas
    for g in (relleno(f) for f in suelo_ if tiene(f, "wood")):
        if g is not None and g.intersects(agua):  # muelles
            n2 = min(aguas, key=lambda a: Polygon(np.array(a[1][0]).reshape(-1, 2) / 10).buffer(0).distance(g))[0]
            pon(1, -1, n2 - 0.4, n2 + 0.9, g, 0.2)
    alt = lambda X, Z: map_coordinates(y, [(px([[X, Z]])[0][1]) * (ny - 1) / H, (px([[X, Z]])[0][0]) * (nx - 1) / W][0:2], order=1, mode="nearest")
    def suelo(p):
        q = np.array(p.exterior.coords)[:: max(1, len(p.exterior.coords) // 24)]
        u = px(q)
        return map_coordinates(y, [u[:, 1] * (ny - 1) / H, u[:, 0] * (nx - 1) / W], order=1, mode="nearest")

    # ── Edificios macizos
    arb = STRtree([Point(x, z) for x, _, z in P])
    lo, hi = ALTOS.get(slug, (0, 0))
    for p in polis(ed):
        s = suelo(p)
        pp = p.buffer(0.4)
        dentro = P[[i for i in arb.query(pp) if pp.contains(Point(P[i, 0], P[i, 2]))]]
        dentro = dentro[(dentro[:, 1] > s.min() - 2) & (dentro[:, 1] < s.min() + 60)] if len(dentro) else dentro
        a = p.area
        if interior:
            h = 2.6
        elif a < 14: h = 2.5
        elif a < 60: h = 3.0
        elif a < 220: h = 4.4
        elif a < 900: h = 6.5
        else: h = 8.5
        if lo and a > 120:
            h = lo + (hi - lo) * float(rng.random())
        if len(dentro):
            h = max(h, min(48.0, np.percentile(dentro[:, 1], 96) - s.min() + 2.8))
        pon(0, -1, s.min() - 1.2, s.min() + h, p, 0.12)

    for p in polis(une([f for f in suelo_ if tiene(f, "plane", "chopper")])):  # restos de avión y helicóptero: bajos y metálicos
        s = suelo(p)
        pon(9, -1, s.min() - 0.3, float(np.median(s)) + min(3.2, 1.2 + p.area ** 0.5 * 0.12), p, 0.1)

    # ── Interiores: suelo de cada estancia y tabiques
    def interiores(fs, pl):
        cuartos = une([f for f in fs if (tiene(f, "floor") or pl != -1 and tiene(f, "cement", "tarmac")) and not tiene(f, "wall")])
        cerr = une([f for f in fs if tiene(f, "locked")])
        cuartos = unary_union([cuartos, cerr])
        if cuartos.is_empty:
            return
        huella = cuartos.buffer(0.75, join_style=2).buffer(-0.45, join_style=2)
        esca = une([f for f in fs if tiene(f, "stairs")])
        bloques = une([f for f in fs if tiene(f, "building") and not tiene(f, "wall")]) if pl != -1 or interior else Polygon()
        muros = unary_union([l.buffer(0.14, cap_style=2) for f in fs if tiene(f, "wall") for l in lineas(f)] or [Polygon()])
        for h in polis(huella):
            z = h.representative_point()
            dentro = P[[i for i in arb.query(h) if h.contains(Point(P[i, 0], P[i, 2])) and Pl[i] == pl]] if len(P) else P
            if pl == -1:
                y0 = float(np.median(suelo(h))) + 0.12
                if len(dentro) >= 4:
                    y0 = float(np.clip(np.percentile(dentro[:, 1], 12), y0 - 1.5, y0 + 1.8))
            else:
                es = [e["height"] for e in geo["floors"][pl]["ext"] if en_ext(e, z.x, z.y)] or [geo["floors"][pl]["ext"][0]["height"]]
                a0, a1 = es[0]
                y0 = float(np.percentile(dentro[:, 1], 12)) if len(dentro) >= 3 else a0 if a0 > -500 else a1 - 3.2
                if a0 > -500 and len(dentro) >= 3:
                    y0 = min(max(y0, a0 - 0.5), a0 + 2.5)
            alto = 2.55
            q = h.buffer(0.05)
            pon(1, pl, y0 - 0.25, y0, cuartos.intersection(q).difference(esca), 0.1)
            pon(6, pl, y0 - 0.2, y0 + 0.03, cerr.intersection(q), 0.1)
            pon(2, pl, y0 - 0.3, y0 + alto, h.difference(cuartos.buffer(0.02)).buffer(-0.04).buffer(0.04), 0.1)
            pon(2, pl, y0, y0 + alto, muros.intersection(h.buffer(0.6)), 0.05)
            pon(5, pl, y0, y0 + (1.9 if pl == -1 else alto), unary_union([b for b in polis(bloques.difference(cuartos.buffer(0.1)) if not interior else bloques) if b.area < 2500] or [Polygon()]).intersection(q), 0.1)
            pon(3, pl, y0 - 0.1, y0 + 0.55, esca.intersection(h.buffer(0.6)), 0.1)
    interiores(suelo_, -1)
    for p in polis(une([f for f in suelo_ if tiene(f, "structure")])):  # centro comercial: volumen acristalado
        s = suelo(p)
        pon(7, -1, float(np.median(s)) + 0.2, float(np.median(s)) + 15, p, 0.3)
    for i in sorted(set(planta.values())):
        interiores([f for f in F if f["pl"] == i], i)

    # ── Rocas sueltas, vallas y árboles
    for p in polis(roca):
        if 1.5 < p.area <= 260:
            s = suelo(p)
            pon(4, -1, s.min() - 0.8, float(np.median(s)) + min(5.0, max(0.6, p.area ** 0.5 * 0.32)), p, 0.35)
    sal["valla"] = [[int(round(v * 10)) for q in l.simplify(0.4).coords for v in q] for f in suelo_ if tiene(f, "fence") for l in lineas(f) if l.length > 2]
    bosque = une([f for f in suelo_ if tiene(f, "trees")])
    libre = unary_union([ed.buffer(2.2), piso0.buffer(2), agua.buffer(2), vias, unary_union([p for p in polis(roca) if p.area > 25] or [Polygon()])])
    if slug in ("woods", "lighthouse", "interchange"):
        otros = une([f for f in suelo_ if tiene(f, "gravel", "cement", "tarmac", "wood", "structure", "plane")])
        bosque = une([f for f in suelo_ if tiene(f, "land")]).difference(otros.buffer(3)).buffer(-4)
    elif slug in ("streets-of-tarkov", "ground-zero"):
        bosque = unary_union([p for f in suelo_ if tiene(f, "land") for g in [relleno(f)] if g is not None for p in polis(g) if 25 < p.area < 6000] or [Polygon()]).buffer(-1.2)
    bosque = bosque.difference(libre)
    sitios = []
    if not bosque.is_empty and not interior:
        x0, z0, x1, z1 = bosque.bounds
        n3 = int((x1 - x0) * (z1 - z0) * ARBOL.get(slug, 1 / 70))
        q = np.stack([rng.uniform(x0, x1, n3), rng.uniform(z0, z1, n3)], 1)
        u = np.round(px(q)).astype(int); mk = mascara(bosque) > 0
        # claros naturales: ruido suave que abre y cierra el bosque
        ru = gaussian_filter(rng.standard_normal((64, 64)), 2.2); ru = (ru - ru.min()) / np.ptp(ru)
        ok = (u[:, 0] >= 0) & (u[:, 1] >= 0) & (u[:, 0] < W) & (u[:, 1] < H)
        q, u = q[ok], u[ok]
        r2 = ru[(u[:, 1] * 63 // H), (u[:, 0] * 63 // W)]
        q = q[mk[u[:, 1], u[:, 0]] & (rng.random(len(q)) < 0.35 + r2)]
        # ninguno encima de un punto de interés
        d, _ = cKDTree(P[:, [0, 2]]).query(q)
        sitios = q[d > 2.2][:9000]
    if len(sitios):
        sal["arbol"] = b64(np.round(np.array(sitios) * 10).astype("<i2"))

    # ── Vías y tendidos, que se levantan en 3D siguiendo el plano
    trazos = lambda c, largo: [[int(round(v * 10)) for q in l.simplify(0.25).coords for v in q] for f in suelo_ if tiene(f, c) for l in lineas(f) if l.length > largo]
    sal["via"], sal["tendido"] = trazos("railroad", 6), trazos("powerline", 60)

    col = pinta_suelo(img, W, H, esc, rng, y, q1, q2, cota_de(y), mascara, unary_union([ed, piso0]), roca,
                      une_lineas([l.buffer(1.9) for f in suelo_ if tiene(f, "railroad") for l in lineas(f)]),
                      px(sitios) if len(sitios) else [], (62, 67, 68) if interior else None)
    guarda_tex(slug, np.dstack([col, masc]))

    # ── Canto del bloque
    sal["canto"] = contornos(masc, M, O, 0.4)
    sal["h"] = [nx, ny, b64(np.round(y * 100).clip(-32000, 32000).astype("<i2"))]
    sal["y"] = [round(float(y.min()), 1), round(float(y.max()), 1)]
    return escribe(slug, sal, f"{len(c)} cotas de suelo")


def une_lineas(ls):
    return unary_union(ls or [Polygon()])


def cota_de(y):
    return 10 if np.ptp(y) > 60 else 5 if np.ptp(y) > 18 else 0


def pinta_suelo(img, W, H, esc, rng, y, construido, agua, cota, mascara, macizo, roca, via, arboles, liso):
    """Textura del terreno: cada superficie del plano con su material, sus manchas y su desgaste."""
    ruido = lambda t: cv2.resize(rng.standard_normal((max(2, int(H * esc / t)), max(2, int(W * esc / t)))).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)
    nube = lambda *q: np.clip(sum(ruido(t) * a for t, a in q) * 0.5 + 0.5, 0, 1)
    blur = lambda a, m: cv2.GaussianBlur(a.astype(np.float32), (0, 0), max(0.6, m / esc))
    # a cada píxel, el material del color exacto más cercano (los bordes suavizados no son ningún material)
    q = img[:, :, 2].astype(int) << 16 | img[:, :, 1].astype(int) << 8 | img[:, :, 0]
    ids = np.full((H, W), -1)
    for i, c in enumerate(PLANO.values()):
        ids[(q == c) & (img[:, :, 3] > 250)] = i
    ids[construido & (img[:, :, 3] <= 90)] = list(PLANO).index("losa")
    ids[mascara(via) > 0] = list(PLANO).index("tierra")  # la vía se pinta después, entera
    ij = distance_transform_edt(ids < 0, return_distances=False, return_indices=True)
    ids = ids[tuple(ij)]
    # los límites naturales no son líneas rectas
    X, Y = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))
    dx, dy = (ruido(5) * 1.1 + ruido(16) * 1.6) / esc, (ruido(5) * 1.1 + ruido(16) * 1.6) / esc
    movido = cv2.remap(ids.astype(np.float32), (X + dx).astype(np.float32), (Y + dy).astype(np.float32), cv2.INTER_NEAREST, borderMode=cv2.BORDER_REPLICATE).astype(int)
    blando = np.isin(ids, [list(PLANO).index(n) for n in ("tierra", "bosque", "roca", "grava", "camino")]) & np.isin(movido, [list(PLANO).index(n) for n in ("tierra", "bosque", "roca", "grava", "camino")])
    ids = np.where(blando, movido, ids)
    m = {n: ids == i for i, n in enumerate(PLANO)}
    rgb = lambda h: np.array([h & 255, h >> 8 & 255, h >> 16], np.float32)
    mezcla = lambda a, b, t: a + (b - a) * t[:, :, None]
    fino, medio, amplio = nube((1.0, 0.7), (2.4, 0.6)), nube((6, 0.8), (13, 0.7)), nube((38, 0.9), (90, 0.8))
    hierba = mezcla(mezcla(rgb(0x46522B), rgb(0x67683A), amplio), rgb(0x6B5B41), np.clip(medio * 1.9 - 1.15, 0, 1) * 0.85)
    asfalto = mezcla(rgb(0x4A4B4C), rgb(0x565654), medio) * (0.93 + 0.14 * fino)[:, :, None]
    losa = mezcla(rgb(0x827F76), rgb(0x8F8B7F), medio) * (0.95 + 0.1 * fino)[:, :, None]
    # juntas del hormigón, cada 6 m
    junta_ = ((X * esc) % 6 < esc * 1.05) | ((Y * esc) % 6 < esc * 1.05)
    losa = losa * (1 - 0.13 * junta_)[:, :, None]
    tierra = mezcla(rgb(0x6E5D45), rgb(0x857355), medio) * (0.9 + 0.2 * fino)[:, :, None]
    piedra = mezcla(rgb(0x63605A), rgb(0x85807A), medio)
    mat = {"tierra": hierba, "bosque": mezcla(rgb(0x363E24), rgb(0x4B4A2C), medio), "losa": losa, "calle": asfalto, "asfalto": asfalto, "roca": piedra, "grava": tierra, "camino": tierra, "via": tierra, "nave": losa * 0.8, "madera": mezcla(rgb(0x5E4830), rgb(0x725A3E), fino)}
    col = np.zeros((H, W, 3), np.float32)
    for n, c in mat.items():
        col[m[n]] = np.broadcast_to(c, (H, W, 3))[m[n]]
    # la cuesta fuerte enseña la roca; el arcén, la tierra
    yy = cv2.resize(y.astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)
    gy, gx = np.gradient(cv2.GaussianBlur(yy, (0, 0), 2)); pend = np.hypot(gx, gy) / esc
    verde = (m["tierra"] | m["bosque"]).astype(np.float32)
    col = mezcla(col, piedra * 0.92, np.clip((pend - 0.42) * 2.6 + (medio - 0.5) * 0.7, 0, 1) * verde)
    duro = blur(m["losa"] | m["calle"] | m["asfalto"], 1.5)
    col = mezcla(col, tierra * 0.93, np.clip(duro * 2.1 * (0.45 + medio), 0, 0.85) * verde)
    # hierba que se cuela en lo duro por los bordes
    col = mezcla(col, hierba, np.clip((blur(verde, 1.3) - 0.2) * 1.5, 0, 0.75) * (medio > 0.52) * (m["losa"] | m["asfalto"]))
    # manchas y roderas
    col *= (1 - 0.09 * np.clip(nube((3.2, 0.9), (9, 0.7)) * 3 - 2.05, 0, 1) * (1 - verde))[:, :, None]
    orilla = np.clip(blur(agua, 2.6) * 2, 0, 1) * ~agua  # arena mojada junto al agua
    col = mezcla(col, rgb(0x6F6249) * (0.85 + 0.3 * fino)[:, :, None], orilla * 0.8 * verde)
    v = blur(mascara(via) > 0, 0.5)
    col = mezcla(col, mezcla(rgb(0x59524A), rgb(0x756C61), fino), np.clip(v * 1.15, 0, 1))
    if liso:
        col[:] = rgb(0x77776F) * (0.88 + 0.24 * medio)[:, :, None]
    col[agua] = rgb(0x2C4F5C)
    # sombra al pie de lo construido y bajo cada árbol
    som = np.maximum(blur(mascara(macizo) > 0, 3.0) * 0.5, blur(mascara(macizo) > 0, 0.9) * 0.6)
    if len(arboles):
        a = np.zeros((H, W), np.uint8)
        for u, w in np.round(arboles).astype(int):
            cv2.circle(a, (int(u), int(w)), max(1, int(1.7 / esc)), 255, -1)
        som = np.maximum(som, blur(a > 0, 1.1) * 0.5)
    if liso:
        som = som * 0
    luz = (1 - som) * (1 + ruido(1.1) * 0.03 + ruido(18) * 0.05)
    if cota:
        gyy, gxx = np.gradient(yy); p = np.hypot(gxx, gyy) + 1e-4
        d = np.abs((yy / cota + 0.5) % 1 - 0.5) * cota / p
        luz = luz * (1 + 0.1 * np.clip(1.3 - d, 0, 1) * ~agua)
    return np.clip(col * luz[:, :, None], 0, 255).astype(np.uint8)


def contornos(masc, M, O, tol):
    cs, _ = cv2.findContours(masc, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    out = []
    esc = abs(np.linalg.det(M)) ** 0.5
    for c in cs:
        if len(c) < 20:
            continue
        c = cv2.approxPolyDP(c, tol / esc if esc < tol else 1.0, True)[:, 0]
        if len(c) > 2:
            out.append([int(round(v * 10)) for q in (c + 0.5) @ M.T + O for v in q])
    return out


def guarda_tex(n, a):
    cv2.imwrite(os.path.join(SALE, n + ".webp"), a, [cv2.IMWRITE_WEBP_QUALITY, 74])


def por_teselas(slug, R, geo, P, img, sal, px, M, O, esc, W, H):
    """Mapas sin plano vectorial: cada planta es una losa con su foto, a su altura."""
    fl = geo["floors"]
    Pl = np.array([planta_de(geo, *p) for p in P])
    def cota(i):
        q = P[Pl == i, 1]
        if len(q) >= 5:
            return float(np.percentile(q, 15))
        a, b = (geo.get("heightRange") or [0, 3]) if i < 0 else fl[i]["ext"][0]["height"]
        return float(a) if a > -500 else float(b) - 3
    for i in range(-1, len(fl)):
        a = img.copy() if i < 0 else cv2.imread(os.path.join(ENTRA, f"{slug}-{i}.png"), cv2.IMREAD_UNCHANGED)
        m = (a[:, :, 3] > 110).astype(np.uint8) * 255
        y = cota(i)
        if slug == "icebreaker" and i < 0:
            # el hielo va aparte, por debajo de la cubierta; el casco está calcado a mano (es simétrico)
            lado_ = [(25, 40), (55, 50), (75, 70), (86, 100), (100, 180), (118, 300), (130, 450), (133, 580), (133, 900), (130, 1000), (122, 1080), (105, 1150), (88, 1200), (65, 1250), (40, 1300), (17, 1340), (0, 1361)]
            casco = [(169 + dx, dy) for dx, dy in lado_] + [(169 - dx, dy) for dx, dy in lado_[::-1]]
            barco = cv2.fillPoly(np.zeros((H, W), np.uint8), [np.round(np.array(casco) * (W / 340.5, H / 1400)).astype(np.int32)], 255)
            h = a.copy(); h[:, :, 3] = 255; guarda_tex(slug + "-hielo", h)
            sal["hielo"] = [round(y - 6.5, 1), slug + "-hielo"]
            sal["casco"] = contornos(barco, M, O, 0.12)
            m = cv2.bitwise_and(m, barco)
        elif slug == "icebreaker":  # las fotos traen debajo las otras cubiertas, oscurecidas
            v = cv2.morphologyEx((cv2.blur(a[:, :, :3].max(2), (5, 5)) > 30).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((17, 17), np.uint8))
            m = m * cv2.morphologyEx(v, cv2.MORPH_OPEN, np.ones((9, 9), np.uint8))
        m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        a[:, :, 3] = m
        if m.sum() == 0:
            continue
        n = slug if i < 0 else f"{slug}-{i}"
        k = min(1, 1500 / max(W, H)) if i >= 0 else 1
        guarda_tex(n, cv2.resize(a, None, fx=k, fy=k, interpolation=cv2.INTER_AREA) if k < 1 else a)
        sal["capas"].append([i, round(y, 1), n, contornos(m, M, O, 0.1)])
    ys = [c[1] for c in sal["capas"]]
    sal["y"] = [min(ys), max(ys)]
    return escribe(slug, sal, f"{len(sal['capas'])} plantas")


def escribe(slug, sal, nota):
    t = json.dumps(sal, separators=(",", ":"))
    open(os.path.join(SALE, slug + ".json"), "w").write(t + "\n")
    import collections, gzip
    c = collections.Counter(x[0] for x in sal["cosas"])
    return f"{slug}: {len(t)//1024} KB ({len(gzip.compress(t.encode()))//1024} comprimido) {dict(c)} árboles {len(base64.b64decode(sal.get('arbol','')))//4} y {sal['y']} · {nota}"


def suelos():
    """Dónde cae cada textura de terreno: con esto el plano 2D la usa de fondo."""
    o = {}
    for m in IDX["maps"]:
        f = os.path.join(SALE, m["slug"] + ".json")
        d = json.load(open(f)) if os.path.exists(f) else {}
        if d.get("h") and m["slug"] != "factory":
            o[m["slug"]] = d["m"] + d["wh"]
    open(os.path.join(SALE, "suelos.json"), "w").write(json.dumps(o, separators=(",", ":")) + "\n")


ENTRA = sys.argv[1]
if __name__ == "__main__":
    os.makedirs(SALE, exist_ok=True)
    quienes = sys.argv[2:] or [m["slug"] for m in IDX["maps"] if m["slug"] != "end-of-the-line"]
    with Pool(4) as p:
        for r in p.imap_unordered(monta, quienes):
            print(r, flush=True)
    suelos()
