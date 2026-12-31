"""Plano y maqueta 3D de End of the Line (tarkov.dev todavía no publica ninguno).

Las salas están calcadas del plano que aparece dentro del juego (wiki de la comunidad: «End of the Line Ingame Map»,
enderezado 22,75°), que solo enseña la planta del laboratorio. La escala y la posición salen de encajar en ese calco los
17 puntos de aparición que la API da a esa altura (y ≈ 5 m): todos caen dentro de una sala, a más de 0,6 m de la pared.
Escribe assets/mapas/end-of-the-line.svg, assets/3d/end-of-the-line.json (y su textura) y scripts/end-of-the-line.json.
Uso: python3 scripts/end-of-the-line.py
"""
import json, os
import cv2, numpy as np
from shapely.geometry import LineString, Polygon, box
from shapely.ops import unary_union

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
AJUSTE = [9.331, 179.225, 1058.212, 589.618]  # píxeles por metro, giro en grados y dónde cae el (0, 0) del juego
# zona, código y contorno en píxeles: rectángulo (x0, y0, x1, y1) o lista de puntos
S=[
('V','esc',(369,376,459,430)),('V','',(459,385,482,426)),('V','',(482,312,523,820)),('V','esc',(369,615,459,669)),('V','',(459,626,482,660)),
('V','',(523,385,866,428)),('V','',[(866,385),(912,385),(912,490),(866,490)]),('V','',(866,490,912,583)),('V','',(845,583,912,666)),
('V','',(912,360,1052,668)),('V','',(1052,478,1097,610)),('V','',(1097,482,1108,512)),
('V','',(1108,373,1207,418)),('V','',(1108,418,1148,540)),('V','',[(1108,540),(1148,540),(1148,565),(1213,565),(1213,606),(1108,606)]),('V','',(1108,606,1148,668)),
('V','',[(1108,668),(1152,668),(1152,837),(1106,837),(1106,768),(1060,768),(1060,726),(1086,726),(1108,705)]),
('V','esc',(1062,768,1106,836)),('V','',(1062,836,1106,868)),('V','',(1152,690,1357,735)),('V','',(1357,645,1452,737)),
('V','',[(1452,655),(1488,655),(1616,594),(1657,592),(1657,637),(1625,638),(1493,695),(1452,695)]),('V','',(1657,588,1708,642)),('V','esc',(1708,588,1768,642)),
('V','asc',(1152,790,1196,837)),('V','',[(1196,735),(1346,735),(1346,768),(1318,768),(1318,868),(1196,868)]),
('G','esc',(863,872,907,972)),('V','esc',(918,1150,967,1243)),('V','esc',(1376,1138,1446,1237)),
('T','T2',[(820,636),(846,636),(846,668),(912,668),(912,726),(820,726)]),('T','T1',[(912,668),(1053,668),(1053,624),(1108,624),(1108,705),(1086,726),(912,726)]),
('T','T5',(866,726,912,766)),('T','T4',(912,726,1000,766)),('T','T3',(1000,726,1049,766)),
('B','B1',(953,768,1060,868)),
('Y','',(691,636,816,723)),('Y','Y2',(671,723,758,870)),('Y','Y1',(758,723,816,870)),('Y','Y3',[(645,870),(816,870),(816,973),(671,973),(671,912),(645,912)]),
('P','P1',(671,973,813,1148)),('P','P3',(645,1148,706,1224)),('P','P2',(706,1148,818,1212)),
('P','',[(818,1148),(870,1148),(870,1255),(695,1255),(695,1224),(706,1224),(706,1212),(818,1212)]),('P','alm',(870,1148,917,1255)),('P','P4',(819,1255,917,1332)),
('G','',(817,724,864,872)),('G','',(864,841,909,872)),('G','',(817,872,863,973)),('G','G1',(953,868,1106,973)),
('G','',[(909,768),(953,768),(953,973),(907,973),(907,872),(909,872)]),('G','',(1106,837,1152,973)),
('G','',[(817,973),(1152,973),(1152,968),(1256,968),(1256,1013),(1152,1013),(1152,1150),(817,1150)]),('G2','G2',(862,1007,1107,1104)),
('B','',[(1152,1013),(1380,1013),(1380,1094),(1446,1094),(1446,1138),(1376,1138),(1376,1150),(1345,1150),(1345,1057),(1200,1057),(1200,1150),(1152,1150)]),
('B','B2',(1200,1057,1345,1170)),('B','wc',(1380,1013,1446,1053)),('B','wc',(1380,1053,1446,1094)),('B','B3',(1446,1073,1536,1160)),('B','',(1446,1160,1522,1196)),
('O','O1',[(1152,837),(1196,837),(1196,868),(1237,868),(1237,968),(1152,968)]),('O','O2',(1237,868,1316,972)),
('O','O4',[(1346,735),(1422,735),(1422,768),(1454,768),(1454,862),(1318,862),(1318,768),(1346,768)]),('O','O3',(1455,862,1565,973)),
('O','alm',[(1316,862),(1455,862),(1455,973),(1532,973),(1532,1015),(1256,1015),(1256,972),(1316,972)]),
('R','R1',(978,1150,1052,1262)),('R','R2',(978,1262,1052,1385)),('R','',(978,1385,1085,1428)),('R','wc',(978,1428,1031,1512)),('R','wc',(1031,1428,1085,1512)),
('R','R3',[(1052,1187),(1085,1187),(1085,1203),(1160,1203),(1160,1248),(1052,1248)]),('R','',(1145,1150,1200,1203)),('R','',(1345,1150,1376,1205)),
('R','R5',[(1160,1203),(1376,1205),(1376,1237),(1380,1237),(1380,1290),(1052,1290),(1052,1248),(1160,1248)]),('R','',(1380,1237,1443,1295)),
('R','alm',(1052,1290,1113,1385)),('R','R4',(1113,1290,1183,1385)),('R','R6',(1183,1290,1363,1385)),('R','alm',(1363,1295,1443,1385)),
('R','R4',(1443,1330,1500,1385)),('R','alm',(1468,1252,1500,1330)),('R','R7',(1500,1252,1580,1385)),('R','',(1580,1252,1617,1385)),('R','R8',(1524,1160,1672,1252)),
]
ESC=[(954,482,996,502),(1056,535,1084,573),(1340,780,1365,855),(1396,780,1418,855)]   # peldaños dibujados
PILAR=[(740,655,756,700),(686,1052,699,1074),(778,1052,791,1074),(1379,965,1389,985),(1015,1240,1022,1300)]
OCT=[(966,558),(996,558),(1008,570),(1008,600),(996,612),(966,612),(953,600),(953,570)]
# Puertas: (x, y, ¿en pared vertical?)
PUERTAS = [(459,405,1),(459,643,1),(523,510,1),(523,570,1),(523,805,1),(500,312,0),(672,385,0),(733,385,0),(889,490,0),(889,583,0),(912,645,1),
(977,360,0),(1052,588,1),(1126,373,0),(1180,373,0),(1126,418,0),(1128,540,0),(1148,505,1),(1126,606,0),(1108,650,1),(912,705,1),(922,726,0),(865,752,1),
(833,725,0),(1000,752,1),(1049,752,1),(927,767,0),(953,828,1),(816,805,1),(816,930,1),(815,1067,1),(835,872,0),(880,872,0),(953,925,1),(1106,925,1),
(1152,861,1),(1106,852,1),(1106,795,1),(1152,818,1),(1218,735,0),(1293,735,0),(1293,868,0),(1357,712,1),(1385,736,0),(1452,680,1),(1657,615,1),(1708,615,1),
(1382,862,0),(1316,902,1),(1455,925,1),(1256,992,1),(1246,970,0),(1152,1085,1),(836,1149,0),(934,1150,0),(1008,1150,0),(1262,1057,0),(1380,1035,1),(1380,1075,1),
(1446,1118,1),(1465,1160,0),(1446,1180,1),(1405,1237,0),(1167,1150,0),(1355,1150,0),(1169,1203,0),(1355,1205,0),(1380,1270,1),(1030,1262,0),(1052,1270,1),
(1010,1385,0),(998,1428,0),(1050,1428,0),(1102,1248,0),(1140,1290,0),(1113,1350,1),(1183,1350,1),(1363,1350,1),(1397,1293,0),(1443,1355,1),(1500,1355,1),
(1500,1270,1),(1552,1252,0),(1597,1252,0),(718,723,0),(780,723,0),(758,850,1),(655,912,0),(724,1148,0),(746,1212,0),(700,1224,0),(870,1207,1),(840,1255,0)]
# Tramos sin pared
PASOS = [(482,387,482,424),(482,628,482,658),(523,387,523,426),(866,387,866,426),(1097,484,1097,510),(1108,484,1108,510),(864,843,864,870),(909,843,909,870),
(819,973,861,973),(909,973,951,973),(1108,973,1150,973),(1152,692,1152,733),(905,1007,980,1007),(965,1104,1045,1104)]
TONO = {"V": "#6d7678", "T": "#5c8c8d", "B": "#5f7ba6", "Y": "#a18f55", "P": "#84689c", "G": "#5f8a68", "G2": "#6f9c78", "O": "#a5795a", "R": "#a06062"}
NOMBRE = {  # rótulos del propio plano: inglés, español y ruso
    "T1": ("Checkpoint", "Control de acceso", "Контрольно-пропускной пункт"), "T2": ("Armory", "Armería", "Оружейная комната"), "T3": ("Disinfection", "Desinfección", "Дезинфекция"), "T4": ("Inspection", "Inspección", "Досмотр"), "T5": ("Luggage", "Consigna", "Камера хранения"),
    "Y1": ("Cloakroom", "Vestuario", "Раздевалка"), "Y2": ("Barracks", "Barracones", "Казармы"), "Y3": ("Kitchen", "Cocina", "Кухня"),
    "P1": ("Server Room", "Servidores", "Серверная"), "P2": ("Dispatch Office", "Sala de control", "Диспетчерская"), "P3": ("Meeting Room", "Sala de reuniones", "Переговорная"), "P4": ("Repair Workshop", "Taller", "Ремонтная мастерская"),
    "R1": ("Dressing Room", "Guardarropa", "Гардероб"), "R2": ("Kitchen", "Cocina", "Кухня"), "R3": ("Information Office", "Información", "Справочная"), "R4": ("Sanitary Inspection", "Control sanitario", "Санпропускник"), "R5": ("Office", "Oficina", "Офис"), "R6": ("Laboratory 1", "Laboratorio 1", "Лаборатория 1"), "R7": ("Laboratory 2", "Laboratorio 2", "Лаборатория 2"), "R8": ("Operating Room", "Quirófano", "Операционная"),
    "B1": ("Meeting Room", "Sala de reuniones", "Переговорная"), "B2": ("Office", "Oficina", "Офис"), "B3": ("Meeting Room", "Sala de reuniones", "Переговорная"),
    "O1": ("Electrical Room", "Cuadro eléctrico", "Электрощитовая"), "O2": ("Security Room", "Seguridad", "Комната охраны"), "O3": ("Disposal Zone", "Zona de residuos", "Зона утилизации"), "O4": ("Loading Zone", "Zona de carga", "Разгрузочная зона"),
    "G1": ("Lobby", "Vestíbulo", "Вестибюль"), "G2": ("Lounge Area", "Zona de descanso", "Зона отдыха"), "esc": ("Stairs", "Escaleras", "Лестница"), "asc": ("Elevator", "Ascensor", "Лифт"), "alm": ("Storage", "Almacén", "Склад"), "wc": ("Restroom", "Aseo", "Туалет"),
}
PLANTAS = [("Main floor · 5 m", "Planta principal · 5 m", "Главный этаж · 5 м"), ("Depot and tunnels", "Depósito y túneles", "Депо и туннели"), ("Level at 10 m", "Nivel a 10 m", "Уровень 10 м"), ("Level at 17 m", "Nivel a 17 m", "Уровень 17 м"), ("Top level · 26 m", "Nivel superior · 26 m", "Верхний уровень · 26 м")]
LIMITES = [[109.39, -119.2], [-214.11, 241.08]]
Y = 5.2  # suelo de la planta


