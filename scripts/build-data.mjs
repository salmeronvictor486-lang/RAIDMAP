#!/usr/bin/env node
/**
 * Genera data/ a partir de la API pública de tarkov.dev (https://json.tarkov.dev).
 *
 * La API devuelve unos 28 MB por modo de juego. Aquí nos quedamos solo con lo que
 * pinta el mapa y lo partimos en un JSON por modo y mapa, para que en plena raid
 * la página cargue en un momento. Cada idioma va en su carpeta (data/es, data/en, data/ru).
 *
 * Uso:  node scripts/build-data.mjs            descarga y genera
 *       CACHE_DIR=/ruta node scripts/...       reutiliza descargas (desarrollo)
 */
import { mkdir, readFile, writeFile, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Guia } from "./guia.mjs";
import { extra, leeMisiones, titulosDe } from "./extra.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "data");
const API = "https://json.tarkov.dev/";
const RAW = "https://raw.githubusercontent.com/the-hideout/tarkov-dev/main/src/";
const CACHE = process.env.CACHE_DIR;

const LANGS = ["es", "en", "ru"];
const MODES = [
  { id: "pvp", api: "regular" },
  { id: "pve", api: "pve" },
  { id: "season", api: "pvp-season" },
];

// Variantes que comparten plano. El orden es el del selector.
const MAPS = [
  { slug: "customs", variants: ["customs"] },
  { slug: "factory", variants: ["factory", "night-factory"], labels: ["Día", "Noche"] },
  { slug: "ground-zero", variants: ["ground-zero", "ground-zero-21"], labels: ["Nivel 1–20", "Nivel 21+"] },
  { slug: "interchange", variants: ["interchange"] },
  { slug: "lighthouse", variants: ["lighthouse"] },
  { slug: "reserve", variants: ["reserve"] },
  { slug: "shoreline", variants: ["shoreline"] },
  { slug: "streets-of-tarkov", variants: ["streets-of-tarkov"] },
  { slug: "woods", variants: ["woods"] },
  { slug: "the-lab", variants: ["the-lab", "the-lab-dark"], labels: ["Normal", "A oscuras"] },
  { slug: "the-labyrinth", variants: ["the-labyrinth"] },
  { slug: "icebreaker", variants: ["icebreaker"] },
  { slug: "terminal", variants: ["terminal"] },
  { slug: "end-of-the-line", variants: ["end-of-the-line"] },
];

// La API solo da los interruptores en inglés.
const SWITCHES = {
  "ZB-013 Power Switch": "Corriente de ZB-013",
  "Lightkeeper Switch": "Interruptor del Farero",
  "Bunker Hermetic Door Power Switch": "Corriente de la puerta hermética del búnker",
  "D-2 Power Switch": "Corriente de D-2",
  "D-2 Door Switch": "Puerta de D-2",
  "Mall Main Power Switch": "Corriente general del centro comercial",
  "Non-Kiba Alarms Switch": "Alarmas (menos Kiba)",
  "Alarms Switch": "Alarmas",
  "Saferoom Exfil Switch": "Salida Saferoom: abrir",
  "Saferoom Exfil Unlock Switch": "Salida Saferoom: desbloquear",
  "Object 14 Container Switch": "Contenedor Object 14",
  "Med Elevator Power Button": "Ascensor médico: corriente",
  "Med Elevator Call Button": "Ascensor médico: llamar",
  "Med Elevator Extract Button": "Ascensor médico: extraer",
  "Main Elevator Power Button": "Ascensor principal: corriente",
  "Main Elevator Call Button": "Ascensor principal: llamar",
  "Main Elevator Extract Button": "Ascensor principal: extraer",
  "Cargo Elevator Power Button": "Montacargas: corriente",
  "Cargo Elevator Call Button": "Montacargas: llamar",
  "Cargo Elevator Extract Button": "Montacargas: extraer",
  "Hangar Gate Switch": "Portón del hangar",
  "Parking Gate Switch": "Portón del parking",
  "Water Level Switch": "Nivel del agua",
  "Sewage Conduit Pump Button": "Bomba del conducto de aguas",
  "Alarm Switch": "Alarma",
  "Containment Block Power Switch": "Corriente del bloque de contención",
  "Sealed Door": "Puerta sellada",
  "Fire Trap Switch": "Trampa de fuego",
  "Toxic Pool Trap Switch": "Trampa del foso tóxico",
  "Toxic Puddle Trap Switch": "Trampa del charco tóxico",
  "Shotgun Trap Switch": "Trampa de escopeta",
  "Steam Trap Switch": "Trampa de vapor",
};

