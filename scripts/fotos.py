"""Fotos de la wiki para cada salida, tránsito, puerta con llave, misión, interruptor, contenedor, parada del BTR y arma fija.

Baja una copia pequeña (640 px) de las capturas de https://escapefromtarkov.fandom.com, que publica su contenido con
licencia CC BY-NC-SA, y apunta el título y el autor de cada una para citarlos en la web. Se guardan aquí porque Fandom no
deja incrustar sus imágenes desde otras páginas. Escribe assets/fotos/*.webp y assets/fotos/{mapa}.json.
Uso: python3 scripts/fotos.py          (solo descarga las que falten; hay que repetirlo cuando cambie la wiki)
"""
import collections, hashlib, html, json, os, re, subprocess, sys, time, urllib.parse as U
from concurrent.futures import ThreadPoolExecutor
import cv2, numpy as np

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
D, SALE, API = os.path.join(RAIZ, "data", "en"), os.path.join(RAIZ, "assets", "fotos"), "https://escapefromtarkov.fandom.com/api.php"
lee = lambda *p: json.load(open(os.path.join(D, *p)))
IDX, IT = lee("index.json"), lee("items.json")["items"]
MODOS = ("pvp", "pve", "season")

# ── Wiki
def api(**q):
    a = ["curl", "-s", "--compressed", "--retry", "3", API, "-d", "format=json&formatversion=2&redirects=1&action=query"]
    for k, v in q.items():
        a += ["--data-urlencode", f"{k}={v}"]
    return json.loads(subprocess.run(a, capture_output=True, text=True, check=True).stdout)["query"]


def lotes(titulos, **q):
    """{título pedido: página}, siguiendo redirecciones"""
    out, ts = {}, sorted(set(titulos))
    for i in range(0, len(ts), 50):
        r, m = api(titles="|".join(ts[i:i + 50]), **q), {}
        for k in ("normalized", "redirects"):
            m.update({x["from"]: x["to"] for x in r.get(k, [])})
        P = {p["title"]: p for p in r["pages"] if not p.get("missing")}
        for t in ts[i:i + 50]:
            u = t
            for _ in range(3):
                u = m.get(u, u)
            if u in P:
                out[t] = P[u]
    return out


textos = lambda ts: {t: p["revisions"][0]["slots"]["main"]["content"] for t, p in lotes(ts, prop="revisions", rvprop="content", rvslots="main").items() if p.get("revisions")}

# ── Lectura del wikitexto
limpia = lambda s: re.sub(r"\s+", " ", html.unescape(re.sub(r"'''?|<[^>]+>|\{\{[^}]*\}\}", "", re.sub(r"\[\[(?:[^\]|]*\|)?([^\]]*)\]\]", r"\1", s)))).strip(" :-*")
norm = lambda s: re.sub(r"[^a-z0-9]", "", re.sub(r"\(.*?\)|co-?op|exfil", "", s.lower()))
MALA = re.compile(r"icon|key-type|banner|portrait|roubles|dollars|euros|\blogo|infobox|AreaNote|SuccessNote|\.(?!png|jpe?g|webp)\w+$", re.I)
fichero = lambda s: (lambda t: t[:1].upper() + t[1:])(s.strip().replace("_", " "))
EN_MAPA = re.compile(r"marked on|\bmap\b|location on", re.I)


def seccion(t, ini):
    m = re.search(r"^==\s*(?:" + ini + r")[^=]*==\s*$", t, re.M | re.I)
    if not m:
        return ""
    f = re.search(r"^==[^=]", t[m.end():], re.M)
    return t[m.end():m.end() + f.start()] if f else t[m.end():]


def filas(sec):
    for f in re.split(r"^\|-\s*$", sec, flags=re.M):
        n = re.search(r'style="text-align: left;"\s*\|\s*(.+)', f)
        if n:
            yield limpia(n.group(1)), [fichero(x) for x in re.findall(r"\[\[File:([^|\]]+)", f) if not MALA.search(x.strip())]


def galerias(t):
    """(fichero, pie, título y párrafo de antes), en orden"""
    out, tit, par = [], "", ""
    for l in t.split("\n"):
        m = re.match(r"^===+\s*(.+?)\s*===+", l)
        if m:
            tit, par = limpia(m.group(1)), ""
            continue
        m = re.match(r"^\s*File:([^|]+)(?:\|(.*))?$", l)
        if m:
            if not MALA.search(m.group(1).strip()):
                out.append((fichero(m.group(1)), limpia(re.sub(r"^link=[^|]*\|", "", m.group(2) or "")), tit + " " + par))
            continue
        for x in re.findall(r"\[\[File:([^|\]]+)\|[^\]]*?(?:thumb|\d{3,}px)[^\]]*\]\]", l):
            if not MALA.search(x.strip()):
                out.append((fichero(x), "", tit + " " + par))
        s = limpia(l)
        if len(s) > 12 and not l.startswith(("|", "{", "!")):
            par = s
    return out


