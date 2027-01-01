/**
 * Datos de la guía (objetos, comercio, misiones, refugio, jefes, logros…).
 * Lo llama build-data.mjs con los mismos endpoints que ya ha descargado.
 *
 * Los objetos se guardan una sola vez y todo lo demás los nombra por su posición en la
 * lista: así 5.700 objetos con precios, trueques y misiones caben en unos cientos de KB.
 */
const IMG = "https://assets.tarkov.dev/";
const r2 = (n) => (typeof n === "number" ? Math.round(n * 1000) / 1000 : n);
const limpio = (o) => { for (const k in o) if (o[k] == null || o[k] === "" || o[k] === false || (Array.isArray(o[k]) && !o[k].length)) delete o[k]; return o; };
/** Quita las marcas y recuentos a cero. Nunca los índices: el 0 es Prapor. */
const sin0 = (o, ...ks) => { for (const k of ks) if (o[k] === 0) delete o[k]; return limpio(o); };
const CURA = { LightBleeding: "Hemorragia leve", HeavyBleeding: "Hemorragia grave", Fracture: "Fractura", Contusion: "Contusión", LostLimb: "Extremidad destruida", Intoxication: "Intoxicación", RadExposure: "Radiación" };
// La API da el calibre pegado ("Caliber762x39"); en el juego lleva punto.
const CALIBRE = {
  "1143x23ACP": ".45 ACP", "762x35": ".300 Blackout", "86x70": ".338 Lapua", "127x33": ".50 AE", "127x99": ".50 BMG", "9x33R": ".357 Magnum", "366TKM": ".366 TKM", "12g": "12/70", "20g": "20/70",
  "40mmRU": "40 mm VOG", "40x46": "40x46", "20x1mm": "20x1 mm", "725": "72,5 mm", "26x75": "26x75", "23x75": "23x75", "9x18PM": "9x18 PM", "9x18PMM": "9x18 PMM", "9x19PARA": "9x19 Parabellum", "9x21": "9x21", "9x39": "9x39",
  "556x45NATO": "5.56x45 NATO", "545x39": "5.45x39", "762x39": "7.62x39", "762x51": "7.62x51 NATO", "762x54R": "7.62x54R", "762x25TT": "7.62x25 TT", "46x30": "4.6x30 HK", "57x28": "5.7x28 FN", "127x55": "12.7x55", "127x108": "12.7x108", "68x51": "6.8x51", "784x49": "7.84x49", "93x64": "9.3x64", "58x42": "5.8x42", "30x29": "30x29",
};
const calibre = (c) => { const k = (c ?? "").replace(/^Caliber/, ""); return CALIBRE[k] ?? k; };

export class Guia {
  constructor(lang, mio) { this.lang = lang; this.mio = mio; this.files = []; this.ids = null; }