async function getText(url, cacheName) {
  const file = CACHE && path.join(CACHE, cacheName);
  if (file && existsSync(file)) return readFile(file, "utf8");
  let lastError;
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(120000) });
      if (!res.ok) throw new Error(`${res.status} ${url}`);
      const text = await res.text();
      if (file) await writeFile(file, text);
      return text;
    } catch (error) {
      lastError = error;
      await new Promise((r) => setTimeout(r, attempt * 2000));
    }
  }
  throw lastError;
}

// Se comparte entre idiomas: cada endpoint se baja una vez.
const bajados = new Map();
const api = (p) => bajados.get(p) ?? bajados.set(p, getText(API + p, p.replace("/", "-") + ".json").then(JSON.parse)).get(p);

/** Los textos escritos a mano aquí van en español; idiomas/*.json los traduce, igual que en la web. */
const a_mano = Object.fromEntries(await Promise.all(["en", "ru"].map(async (l) => [l, JSON.parse(await readFile(path.join(ROOT, "idiomas", l + ".json"), "utf8"))])));
const propio = (lang) => (s) => a_mano[lang]?.[s] ?? s;

// Descarga un endpoint con sus textos en el idioma pedido (inglés como reserva).
async function load(mode, name, lang) {
  const [main, es, en] = await Promise.all([
    api(`${mode}/${name}`), api(`${mode}/${name}_${lang}`), api(`${mode}/${name}_en`),
  ]);
  const clean = (s) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim() : s);
  return {
    data: main.data,
    t: (k) => clean(es.data[k] ?? en.data[k] ?? k),
    en: (k) => clean(en.data[k] ?? k),
  };
}

const r1 = (n) => Math.round(n * 10) / 10;
const p3 = (p) => [r1(p.x), r1(p.y), r1(p.z)];
const outline = (o) => (o ?? []).map((v) => [r1(v.x), r1(v.z)]);
const zone = (z) => [...p3(z.position), r1(z.top ?? z.position.y), r1(z.bottom ?? z.botom ?? z.position.y), outline(z.outline)];
const uniqBy = (list, key) => [...new Map(list.map((x) => [key(x), x])).values()];
/** La API lista a veces el mismo escolta en varias entradas: se suman. */
const juntaEscoltas = (list) => {
  const m = new Map();
  for (const [n, min, max] of list) { const v = m.get(n) ?? [n, 0, 0]; v[1] += min; v[2] += max; m.set(n, v); }
  return [...m.values()];
};

function insideBounds(geo, x, z, margin = 0) {
  const [[x1, z1], [x2, z2]] = geo.bounds;
  return x >= Math.min(x1, x2) - margin && x <= Math.max(x1, x2) + margin &&
    z >= Math.min(z1, z2) - margin && z <= Math.max(z1, z2) + margin;
}

const TRANSITO = { es: "Transitar a ", en: "Transit to ", ru: "Переход на " };