def pol(p):
    return Polygon([(p[0], p[1]), (p[2], p[1]), (p[2], p[3]), (p[0], p[3])] if isinstance(p, tuple) else p)


def mundo(q):
    """Píxel del calco → (x, z) del juego. La matriz es una reflexión: es su propia inversa."""
    k, g, tx, ty = AJUSTE
    c, s = np.cos(np.radians(g)), np.sin(np.radians(g))
    return (np.asarray(q, float) - [tx, ty]) @ np.array([[c, s], [s, -c]]) / k


def polis(g):
    return [] if g.is_empty else [g] if g.geom_type == "Polygon" else [p for x in getattr(g, "geoms", []) for p in polis(x)]


salas = [(z, c, pol(p)) for z, c, p in S]
hueco = unary_union([box(x - 9, y - 7, x + 9, y + 7) if v else box(x - 7, y - 9, x + 7, y + 9) for x, y, v in PUERTAS] + [LineString([p[:2], p[2:]]).buffer(8, cap_style=2) for p in PASOS])
planta = unary_union([p.buffer(4, join_style=2) for *_, p in salas]).buffer(-4, join_style=2)
octogono, DESCANSO, pilares = Polygon(OCT), next(p for z, _, p in salas if z == "G2"), unary_union([pol(p) for p in PILAR])
muros = planta.buffer(2.6, join_style=2).difference(unary_union([p.buffer(-1.3, join_style=2) for *_, p in salas])).difference(hueco)
muros = unary_union([p for p in polis(muros) if p.area > 12] + [pilares, octogono.buffer(1.5).difference(octogono.buffer(-1.5))] + polis(DESCANSO.buffer(1.5, join_style=2).difference(DESCANSO.buffer(-1.5, join_style=2)).difference(hueco)))
peldanos = unary_union([pol(p) for p in ESC])