# ── Nombres que no coinciden solos
ALIAS = {("lighthouse", "Passage to Shoreline"): "Path to Shoreline"}
# Salidas cuya foto está en otra página, y sitios sueltos (paradas del BTR y armas fijas) por sus coordenadas x, z
SALIDAS = {("customs", "Sniper Roadblock"): ["Sniper Roadblock.png"]}
SITIOS = {"streets-of-tarkov": [(-146.5, 402.8, "Route Deviation Rodina Cinema.png"), (-225.3, 236.3, "Route Deviation Tram.png"), (-125, 72, "Route Deviation Pinewood Hotel.png"), (126.2, 35.5, "Route Deviation Old Scav Checkpoint.png"), (207.3, 248.8, "Route Deviation Collapsed Crane.png"), (-4, 202.9, "Route Deviation City Center.png")],
    "woods": [(-94.3, -389.3, "Discombobulate Spot 3.png"), (402.9, 231.1, "Killer Argument Spawn 2.png")],
    "ground-zero": [(57.2, 128.3, "Shooting Cans Utyos.png"), (98.6, 277.3, "Shooting Cans AGS.png")]}
# Fotos que no son de un sitio, sino de la cosa: la web lo dice al enseñarlas
COSAS = {"minefield": "DangerMinesSignLighthouse.png", "sniper": "DangerSniperSignCustoms.png", "btr:woods": "BTR Woods.png", "btr:streets-of-tarkov": "BTR Streets.png", "AGS-30": "AGS30.png"}
CAJAS = {"bank-cash-register": "Bank cash register.png", "bank-safe": "Bank safe.png", "buried-barrel-cache": "Buried Barrel Cache.png", "cash-register": "Register.png", "civilian-body": "Dead Civilian Loot Container.png", "shturmans-stash": "ShturmanCrate.png", "dead-scav": "DeadScav.png", "drawer": "Drawers.png", "grenade-box": "GrenadeCrate.png", "ground-cache": "Groundcache.png", "jacket": "Jackets.png", "lab-technician-body": "Lab technician body Loot Container.png", "medbag": "Med Bag.png", "medcase": "Med Case.png", "medical-supply-crate": "MedicalSupplyCrate.png", "pc-block": "Pc Block.png", "plastic-suitcase": "Plastic suitcase.png", "pmc-body": "DeadPMC-Container.png", "ration-supply-crate": "RationSupplyCrate.png", "safe": "Safe Container.png", "scav-body": "Scav Body Loot Container.png", "duffle-bag": "DuffleBag.png", "technical-supply-crate": "TechSupplyCrate.png", "toolbox": "Toolbox.png", "weapon-box": "Weapon Box 5x2.png", "wooden-ammo-box": "AmmoBox Container.png", "wooden-crate": "WoodenCrate.png"}
PALANCAS = {("customs", "ZB-013 Power Switch"): ["ZB013 Switch.png"], ("interchange", "Mall Main Power Switch"): ["Power switch.png", "InterchangePowerStation.png"], ("interchange", "Alarms Switch"): ["Inter alarm terminal 2.png"], ("interchange", "Non-Kiba Alarms Switch"): ["Inter alarm terminal.png"], ("interchange", "Object 14 Container Switch"): ["Object-14 lever.png"], ("reserve", "Bunker Hermetic Door Power Switch"): ["BunkerHermeticDoorExtractTrigger.png"], ("reserve", "D-2 Power Switch"): ["D2 Switch.png"], ("the-labyrinth", "Alarm Switch"): ["Labyrinth Alarm Button.png"],
    ("the-lab", "Cargo Elevator Power Button"): ["LabsCargoElevatorExtractTrigger.png"], ("the-lab", "Main Elevator Power Button"): ["LabsMainElevatorExtractTrigger.png"], ("the-lab", "Med Elevator Power Button"): ["LabsElevatorOfTheMedicaBlockExtractTrigger.png"], ("the-lab", "Hangar Gate Switch"): ["LabsHangarGateExtractTrigger.png"], ("the-lab", "Parking Gate Switch"): ["LabsParkingGateExtractTrigger.png"], ("the-lab", "Sewage Conduit Pump Button"): ["LabsSewageConduitExtractTrigger.png"]}