// "ZoneScavBase" no le dice nada a nadie: usamos el rótulo del plano más cercano.
function zoneName(points, labels, floors, propio) {
  if (propio && points.length) { const y = points.reduce((s, p) => s + p[1], 0) / points.length; labels = labels.filter((l) => y >= l.bottom && y <= l.top); }
  if (points.length && labels.length) {
    const cx = points.reduce((s, p) => s + p[0], 0) / points.length;
    const cz = points.reduce((s, p) => s + p[2], 0) / points.length;
    const best = labels
      .map((l) => ({ text: l.text, d: Math.hypot(l.position[0] - cx, l.position[1] - cz) }))
      .sort((a, b) => a.d - b.d)[0];
    if (best.d < 130) return best.text;
  }
  // Sin rótulo cerca (o mapa sin rótulos): vale la planta; si tampoco, sin nombre.
  if (points.length && floors.length && !labels.length) {
    const y = points.reduce((s, p) => s + p[1], 0) / points.length;
    return floors.find((f) => f.ext.some((e) => y >= e.height[0] && y < e.height[1]))?.n ?? "";
  }
  return "";
}

function buildBosses(map, src, labels, geo) {
  const { mobs } = src.data;
  const bosses = new Map();
  let aiPmc = 0;
  for (const spawn of map.bosses) {
    const mob = mobs[spawn.mob];
    if (!mob) continue;
    // En PvE los PMC de la IA llegan como "jefes" que recorren todo el mapa.
    if (["bear", "usec"].includes(mob.normalizedName)) { aiPmc++; continue; }
    const slug = mob.normalizedName;
    if (!bosses.has(slug)) {
      bosses.set(slug, {
        s: slug, n: src.t(mob.name), img: mob.imagePortraitLink ?? null,
        hp: (mob.health ?? []).reduce((s, h) => s + (h.max ?? 0), 0), w: [],
      });
    }
    bosses.get(slug).w.push({
      c: spawn.spawnChance,
      t: spawn.spawnTime ?? -1,
      sw: spawn.spawnTrigger ? 1 : 0,
      g: juntaEscoltas(spawn.escorts.map((e) => {
        const counts = (e.amount ?? []).map((a) => a.count);
        return [src.t(mobs[e.mob]?.name ?? e.mob), Math.min(...counts), Math.max(...counts)];
      }).filter((g) => Number.isFinite(g[1]) && g[2] > 0)),
      z: spawn.spawnLocations.map((l) => {
        const pts = uniqBy(l.positions.map(p3), String).filter((p) => insideBounds(geo, p[0], p[2]));
        return { n: zoneName(pts, labels, geo.floors, geo.propio), c: l.chance, p: pts };
      }).filter((l) => l.p.length),
    });
  }
  return { bosses: [...bosses.values()], aiPmc };
}

function buildSpawns(map, geo, hasAiPmc) {
  const out = { pmc: [], scav: [], sniper: [] };
  for (const s of map.spawns) {
    if (!insideBounds(geo, s.position.x, s.position.z)) continue;
    const cat = (c) => s.categories.includes(c);
    const side = (c) => s.sides.includes(c);
    if (hasAiPmc && cat("botpmc") && !cat("bot")) continue;
    // Casi todos los francotiradores Scav vienen sin la categoría «sniper»: se reconocen por su zona.
    // El de la montaña de Woods es el único punto de ZoneHighRocks reservado a la IA.
    const puesto = /snip/i.test(s.zoneName || "") || (s.zoneName === "ZoneHighRocks" && String(s.categories) === "bot");
    if (cat("sniper") || (puesto && side("scav") && cat("bot") && !cat("boss"))) out.sniper.push(p3(s.position));
    else if (cat("player") && (side("pmc") || side("all"))) out.pmc.push(p3(s.position));
    else if (side("scav") && (cat("bot") || cat("all") || cat("player"))) {
      // último valor: bit 1 = puede empezar un jugador Scav, bit 2 = aparece un Scav de la IA
      out.scav.push([...p3(s.position), (cat("player") ? 1 : 0) | (cat("bot") || cat("all") ? 2 : 0)]);
    }
  }
  for (const k in out) out[k] = uniqBy(out[k], String);
  return out;
}