# ── SVG, con el norte del juego hacia abajo como en el resto de mapas girados 180°
x1, z0 = LIMITES[0]; x0, z1 = LIMITES[1]
K = 4  # unidades del SVG por metro
def traza(g):
    r = lambda c: "M" + "L".join(f"{(x1 - x) * K:.1f},{(z - z0) * K:.1f}" for x, z in mundo(list(c)[:-1])) + "Z"
    return "".join(r(p.exterior.coords) + "".join(r(i.coords) for i in p.interiors) for p in polis(g))
svg = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {(x1 - x0) * K:.0f} {(z1 - z0) * K:.0f}">', '<g id="Laboratorio">', f'<path d="{traza(planta.buffer(9, join_style=2))}" fill="#1b2226" stroke="#2f3a3f" stroke-width="1.2"/>']
svg += [f'<path d="{traza(planta)}" fill="{TONO["V"]}"/>'] + [f'<path d="{traza(p)}" fill="{TONO[z]}"/>' for z, _, p in salas if z != "V"]
for z, c, p in salas:
    if c == "esc":
        a, b, d, e = p.bounds
        svg.append(f'<path d="{traza(p)}" fill="#c9b67e"/>' + "".join(f'<path d="{traza(box(a + 3, v, d - 3, v + 1.4))}" fill="#7d6f48"/>' for v in np.arange(b + 6, e - 4, 6)))
    elif c == "asc":
        svg.append(f'<path d="{traza(p)}" fill="#c9b67e"/>')