  /** Lista única de objetos, igual en todos los modos (se toma del primero). */
  objetos(items) {
    const all = items.data.items, cats = items.data.handbookCategories, listaCat = Object.values(cats), idCat = new Map(listaCat.map((c, i) => [c.id, i]));
    this.ids = new Map(Object.keys(all).map((id, i) => [id, i]));
    const ix = (l) => (l ?? []).map((x) => this.ix(typeof x === "string" ? x : x.id)).filter((i) => i >= 0);
    // Los nombres de piezas y zonas se repiten miles de veces.
    const listas = [], idLista = new Map();
    const lista = (l) => { const k = l.join(); if (!idLista.has(k)) { idLista.set(k, listas.length); listas.push(l); } return idLista.get(k); };
    const compat = {}, textos = [], filas = [];
    for (const it of Object.values(all)) {
      const p = it.properties ?? {}, t = (p.propertiesType ?? "").replace("ItemProperties", "");
      const i = filas.length, efectos = (p.stimEffects ?? []).map((e) => limpio({ n: items.t(e.skill ?? e.type), v: r2(e.value), d: e.duration, r: e.delay, pr: e.chance !== 1 ? e.chance : 0 }));
      const prop = sin0({
        t, cal: calibre(p.caliber), // comunes
        erg: r2(p.ergonomics ?? it.ergonomicsModifier) || 0, rec: r2(p.recoilModifier ?? 0) || 0, pre: r2(p.accuracyModifier ?? 0) || 0,
        rv: p.recoilVertical, rh: p.recoilHorizontal, cad: p.fireRate, alc: p.effectiveDistance, modos: p.fireModes?.map((m) => items.t(m)), moa: r2(p.moa),
        cap: p.capacity, mun: ix(p.allowedAmmo), base: p.baseItem ? this.ix(p.baseItem) : null, def: p.default ? 1 : 0, pres: ix(p.presets), pdef: p.defaultPreset ? this.ix(p.defaultPreset) : null,
        zoom: p.zoomLevels?.flat().length ? [...new Set(p.zoomLevels.flat())] : null,
        dan: p.damage, penp: p.penetrationPower, dbl: p.armorDamage, frag: r2(p.fragmentationChance), vel: p.initialSpeed, per: p.projectileCount > 1 ? p.projectileCount : 0, traz: p.tracer ? 1 : 0, sl: r2(p.lightBleedModifier), sg: r2(p.heavyBleedModifier), prm: t === "Ammo" ? r2(p.accuracyModifier) : null, rem: t === "Ammo" ? r2(p.recoilModifier) : null, pila: p.stackMaxSize,
        cl: p.class, dur: p.durability, mat: p.material ? items.t("Mat" + p.material) : null, tipo: p.armorType && p.armorType !== "None" ? items.t(p.armorType) : null, golpe: r2(p.bluntThroughput), zon: p.zones ? [...new Set(p.zones.map((z) => items.t(z)))] : null,
        vm: r2(p.speedPenalty), vg: r2(p.turnPenalty), ve: r2(p.ergoPenalty), sor: p.deafening && p.deafening !== "None" ? p.deafening : null, cieg: r2(p.blindnessProtection), nocas: p.blocksHeadset ? 1 : 0,
        rej: p.grids?.map((g) => [g.width, g.height]), usos: p.uses ?? null, uds: p.units ?? null, ene: p.energy, hid: p.hydration, ps: p.hitpoints, tu: p.useTime, cura: p.cures?.map((c) => (CURA[c] ? this.mio(CURA[c]) : items.t(c))), efe: efectos,
        esp: p.fuse, dmin: p.minExplosionDistance, dmax: p.maxExplosionDistance, esq: p.fragments, corte: p.slashDamage, punta: p.stabDamage,
        dolor: p.painkillerDuration, dmod: r2(p.distanceModifier), rui: it.loudness,
      }, "per", "traz", "nocas", "erg", "rec", "pre", "cl", "dur", "golpe", "vm", "vg", "ve", "cieg", "rui", "ene", "hid", "sl", "sg", "prm", "rem", "def");
      const es = items.t(it.name), en = items.en(it.name);
      filas.push([it.id, it.normalizedName, es, en === es ? 0 : en, items.t(it.shortName), (it.handbookCategories ?? []).map((c) => idCat.get(c)).filter((x) => x >= 0),
        it.width, it.height, r2(it.weight), it.basePrice, it.backgroundColor, it.types.includes("noFlea") ? 1 : 0, prop, it.containsItems.map((c) => [this.ix(c.item), c.count]), it.wikiLink?.split("/wiki/")[1] ?? "", it.minLevelForFlea ?? 0]);
      const d = items.t(it.description); textos.push(d === it.description ? "" : d);
      const sl = [...(p.slots ?? []).map((s) => [items.t(s.name), s.required ? 1 : 0, lista(ix(s.filters?.allowedItems))]), ...(p.armorSlots ?? []).filter((s) => s.allowedPlates?.length).map((s) => [items.t(s.name), 0, lista(ix(s.allowedPlates))])].filter((s) => listas[s[2]].length);
      if (sl.length) compat[i] = sl;
    }
    this.files.push(["guia/objetos.json", {
      o: filas, cats: listaCat.map((c) => [items.t(c.name), c.normalizedName, c.parent ? idCat.get(c.parent) : -1]),
    }], ["guia/textos.json", textos], ["guia/compat.json", { s: compat, l: listas }]);
  }

  ix(id) { return this.ids.get(id) ?? -1; }