function buildExtracts(map, src, base, geo, item) {
  return map.extracts.map((e) => {
    let faction = e.faction;
    if (!faction && base) {
      // Las variantes (Factory de noche, Ground Zero 21+) no traen facción: la tomamos
      // de la misma salida en el mapa base.
      const twin = base.extracts
        .filter((b) => src.en(b.name) === src.en(e.name))
        .map((b) => ({ f: b.faction, d: Math.hypot(b.position.x - e.position.x, b.position.z - e.position.z) }))
        .sort((a, b) => a.d - b.d)[0];
      if (twin && twin.d < 5) faction = twin.f;
    }
    const en = src.en(e.name);
    const x = { n: src.t(e.name), en, f: faction ?? "shared", z: zone(e) };
    if (/co-?op/i.test(en)) x.coop = 1;
    if (/flare/i.test(en)) x.flare = 1;
    if (/v-?ex/i.test(en)) x.car = 1;
    if (e.transferItem) x.item = [item(e.transferItem.item), e.transferItem.count];
    if (!insideBounds(geo, e.position.x, e.position.z, 60)) x.out = 1;
    return x;
  });
}

function buildQuests(map, tasks, traders, item) {
  const quests = [];
  const itemsById = tasks.data.questItems ?? {};
  for (const t of Object.values(tasks.data.tasks)) {
    const objectives = [];
    for (const o of t.objectives) {
      const pts = (o.possibleLocations ?? []).filter((l) => l.map === map.id).flatMap((l) => l.positions.map(p3));
      const zones = (o.zones ?? []).filter((z) => z.map === map.id).map(zone);
      if (!pts.length && !zones.length && !(o.maps ?? []).includes(map.id)) continue;
      const obj = { d: tasks.t(o.description), i: o.id.slice(-6) }; // i: con esto se le ponen sus fotos
      if (o.count > 1) obj.c = o.count;
      if (o.optional) obj.opt = 1;
      if (pts.length) obj.p = uniqBy(pts, String);
      if (zones.length) obj.z = uniqBy(zones, String);
      if (o.questItem && itemsById[o.questItem]) obj.q = tasks.t(itemsById[o.questItem].name);
      const keys = [...new Set((o.requiredKeys ?? []).flat())].map(item).filter((i) => i >= 0);
      if (keys.length) obj.k = keys;
      objectives.push(obj);
    }
    if (!objectives.length) continue;
    const q = { id: t.id, n: tasks.t(t.name), t: traders.t(traders.data.traders?.[t.trader]?.name ?? traders.data[t.trader]?.name ?? ""), l: t.minPlayerLevel ?? 0, w: t.wikiLink, o: objectives };
    if (t.kappaRequired) q.kp = 1;
    if (t.factionName && t.factionName !== "Any") q.fc = t.factionName;
    quests.push(q);
  }
  return quests.sort((a, b) => a.l - b.l || a.n.localeCompare(b.n));
}