svg += [f'<path d="{traza(peldanos)}" fill="#c9b67e"/>', f'<path d="{traza(octogono)}" fill="#0c1012"/>', f'<path d="{traza(muros)}" fill="#0c1012" fill-rule="evenodd"/>', "</g></svg>"]
open(os.path.join(RAIZ, "assets", "mapas", "end-of-the-line.svg"), "w").write("\n".join(svg) + "\n")

# ── Ficha del mapa: plantas por altura y rótulos
rot, usados = [], {e: (es, ru) for e, es, ru in list(NOMBRE.values()) + PLANTAS}
for z, c, p in salas:
    if c:
        q = p.representative_point() if not p.contains(p.centroid) else p.centroid
        x, zz = mundo([q.coords[0]])[0]
        rot.append({"position": [round(float(x), 1), round(float(zz), 1)], "text": NOMBRE[c][0], "top": 7, "bottom": 4, "size": 62 if c in ("esc", "asc", "alm", "wc") else 84})
B, v = 1000, mundo(np.array(planta.buffer(20).exterior.coords))
geo = {"vista": [[round(float(v[:, 0].max()), 1), round(float(v[:, 1].min()), 1)], [round(float(v[:, 0].min()), 1), round(float(v[:, 1].max()), 1)]], "transform": [0.5, 0, 0.5, 0], "rotation": 180, "bounds": LIMITES, "minZoom": 1, "maxZoom": 6, "svgPath": "assets/mapas/end-of-the-line.svg", "svgLayer": "Laboratorio", "heightRange": [1, 8.2], "baseName": PLANTAS[0][0],
       "floors": [{"n": n[0], "ext": [{"height": h}]} for n, h in zip(PLANTAS[1:], ([-B, 1], [8.2, 14], [14, 20], [20, B]))], "labels": rot, "author": "RAIDMAP", "authorLink": "https://escapefromtarkov.fandom.com/wiki/End_of_the_Line", "propio": 1}