# ── Qué foto enseña cada objetivo: palabras en común entre su texto y el pie
VACIAS = set("the a an of on in at to and or for with from near next inside behind is it its be this that into by out up locate find obtain mark hand over place stash eliminate kill reach area location spawn spot located door room building map marked file png jpg quest part key".split())
def palabras(s):
    s = re.sub(r"(?<=[a-z])(?=[A-Z0-9])", " ", s.replace("_", " "))
    return {re.sub(r"(ies|es|s)$", "", w) for w in re.findall(r"[a-z0-9]{2,}", s.lower())} - VACIAS


def ordena(fs, d):
    pd = palabras(d)
    v = [(2 * len(pd & palabras(c)) + len(pd & palabras(f)) + 0.8 * len(pd & palabras(x)), f, c) for f, c, x in fs]
    return [(p, f, c) for p, f, c in sorted(v, key=lambda q: (-(q[0] - (1.5 if EN_MAPA.search(q[2]) else 0))))]


def main():
    os.makedirs(SALE, exist_ok=True)
    clave = lambda i: IT[i][3] or IT[i][2] if len(IT[i]) > 3 else IT[i][2]
    V = {}
    for m in IDX["maps"]:
        V[m["slug"]] = [lee(o, v["id"] + ".json") for v in m["variants"] for o in MODOS if os.path.exists(os.path.join(D, o, v["id"] + ".json"))]
    pag = lambda w: U.unquote(w.split("/wiki/")[1]).replace("_", " ")
    W = textos([m["wiki"].replace("_", " ") for m in IDX["maps"]] + [clave(l[3]) for ds in V.values() for d in ds for l in d["locks"]] + [pag(q["w"]) for ds in V.values() for d in ds for q in d["quests"] if q.get("w")])
    nombres = {m["slug"]: m["name"].lower() for m in IDX["maps"]}
    ajena = lambda s, slug: any(n in s.lower() for k, n in nombres.items() if k != slug) and nombres[slug] not in s.lower()
    SAL, tot = {}, collections.Counter()
    for m in IDX["maps"]:
        slug, t = m["slug"], W.get(m["wiki"].replace("_", " "), "")
        r, vistas = {"s": {}, "l": {}, "q": {}, "b": {}, "p": {f"{x},{z}": [[f, ""]] for x, z, f in SITIOS.get(slug, [])}}, set()
        SAL[slug] = r
        tab = {"": collections.OrderedDict(), "t": collections.OrderedDict()}
        for k, s in (("", "Extraction"), ("t", "Transits")):
            for n, im in filas(seccion(t, s)):
                tab[k].setdefault(norm(n), []).extend(im)
        for d in V[slug]:
            for e in d["extracts"] + d["transits"]:
                k, tr = e.get("en") or e["n"], "t" if "to" in e else ""
                if tr:
                    fs = [f for y, l in tab["t"].items() if norm(e["to"].replace("-", " ")) in y for f in l]
                    k = "t:" + e["to"]
                else:
                    q = norm(ALIAS.get((slug, k), k))
                    fs = tab[""].get(q) or [f for y, l in tab[""].items() if y and (y in q or q in y) for f in l]
                fs = fs or SALIDAS.get((slug, k), [])
                if k in vistas:
                    continue
                vistas.add(k)
                tot["salidas"] += 1
                if fs:
                    r["s"][k] = [[f, ""] for f in dict.fromkeys(fs)][:4]
                    tot["salidas con foto"] += 1
            for l in d["locks"]:
                i = IT[l[3]][0]
                if i in r["l"]:
                    continue
                k = W.get(clave(l[3]), "")
                a = [(f, c or limpia(x)) for f, c, x in galerias(seccion(k, "Lock Location")) if not ajena(c + x, slug)]
                b = [(f, c or limpia(x)) for f, c, x in galerias(seccion(k, "Behind")) if not ajena(c + x, slug)]
                a.sort(key=lambda q: bool(EN_MAPA.search(q[1])))
                fs = list(dict.fromkeys([q for q in a if not EN_MAPA.search(q[1])][:3] + b[:3] + [q for q in a if EN_MAPA.search(q[1])][:1]))
                r["l"][i] = [[f, c[:140]] for f, c in fs]
                tot["llaves"] += 1; tot["llaves con foto"] += bool(fs)
            for q in d["quests"]:
                if not q.get("w") or all(o["i"] in r["q"].get(q["id"], {}) for o in q["o"]):
                    continue
                fs = [g for g in galerias(seccion(W.get(pag(q["w"]), ""), "Guide")) if not ajena(g[1] + " " + g[2], slug)]
                os_, sitio = r["q"].setdefault(q["id"], {}), [i for i, o in enumerate(q["o"]) if o.get("p") or o.get("z")]
                for i, o in enumerate(q["o"]):
                    v = ordena(fs, o["d"]) if i in sitio else []
                    # con un solo sitio en el mapa valen todas; con varios, solo las que hablan de ese
                    os_[o["i"]] = [[f, c[:140]] for p, f, c in v if p >= 2 or len(sitio) == 1][:4]
                if sitio and q["id"] not in vistas:
                    vistas.add(q["id"]); tot["misiones"] += 1; tot["misiones con foto"] += any(os_.values())
            for x in d.get("switches") or []:
                if (slug, x[3]) in PALANCAS:
                    r["b"][x[3]] = [[f, ""] for f in PALANCAS[slug, x[3]]]
    CAJAS.update(COSAS)
    SAL["cajas"] = {k: [[f, ""]] for k, f in CAJAS.items()}
    todas = {f for r in SAL.values() for g in r.values() if isinstance(g, dict) for l in g.values() for x in (l if isinstance(l, list) else [y for z in l.values() for y in z]) for f in [x[0]]} | set(CAJAS.values())
    info = {t[5:]: p["imageinfo"][0] for t, p in lotes(["File:" + f for f in todas], prop="imageinfo", iiprop="url|user|size", iiurlwidth=640).items() if p.get("imageinfo")}
    idf = lambda f: hashlib.md5(f.encode()).hexdigest()[:8]

    def baja(f):
        s, i = os.path.join(SALE, idf(f) + ".webp"), info.get(f)
        if not i or (i["width"] < 380 and f not in CAJAS.values()):
            return f
        if not os.path.exists(s):
            for k in range(3):
                b = subprocess.run(["curl", "-s", "-f", i.get("thumburl") or i["url"]], capture_output=True).stdout
                a = cv2.imdecode(np.frombuffer(b, np.uint8), cv2.IMREAD_COLOR) if b else None
                if a is not None:
                    break
                time.sleep(2 * (k + 1))
            if a is None:
                return f
            k = min(1, 640 / a.shape[1], 640 / a.shape[0])
            cv2.imwrite(s, cv2.resize(a, None, fx=k, fy=k, interpolation=cv2.INTER_AREA) if k < 1 else a, [cv2.IMWRITE_WEBP_QUALITY, 64])
    def oscura(f):
        a = cv2.imread(os.path.join(SALE, idf(f) + ".webp"), cv2.IMREAD_GRAYSCALE)
        return int(np.percentile(a, 85) < 78)  # muchas son de noche: la web les sube un poco el brillo
    plazo, mal, cola = time.time() + float(os.environ.get("PLAZO", 1e9)), set(), sorted(todas)
    with ThreadPoolExecutor(6) as ex:
        mal = {f for f in ex.map(lambda f: baja(f) if time.time() < plazo else f, cola) if f}
    print(dict(tot), f"{len(todas)} fotos, {len(mal)} sin bajar", sorted(mal)[:6])
    osc, NOMBRES = {f: oscura(f) for f in todas - mal}, {}
    for slug, r in SAL.items():
        F = {}
        def pon(l):
            o = []
            for f, c in l:
                if f not in mal:
                    F[idf(f)] = [f, info[f]["user"]] + ([1] if osc[f] else [])
                    NOMBRES[f] = [idf(f), *F[idf(f)][1:]]
                    o.append([idf(f), c] if c else [idf(f)])
            return o
        if slug == "cajas":
            r = {"c": {k: pon(l) for k, l in r.items()}}
        else:
            r = {"s": {k: pon(l) for k, l in r["s"].items()}, "l": {k: pon(l) for k, l in r["l"].items()}, "b": {k: pon(l) for k, l in r["b"].items()}, "p": {k: pon(l) for k, l in r["p"].items()}, "q": {k: {i: pon(l) for i, l in os_.items() if l} for k, os_ in r["q"].items() if any(os_.values())}}
            r["l"] = {k: v for k, v in r["l"].items() if v}
        json.dump({"f": F, **r}, open(os.path.join(SALE, slug + ".json"), "w"), ensure_ascii=False, separators=(",", ":"))
    json.dump(dict(sorted(NOMBRES.items())), open(os.path.join(SALE, "nombres.json"), "w"), ensure_ascii=False, separators=(",", ":"))


main()