/** Planos de tarkov.dev, con los rótulos en inglés y sus traducciones aparte. */
async function loadGeometry() {
  const snapshot = path.join(ROOT, "scripts", "geometry.json");
  // End of the Line lleva plano propio (scripts/end-of-the-line.py) mientras tarkov.dev no publique el suyo.
  const mio = JSON.parse(await readFile(path.join(ROOT, "scripts", "end-of-the-line.json"), "utf8"));
  const conMio = (x) => { if (!x.geo["end-of-the-line"]) { x.geo["end-of-the-line"] = mio.geo; for (const l of ["es", "ru"]) x.tr[l] = { ...mio.tr[l], ...x.tr[l] }; } return x; };
  try {
    const [maps, ...tr] = await Promise.all([
      getText(RAW + "data/maps.json", "geometry-maps.json"),
      ...["es", "ru"].map((l) => getText(RAW + `translations/${l}/maps.json`, `geometry-${l}.json`)),
    ]);
    const geo = {}, usados = new Set(), t = (s) => (usados.add(s), s);
    for (const group of JSON.parse(maps)) {
      const m = group.maps.find((x) => x.projection === "interactive");
      if (!m) continue;
      geo[group.normalizedName] = {
        transform: m.transform, rotation: m.coordinateRotation, bounds: m.bounds, svgBounds: m.svgBounds,
        minZoom: m.minZoom, maxZoom: m.maxZoom, tileSize: m.tileSize, tilePath: m.tilePath,
        svgPath: m.svgPath, svgLayer: m.svgLayer, heightRange: m.heightRange,
        baseName: m.layerLabel ? t(m.layerLabel) : undefined,
        floors: (m.layers ?? []).map((l) => ({ n: t(l.name), svg: l.svgLayer, tile: l.tilePath, ext: l.extents ?? [] })),
        labels: (m.labels ?? []).map((l) => ({ ...l, text: t(l.text) })),
        author: m.author, authorLink: m.authorLink,
      };
    }
    const [es, ru] = tr.map((x) => { const d = JSON.parse(x); return Object.fromEntries([...usados].filter((s) => d[s]).map((s) => [s, d[s].replace(/^(\d)a planta$/, "$1ª planta").replace("Tuneles", "Túneles")])); });
    const todo = { geo, tr: { es, ru } };
    await writeFile(snapshot, JSON.stringify(todo));
    return conMio(todo);
  } catch (error) {
    console.warn("Plano: uso la copia guardada en scripts/geometry.json →", error.message);
    return conMio(JSON.parse(await readFile(snapshot, "utf8")));
  }
}
function traduceGeo({ geo, tr }, lang) {
  const t = (s) => (s && tr[lang]?.[s]) || s, out = structuredClone(geo);
  for (const g of Object.values(out)) { g.baseName = t(g.baseName); for (const f of g.floors) f.n = t(f.n); for (const l of g.labels) l.text = t(l.text); }
  return out;
}

// Mapas sin plano publicado: una rejilla con los límites que marcan sus propios puntos.
function gridGeometry(map) {
  const pts = [...map.spawns, ...map.extracts, ...map.transits].map((s) => s.position);
  const xs = pts.map((p) => p.x), zs = pts.map((p) => p.z), pad = 25;
  const b = [[Math.max(...xs) + pad, Math.min(...zs) - pad], [Math.min(...xs) - pad, Math.max(...zs) + pad]];
  return { transform: [0.5, 0, 0.5, 0], rotation: 180, bounds: b, minZoom: 1, maxZoom: 6, floors: [], labels: [], grid: 1 };
}