json.dump({"geo": geo, "tr": {l: {e: t[i] for e, t in usados.items()} for i, l in enumerate(("es", "ru"))}}, open(os.path.join(RAIZ, "scripts", "end-of-the-line.json"), "w"), ensure_ascii=False, separators=(",", ":"))

# ── Maqueta 3D: una losa con las zonas pintadas y los tabiques encima
E = 0.08  # metros por píxel de la textura
c = mundo(np.array(planta.buffer(12).exterior.coords)); hx, lz, lx, hz = c[:, 0].max(), c[:, 1].min(), c[:, 0].min(), c[:, 1].max()
W, H = int((hx - lx) / E), int((hz - lz) / E)
px = lambda q: np.round(np.stack([hx - mundo(q)[:, 0], mundo(q)[:, 1] - lz], 1) / E * 16).astype(np.int32)
tex, alfa = np.zeros((H, W, 3), np.uint8), np.zeros((H, W), np.uint8)
def pinta(a, g, v):
    for p in polis(g):
        cv2.fillPoly(a, [px(p.exterior.coords)] + [px(i.coords) for i in p.interiors], v, cv2.LINE_AA, 4)
bgr = lambda h, k=0.62: tuple(int(int(h[i:i + 2], 16) * k) for i in (5, 3, 1))
pinta(alfa, planta.buffer(2.6, join_style=2), 255); pinta(tex, planta.buffer(6), bgr(TONO["V"]))
for z, _, p in salas:
    pinta(tex, p, bgr(TONO[z]))
rng = np.random.default_rng(5); luz = np.ones((H, W), np.float32)
for t, a in ((0.4, 0.05), (2, 0.05), (9, 0.07)):
    luz += cv2.resize(rng.standard_normal((max(2, int(H * E / t)), max(2, int(W * E / t)))).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC) * a
som = np.zeros((H, W), np.uint8); pinta(som, muros, 255); luz *= 1 - 0.45 * cv2.GaussianBlur(som, (0, 0), 7).astype(np.float32) / 255
tex = np.clip(tex * luz[..., None], 0, 255).astype(np.uint8)
cv2.imwrite(os.path.join(RAIZ, "assets", "3d", "end-of-the-line.webp"), np.dstack([tex, alfa]), [cv2.IMWRITE_WEBP_QUALITY, 78])
anillo = lambda r: [int(round(float(v) * 10)) for q in mundo(list(r)[:-1]) for v in q]
cosas = []
def pon(t, y0, y1, g):
    for p in polis(g.simplify(0.4)):
        if p.area > 4:
            cosas.append([t, -1, round(y0, 1), round(y1, 1), [anillo(p.exterior.coords)] + [anillo(i.coords) for i in p.interiors if Polygon(i).area > 4]])
pon(2, Y - 0.6, Y + 2.7, muros)
for z, k, p in salas:  # escaleras: bajan o suben por tramos
    if k == "esc":
        a, b, d, e = p.buffer(-3).bounds
        for i in range(8):
            pon(3, Y, Y + 0.25 * (i + 1), box(a, b + (e - b) * i / 8, d, b + (e - b) * (i + 1) / 8))
for p in polis(peldanos):
    pon(3, Y, Y + 0.5, p)
pon(5, Y - 0.5, Y + 0.9, octogono.buffer(-3))
sal = {"m": [round(float(hx), 4), -E, 0.0, round(float(lz), 4), 0.0, E], "wh": [W, H], "cosas": cosas, "capas": [[-1, Y, "end-of-the-line", [anillo(planta.buffer(2.6, join_style=2).exterior.coords)] + [anillo(i.coords) for i in planta.interiors]]], "y": [Y, Y], "pie": -33}
open(os.path.join(RAIZ, "assets", "3d", "end-of-the-line.json"), "w").write(json.dumps(sal, separators=(",", ":")) + "\n")
print(f"{len(salas)} salas, {len(PUERTAS)} puertas, {len(rot)} rótulos, {len(cosas)} piezas, textura {W}×{H}")