  modo(mode, { maps, items, tasks, traders, hideout, barters, crafts }, defs) {
    if (!this.ids) this.objetos(items);
    const all = items.data.items, T = Object.values(traders.data.traders ?? traders.data), idT = new Map(T.map((t, i) => [t.id, i]));
    const H = Object.values(hideout.data), idH = new Map(H.map((h, i) => [h.id, i])), Q = Object.values(tasks.data.tasks), idQ = new Map(Q.map((q, i) => [q.id, i]));
    const byId = maps.data.maps, varDe = new Map(); for (const d of defs) for (const v of d.variants) { const m = Object.values(byId).find((x) => x.normalizedName === v); if (m) varDe.set(m.id, [d.slug, v]); }
    const mapa = (id) => varDe.get(id)?.[0], uno = (l) => [...new Set(l)].filter((x) => x != null);
    const cant = (l) => (l ?? []).map((r) => [this.ix(r.item), r.count, ...(r.attributes?.tool ? [1] : [])]).filter((r) => r[0] >= 0);

    // Precios: [media 24 h, mínimo, cambio 48 h %, venta a comerciantes, compra a comerciantes]
    const precios = Object.keys(all).length === this.ids.size ? [] : new Array(this.ids.size).fill(0);
    for (const it of Object.values(all)) {
      const i = this.ix(it.id); if (i < 0) continue;
      precios[i] = [it.avg24hPrice ?? 0, it.lastLowPrice ?? 0, it.changeLast48hPercent ?? 0,
        (it.sellToTrader ?? []).map((s) => [idT.get(s.trader), s.priceRUB]).sort((a, b) => b[1] - a[1]),
        (it.buyFromTrader ?? []).map((s) => [idT.get(s.trader), s.price, s.currency, s.minTraderLevel ?? 1, s.taskUnlock ? idQ.get(s.taskUnlock) ?? -1 : -1, s.buyLimit || 0, s.priceRUB])];
    }
    this.files.push([`guia/${mode}/precios.json`, precios]);

    // Dónde aparece cada objeto suelto y qué abre cada llave
    const donde = {}, abre = {};
    for (const d of defs) {
      const m = Object.values(byId).find((x) => x.normalizedName === d.variants[0]); if (!m) continue;
      for (const l of m.lootLoose) for (const id of new Set(l.items)) { const i = this.ix(id); if (i >= 0) { const o = (donde[i] ??= {}); o[d.slug] = (o[d.slug] ?? 0) + 1; } }
      for (const l of m.locks) { const i = this.ix(l.key); if (i >= 0) { const o = (abre[i] ??= {}); o[d.slug] = (o[d.slug] ?? 0) + 1; } }
      for (const k of m.accessKeys ?? []) { const i = this.ix(k); if (i >= 0) (abre[i] ??= {})[d.slug] ??= 0; }
    }
    this.files.push([`guia/${mode}/donde.json`, { loot: donde, abre }]);

    // Comercio y refugio
    const req = (t) => (t ? idQ.get(t) ?? -1 : -1);
    this.files.push([`guia/${mode}/comercio.json`, {
      flea: limpio({ nivel: items.data.fleaMarket.minPlayerLevel, ti: items.data.fleaMarket.sellOfferFeeRate, tr: items.data.fleaMarket.sellRequirementFeeRate }),
      t: T.map((t) => ({ id: t.id, s: t.normalizedName, n: traders.t(t.name), d: traders.t(t.description), img: t.imageLink, m: t.currency, r: Date.parse(t.resetTime) || 0, l: t.levels.map((l) => [l.level, l.requiredPlayerLevel, l.requiredReputation, l.requiredCommerce, l.payRate, l.insuranceRate, l.repairCostMultiplier]) })),
      h: H.map((h) => ({ s: h.normalizedName, n: hideout.t(h.name), img: h.imageLink, l: h.levels.map((l) => limpio({
        l: l.level, t: l.constructionTime, d: hideout.t(l.description), o: l.itemRequirements.map((r) => [this.ix(r.item), r.count, r.attributes?.foundInRaid ? 1 : 0]).filter((r) => r[0] >= 0),
        h: l.stationLevelRequirements.map((r) => [idH.get(r.station), r.level]), sk: l.skillRequirements.map((r) => [hideout.t(r.skill), r.level]), c: l.traderRequirements.map((r) => [idT.get(r.trader), r.value, r.requirementType]),
        b: (l.bonuses ?? []).map((b) => [hideout.t(b.name), b.value ?? 0, b.type]),
      })) })),
      b: barters.data.map((b) => limpio({ c: idT.get(b.trader), n: b.minTraderLevel, q: req(b.taskUnlock), lim: b.buyLimit, p: cant(b.requiredItems), o: cant([b.offeredItem])[0] })).filter((b) => b.o && b.c >= 0),
      f: crafts.data.map((c) => limpio({ e: idH.get(c.station), n: c.level, q: req(c.taskUnlock), s: c.duration, p: cant(c.requiredItems), qi: (c.requiredQuestItems ?? []).length, o: cant([c.productItem])[0], ed: c.gameEditions })).filter((c) => c.o && c.e >= 0),
    }]);

    // Misiones completas
    const qi = tasks.data.questItems ?? {};
    const premio = (r) => limpio({
      rep: r.traderStanding.map((s) => [idT.get(s.trader), s.standing]), o: r.items.map((i) => [this.ix(i.item), i.count]).filter((x) => x[0] >= 0),
      ofe: r.offerUnlock.map((u) => [idT.get(u.trader), u.level, this.ix(u.item)]).filter((x) => x[2] >= 0), fab: r.craftUnlock.map((u) => [idH.get(u.station), u.level, this.ix(u.item)]).filter((x) => x[2] >= 0),
      hab: r.skillLevelReward.map((s) => [items.t(s.skill), s.level]), com: r.traderUnlock.map((t) => idT.get(typeof t === "string" ? t : t.id)).filter((x) => x >= 0),
      per: r.customization.map((c) => tasks.t(c.name)),
    });
    this.files.push([`guia/${mode}/misiones.json`, Q.map((q) => {
      const o = q.objectives.map((o) => {
        const l = uno([...(o.maps ?? []), ...(o.zones ?? []).map((z) => z.map), ...(o.possibleLocations ?? []).map((x) => x.map)].map(mapa)), its = (o.items ?? []).map((i) => this.ix(i)).filter((i) => i >= 0);
        return sin0({
          d: tasks.t(o.description), t: o.type, c: o.count > 1 ? o.count : 0, op: o.optional ? 1 : 0, m: l, pos: (o.zones?.length || o.possibleLocations?.length) ? 1 : 0,
          i: its.length > 40 ? its.slice(0, 40) : its, ni: its.length > 40 ? its.length : 0, fir: o.foundInRaid ? 1 : 0, qi: o.questItem && qi[o.questItem] ? [tasks.t(qi[o.questItem].name), qi[o.questItem].iconLink?.replace(IMG, "")] : null,
          k: (o.requiredKeys ?? []).map((g) => g.map((k) => this.ix(k)).filter((i) => i >= 0)).filter((g) => g.length), ar: (o.usingWeapon ?? []).map((w) => this.ix(w?.id ?? w)).filter((i) => i >= 0).slice(0, 40), ma: o.markerItem ? this.ix(o.markerItem) : null,
        }, "c", "op", "pos", "ni", "fir");
      });
      return sin0({
        id: q.id, n: tasks.t(q.name), en: tasks.en(q.name), s: q.normalizedName, c: idT.get(q.trader), l: q.minPlayerLevel ?? 0, m: q.map ? mapa(q.map) : null, w: q.wikiLink?.split("/wiki/")[1], x: q.experience, img: q.taskImageLink && !q.taskImageLink.includes("unknown-task") ? 1 : 0,
        kp: q.kappaRequired ? 1 : 0, lk: q.lightkeeperRequired ? 1 : 0, av: q.otherRequirements?.some((r) => /dialogue|globalVariable/.test(r.type)) ? 1 : 0, fc: q.factionName !== "Any" ? q.factionName : null, rst: q.restartable ? 1 : 0, esp: q.availableDelaySecondsMin || 0,
        pre: q.taskRequirements.map((r) => [idQ.get(r.task), r.status.join()]).filter((r) => r[0] >= 0), rc: (q.traderRequirements ?? []).map((r) => [idT.get(r.trader), r.requirementType, r.value, r.compareMethod]),
        o, fallo: (q.failConditions ?? []).map((f) => tasks.t(f.description)).filter((s) => s && !/^[0-9a-f]{24}/.test(s)), ini: premio(q.startRewards), fin: premio(q.finishRewards),
      }, "img", "kp", "lk", "av", "rst", "esp");
    })]);

    // Jefes y demás enemigos
    const zonas = {};
    for (const [id, [slug, v]] of varDe) for (const b of byId[id].bosses) {
      const z = ((zonas[b.mob] ??= {})[v] ??= { m: slug, v, c: 0, e: [] }); z.c = Math.max(z.c, b.spawnChance);
      for (const e of b.escorts) { z.e.push(maps.t(maps.data.mobs[e.mob]?.name ?? e.mob)); const y = ((zonas[e.mob] ??= {})[v] ??= { m: slug, v, c: 0, e: [], con: maps.t(maps.data.mobs[b.mob]?.name ?? b.mob) }); if (y.con) y.c = Math.max(y.c, b.spawnChance); }
    }
    const ranura = { FirstPrimaryWeapon: "Arma principal", SecondPrimaryWeapon: "Arma principal", Holster: "Pistola", Headwear: "Cabeza", FaceCover: "Cara", Eyewear: "Gafas", Earpiece: "Auriculares", ArmorVest: "Blindaje", TacticalVest: "Chaleco", Backpack: "Mochila", Scabbard: "Cuerpo a cuerpo", ArmBand: "Brazalete" };
    this.files.push([`guia/${mode}/jefes.json`, Object.values(maps.data.mobs).filter((m) => zonas[m.id]).map((m) => {
      const eq = {}, saco = new Map();
      for (const e of m.equipment ?? []) {
        const r = ranura[e.attributes?.slot], i = this.ix(e.item); if (i < 0) continue;
        if (r) ((eq[r] ??= new Set()).add(i)); else if (e.attributes?.slot === "cartridges" || e.attributes?.slot === "main") (eq[e.attributes.slot === "main" ? "Dentro del equipo" : "Munición"] ??= new Set()).add(i);
        if (/PrimaryWeapon|Holster/.test(e.attributes?.slot ?? "")) for (const c of e.contains ?? []) if (/cartridges|patron/.test(c.attributes?.slotNameId ?? "")) (eq["Munición"] ??= new Set()).add(this.ix(c.item));
      }
      for (const l of m.items ?? []) { const i = this.ix(l.id); if (i >= 0) saco.set(i, Math.max(saco.get(i) ?? 0, l.attributes?.prevalence ?? 0)); }
      const n = maps.t(m.name);
      return limpio({ s: m.normalizedName, n, en: maps.en(m.name) === n ? 0 : maps.en(m.name), img: m.imagePortraitLink?.includes("unknown") ? null : m.imagePortraitLink, pos: m.imagePosterLink?.includes("unknown") ? null : m.imagePosterLink,
        hp: (m.health ?? []).map((h) => [maps.t(h.bodyPart), h.max]), z: Object.values(zonas[m.id]).map((z) => limpio({ ...z, e: [...new Set(z.e)] })), eq: Object.entries(eq).filter(([k]) => k !== "Dentro del equipo").map(([k, v]) => [this.mio(k), [...v].filter((i) => i >= 0)]),
        lo: [...saco].sort((a, b) => b[1] - a[1]).slice(0, 80).map(([i, p]) => [i, r2(p)]) });
    }).sort((a, b) => (a.z.every((z) => z.con) - b.z.every((z) => z.con)) || (a.en || a.n).localeCompare(b.en || b.n))]);

    // Logros, prestigio, habilidades y niveles: iguales en todos los modos
    if (mode === "pvp") {
      const cat = (k) => k?.replace(IMG, "");
      this.logros = new Map(Object.values(tasks.data.achievements).map((a) => [tasks.en(a.name).toLowerCase(), tasks.t(a.name)]));
      this.files.push(["guia/progreso.json", {
        logros: Object.values(tasks.data.achievements).map((a) => limpio({ id: a.id, n: tasks.t(a.name), d: tasks.t(a.description), r: a.normalizedRarity, b: a.normalizedSide, p: a.adjustedPlayersCompletedPercent ?? a.playersCompletedPercent, h: a.hidden ? 1 : 0, img: cat(a.imageLink) })),
        prestigio: tasks.data.prestige.map((p) => ({ l: p.prestigeLevel, n: tasks.t(p.name), img: cat(p.imageLink), ico: cat(p.iconLink), o: p.conditions.map((c) => limpio({ t: c.type, c: c.count, q: c.task, nv: c.playerLevel ?? c.level ?? c.stationLevel, sk: c.skill ? items.t(c.skill) : null, h: c.station ? idH.get(c.station) : null, i: (c.items ?? []).slice(0, 1).map((i) => this.ix(i)), d: /^[0-9a-f]{24}$/.test(tasks.t(c.description)) ? null : tasks.t(c.description) })), r: premio(p.rewards), g: p.transferSettings.filter((t) => t.gridWidth).map((t) => [t.gridWidth, t.gridHeight]) })),
        habilidades: items.data.skills.map((s) => ({ n: items.t(s.name), w: s.wikiLink?.split("/wiki/")[1], img: cat(s.imageLink) })),
        niveles: items.data.playerLevels.map((l) => l.exp),
      }]);
    }
  }

  temporada(s) {
    if (!s) return;
    const p = (l) => l.map((x) => limpio({ id: x.id, n: s.t(x.name), d: s.t(x.description), p: x.points, x: x.exclusiveToPerks, img: x.imageLink?.replace(IMG, "") }));
    this.files.push(["guia/temporada.json", { n: s.t(s.data.name), ini: s.data.start, fin: s.data.end, img: s.data.imageLink, comunes: p(s.data.perks.common), personales: p(s.data.perks.personal) }]);
  }

  comprueba() {
    const f = Object.fromEntries(this.files), malo = [];
    if (f["guia/objetos.json"].o.length < 4000) malo.push("pocos objetos");
    for (const m of ["pvp", "pve", "season"]) if (f[`guia/${m}/misiones.json`].length < 300 || f[`guia/${m}/comercio.json`].b.length < 300) malo.push(`guía de ${m} incompleta`);
    return malo;
  }
}