async function genera(LANG, planos, OUT) {
  const geometry = traduceGeo(planos, LANG), mio = propio(LANG);
  const itemIndex = new Map();
  const itemMeta = [];
  const prices = {}, venta = {}; // venta: lo que paga el mejor comerciante; -1 si no se puede vender en el Mercadillo
  const index = { built: new Date().toISOString(), maps: [], goons: {}, containers: {} };
  const files = [];
  const summary = {};
  const guia = new Guia(LANG, mio);

  for (const mode of MODES) {
    console.log(LANG, mode.api);
    const [maps, items, tasks, traders, hideout, barters, crafts] = await Promise.all([
      ...["maps", "items", "tasks", "traders", "hideout"].map((n) => load(mode.api, n, LANG)),
      ...["barters", "crafts"].map((n) => api(`${mode.api}/${n}`)),
    ]);
    guia.modo(mode.id, { maps, items, tasks, traders, hideout, barters, crafts }, MAPS);
    if (mode.id === "season") guia.temporada(await load(mode.api, "season", LANG).catch(() => null)); // entre temporadas puede no existir
    const all = items.data.items;
    const cats = items.data.handbookCategories;
    prices[mode.id] ??= {}; venta[mode.id] ??= {};

    const item = (id) => {
      const it = all[id];
      if (!it) return -1;
      if (!itemIndex.has(id)) {
        itemIndex.set(id, itemMeta.length);
        const es = items.t(it.name), en = items.en(it.name);
        const cat = cats[it.handbookCategories?.[0]];
        itemMeta.push([id, items.t(it.shortName), es, en === es ? 0 : en, it.width * it.height, cat ? items.t(cat.name) : ""]);
      }
      const i = itemIndex.get(id);
      const trader = Math.max(0, ...(it.sellToTrader ?? []).map((s) => s.priceRUB));
      const flea = it.types?.includes("noFlea") ? 0 : (it.avg24hPrice ?? 0);
      prices[mode.id][i] = Math.round(Math.max(trader, flea));
      venta[mode.id][i] = it.types?.includes("noFlea") ? -1 : Math.round(trader);
      return i;
    };

    const byName = Object.fromEntries(Object.values(maps.data.maps).map((m) => [m.normalizedName, m]));
    const slugById = {};
    for (const def of MAPS) for (const v of def.variants) if (byName[v]) slugById[byName[v].id] = def.slug;

    for (const [, c] of Object.entries(maps.data.lootContainers)) index.containers[c.normalizedName] ??= maps.t(c.name);
    index.goons[mode.id] = (maps.data.goonReports ?? [])
      .map((g) => ({ m: slugById[g.map], t: Number(g.timestamp) })).filter((g) => g.m)
      .sort((a, b) => b.t - a.t).slice(0, 5);

    for (const def of MAPS) {
      const geo = geometry[def.slug] ?? (byName[def.slug] && gridGeometry(byName[def.slug]));
      if (!geo) continue;
      geometry[def.slug] = geo;
      for (const [vi, v] of def.variants.entries()) {
        const map = byName[v];
        if (!map) continue;
        const inB = (o) => insideBounds(geo, o.position.x, o.position.z);
        const { bosses, aiPmc } = buildBosses(map, maps, geo.labels, geo);
        const containers = {};
        for (const c of map.lootContainers) {
          if (!inB(c)) continue;
          (containers[maps.data.lootContainers[c.lootContainer].normalizedName] ??= []).push(p3(c.position));
        }
        const out = {
          duration: map.raidDuration, players: map.players, wiki: map.wiki,
          level: [map.minPlayerLevel ?? 0, map.maxPlayerLevel ?? 100],
          access: (map.accessKeys ?? []).map(item).filter((i) => i >= 0),
          spawns: buildSpawns(map, geo, aiPmc > 0), bosses, aiPmc,
          extracts: buildExtracts(map, maps, vi > 0 ? byName[def.variants[0]] : null, geo, item),
          // algunos tránsitos nuevos llegan sin traducir («tr_woods_eol_01_DESC»)
          transits: map.transits.map((t) => ({ n: /_DESC$/.test(maps.t(t.description)) ? TRANSITO[LANG] + maps.t(byName[slugById[t.map]]?.name) : maps.t(t.description), to: slugById[t.map] ?? null, z: zone(t) })),
          locks: map.locks.filter(inB).map((l) => [...p3(l.position), item(l.key), l.lockType, l.needsPower ? 1 : 0]).filter((l) => l[3] >= 0),
          containers,
          loose: map.lootLoose.filter(inB).map((l) => [...p3(l.position), [...new Set(l.items.map(item))].filter((i) => i >= 0)]).filter((l) => l[3].length),
          switches: map.switches.filter(inB).map((s) => { const en = maps.en(s.name); return LANG === "en" ? [...p3(s.position), en] : [...p3(s.position), mio(SWITCHES[en] ?? en), en]; }),
          guns: map.stationaryWeapons.filter(inB).map((g) => [...p3(g.position), maps.t(maps.data.stationaryWeapons[g.stationaryWeapon].name)]),
          hazards: map.hazards.filter(inB).map((h) => [h.hazardType, ...zone(h)]),
          mortar: (map.artillery?.zones ?? []).filter(inB).map(zone),
          btr: (map.btrStops ?? []).map((b) => [r1(b.x), r1(b.y), r1(b.z), maps.t(b.name)]),
          quests: buildQuests(map, tasks, traders, item),
        };
        files.push([`${mode.id}/${v}.json`, out]);
        if (vi === 0) (summary[def.slug] ??= {})[mode.id] = bosses
          .filter((b) => b.s !== "santa-claus")
          .map((b) => [b.n, Math.max(...b.w.map((w) => w.c)), ["knight", "partisan", "cultist-priest"].includes(b.s) || b.s.startsWith("untar") ? 1 : 0, b.s, b.img])
          .sort((a, b) => a[2] - b[2] || b[1] - a[1]).slice(0, 3).map(([n, c, , s, img]) => [n, c, s, img]); // primero los propios del mapa
      }
      if (!index.maps.some((m) => m.slug === def.slug)) {
        index.maps.push({
          slug: def.slug, name: maps.t(byName[def.slug].name),
          variants: def.variants.filter((v) => byName[v]).map((v, i) => ({ id: v, label: mio(def.labels?.[i] ?? "") })),
          wiki: byName[def.slug].wiki?.split("/wiki/")[1], duration: byName[def.slug].raidDuration, players: byName[def.slug].players,
          bosses: summary[def.slug], scav: 0, geo,
        });
      }
    }
  }

  // ¿Se puede entrar como Scav? Solo si hay alguna salida propia de Scav.
  for (const m of index.maps) if (files.some(([n, d]) => m.variants.some((v) => n.endsWith(`/${v.id}.json`)) && d.extracts.some((e) => e.f === "scav"))) m.scav = 1;

  // Comprobaciones: mejor que falle el despliegue a publicar un mapa vacío.
  const problems = [];
  for (const def of MAPS) if (!index.maps.some((m) => m.slug === def.slug)) problems.push(`falta ${def.slug}`);
  for (const [name, d] of files) {
    if (name.endsWith("/customs.json") && (d.extracts.length < 10 || !d.bosses.length || d.loose.length < 50)) problems.push(`${name} incompleto`);
  }
  problems.push(...guia.comprueba());
  if (problems.length) throw new Error("Datos sospechosos: " + problems.join(", "));

  for (const m of MODES) await rm(path.join(OUT, m.id), { recursive: true, force: true }), await mkdir(path.join(OUT, m.id), { recursive: true });
  await rm(path.join(OUT, "guia"), { recursive: true, force: true });
  for (const m of MODES) await mkdir(path.join(OUT, "guia", m.id), { recursive: true });
  // Lo que tarkov.dev no trae (eventos, historia, Arena, retiradas) sale de la wiki. Se lee una vez para los tres idiomas.
  deWiki ??= await leeMisiones(new Set(MODES.flatMap((m) => titulosDe(guia.files.find(([n]) => n === `guia/${m.id}/misiones.json`)[1]))));
  guia.files.push(["guia/extra.json", await extra(LANG, deWiki, guia.files, index.maps.map((m) => ({ slug: m.slug, n: m.name, en: decodeURIComponent(m.wiki ?? m.name).replace(/_/g, " ") })), guia.logros)]);
  let bytes = 0;
  const save = async (name, value) => { const s = JSON.stringify(value); bytes += s.length; await writeFile(path.join(OUT, name), s); };
  for (const [name, d] of files) await save(name, d);
  for (const [name, d] of guia.files) await save(name, d);
  await save("items.json", { items: itemMeta, prices, venta });
  await save("index.json", index);
  console.log(`Listo ${LANG}: ${files.length} mapas, ${itemMeta.length} objetos, ${(bytes / 1e6).toFixed(1)} MB`);
}

let deWiki = null;
const planos = await loadGeometry();
await rm(OUT, { recursive: true, force: true });
for (const lang of LANGS) { await mkdir(path.join(OUT, lang), { recursive: true }); await genera(lang, planos, path.join(OUT, lang)); }
