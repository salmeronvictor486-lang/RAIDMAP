/** Pasa lo que lee misiones.mjs de la wiki a data/<idioma>/guia/extra.json, con los nombres, objetos y mapas de la web. */
import { readFile } from "node:fs/promises";
import { aSlug, enTexto, lee, titulosDe } from "./misiones.mjs";
import { molde, traductor } from "./misiones-idioma.mjs";

const aqui = (f) => new URL(f, import.meta.url);
const lineas = async (f) => (await readFile(aqui(f), "utf8")).split("\n").filter((l) => l.includes("¦") && !l.startsWith("# ")).map((l) => l.split("¦"));
/** Lo que dice ahora la wiki; si no responde, la copia del repo. */
export async function leeMisiones(ya) {
  try { const d = await lee(ya); JSON.parse(enTexto(d)); return d; }
  catch (e) { console.log(`::warning::Misiones de la wiki: uso la copia guardada (${e.message})`); const d = JSON.parse(await readFile(aqui("misiones.json"), "utf8")); d.ms = d.ms.filter((m) => !ya.has(m.t)); return d; }
}
const sin0 = (o) => { for (const k in o) if (o[k] == null || o[k] === 0 || o[k] === "" || (Array.isArray(o[k]) && !o[k].length)) delete o[k]; return o; };
const n1 = (s) => +String(s).replace(/,/g, "");

/** files: los que ha preparado Guia; maps: [{ slug, en, n }]; logro: nombre en inglés → en el idioma. */
export async function extra(lang, { ms, ev }, files, maps, logro = new Map()) {
  const f = Object.fromEntries(files), O = f["guia/objetos.json"].o, MODOS = ["pvp", "pve", "season"], Q = MODOS.flatMap((m) => f[`guia/${m}/misiones.json`]);
  const tabla = new Map((await lineas("misiones-textos.txt")).map(([a, b, c]) => [a, [b, c]])), nombres = new Map((await lineas("misiones-nombres.txt")).map(([a, b, c]) => [a, [b, c]]));
  const tr = traductor(lang, tabla), L = lang === "es" ? 0 : 1, faltan = [];
  const obj = new Map(); O.forEach((o, i) => { for (const k of [o[3] || o[2], decodeURIComponent(o[14]).replace(/_/g, " ").split("#")[0]]) if (k && !obj.has(k.toLowerCase())) obj.set(k.toLowerCase(), i); });
  const com = new Map(f["guia/pvp/comercio.json"].t.map((t) => [t.s, t])), mapa = new Map(maps.map((m) => [m.en.toLowerCase(), m]));
  const objeto = (s) => obj.get(s.toLowerCase()) ?? obj.get(s.toLowerCase().replace(/s$/, ""));
  const resuelve = (a, b) => {
    const k = a.toLowerCase().split("#")[0], t = b.toLowerCase();
    if (com.has(aSlug(k))) return { en: b, n: com.get(aSlug(k)).n, k: "t", s: aSlug(k) };
    if (mapa.has(k)) return { en: b, n: mapa.get(k).n, k: "m", s: mapa.get(k).slug };
    if (obj.has(k) && (t.includes(k.split(" ")[0]) || k.includes(t))) { const i = obj.get(k); return { en: b, n: O[i][2], k: "o", i }; }
    return null;
  };
  /** «Gladiator Life - Part 2» → base traducida y « - Parte 2». */
  const nombre = (t, ru) => {
    const limpio = t.replace(/\s*\((?:\d{4}|quest|story chapter|Prestige \d+|[^()]*\d{4})\)$/, (x) => (/Prestige/.test(x) ? x.replace("Prestige", { es: "Prestigio", ru: "Престиж" }[lang] ?? "Prestige") : "")); if (lang === "en") return limpio;
    if (L && ru) return ru.replace(/\s*\((?:\d{4}|квест|задание|глава[^)]*)\)$/, "");
    const [, pre, , fin] = /^(.*?)(\s*\([^)]*\))?$/.exec(limpio).concat(""), suf = /\([^)]*\)$/.exec(limpio)?.[0] ?? "", p = / - Part (\d+)$/.exec(pre), x = nombres.get(p ? pre.slice(0, p.index) : pre)?.[L];
    return x ? x + (p ? (L ? `. Часть ${p[1]}` : ` - Parte ${p[1]}`) : "") + (suf ? " " + suf : "") : limpio;
  };
  const frase = (s) => { const [x, e] = molde(s, resuelve), r = tr(x, e); if (!r && !faltan.includes(x)) faltan.push(x); return [r ?? x.replace(/\{(\d+)\}/g, (_, i) => e[i].en), e, !r]; };
  const objetivo = ([t, sub]) => {
    const op = /^\(Optional\)\s*/i.test(t), s = t.replace(/^\(Optional\)\s*/i, "").replace(/[.;]$/, ""), [d, e, en] = frase(s), its = [...new Set(e.filter((x) => x.k === "o").map((x) => x.i))], dar = /^(?:hand over|stash|plant|obtain and hand|find and hand)/i.test(s);
    return sin0({ d: d[0].toUpperCase() + d.slice(1), op: op ? 1 : 0, sub: sub && !op ? 1 : 0, m: [...new Set(e.filter((x) => x.k === "m").map((x) => x.s))], i: its, c: its.length === 1 ? n1(/(?:^|\s)(\d[\d,]*)\s/.exec(s.replace(/\[\[.*?\]\]/g, "[["))?.[1] ?? 0) : 0, t: dar ? "giveItem" : "", fir: /found in raid/i.test(s) ? 1 : 0, en: en && lang !== "en" ? 1 : 0 });
  };
  const DIV = { Roubles: "roubles", Dollars: "dollars", Euros: "euros" }, slugO = new Map(O.map((o, i) => [o[1], i]));
  const premio = (l = []) => {
    const r = { o: [], rep: [], ofe: [], fab: [], arm: [], otr: [] }; let x = 0, m;
    for (const t of l) {
      const s = t.replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, "$1").trim(), [, a] = /\[\[([^|\]]+)/.exec(t) ?? [], i = a != null ? objeto(a.trim()) : undefined;
      if (/with intelligence cent(?:er|re)/i.test(s) || /^\?/.test(s)) continue; // la misma recompensa con el centro de inteligencia mejorado
      if ((m = /^\+?([\d,]+) EXP$/.exec(s))) x = n1(m[1]);
      else if ((m = /^([\d,]+) (Roubles|Dollars|Euros)/.exec(s))) r.o.push([slugO.get(DIV[m[2]]), n1(m[1])]);
      else if ((m = /^(.+?) Rep \+?([-–−]?[\d.]+)$/.exec(s))) { const c = com.get(aSlug(m[1].replace("Jeager", "Jaeger"))); if (c) r.rep.push([c.s, +m[2].replace(/[–−]/, "-")]); }
      else if ((m = /^Unlocks (?:purchase of|barter for) (.+?) (?:at|from) (.+?) LL(\d)/.exec(s)) && i != null && com.has(aSlug(m[2]))) r.ofe.push([aSlug(m[2]), +m[3], i]);
      else if (/^Unlocks craft for/.test(s) && i != null) r.fab.push([0, 1, i]);
      else if (/in the Armory$/.test(s) && i != null) r.arm.push([i]);
      else if ((m = /^(\d[\d,]*)\s?[×x]?\s/.exec(s)) && i != null) r.o.push([i, n1(m[1])]);
      else if (i != null && s === t.replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, "$1") && /^\[\[[^\]]+\]\]$/.test(t)) r.o.push([i, 1]);
      else if ((m = /^(?:\+)?([\d,]+) Battle Points$/.exec(s))) r.otr.push({ es: `${m[1]} puntos de batalla`, ru: `Боевые очки: ${m[1]}` }[lang] ?? s);
      else if ((m = /^\+?([\d,]+) (?:Arena )?BattlePass EXP$/.exec(s))) r.otr.push({ es: `+${m[1]} de experiencia del pase de batalla`, ru: `+${m[1]} опыта боевого пропуска` }[lang] ?? s);
      else if ((m = /^Unlocks achievement (.+)$/.exec(s))) r.otr.push(({ es: "Logro: ", ru: "Достижение: " }[lang] ?? "Achievement: ") + (logro.get(m[1].toLowerCase()) ?? m[1]));
      else if ((m = /^Unlocks (.+?) weapon camouflage$/.exec(s))) r.otr.push(({ es: "Camuflaje de arma: ", ru: "Камуфляж оружия: " }[lang] ?? "Weapon camouflage: ") + m[1]);
      else if ((m = /^\+(\d+) (.+?) skill (?:levels?|points?|EXP)$/.exec(s))) r.otr.push(`${{ es: "Habilidad", ru: "Навык" }[lang] ?? "Skill"} ${m[2]} +${m[1]}`);
      else if ((m = /^"(.+)" Achievement$/.exec(s))) r.otr.push(({ es: "Logro: ", ru: "Достижение: " }[lang] ?? "Achievement: ") + (logro.get(m[1].toLowerCase()) ?? m[1]));
      else if ((m = /^(.+?) Hideout (ceiling|wall|floor) style$/.exec(s))) r.otr.push(({ es: { ceiling: "Techo", wall: "Paredes", floor: "Suelo" }[m[2]] + " del refugio: ", ru: { ceiling: "Потолок", wall: "Стены", floor: "Пол" }[m[2]] + " убежища: " }[lang] ?? `Hideout ${m[2]}: `) + m[1]);
      else if ((m = /^"(.+)" main menu background$/.exec(s))) r.otr.push(({ es: "Fondo del menú: ", ru: "Фон меню: " }[lang] ?? "Menu background: ") + m[1]);
      else if ((m = /^\+(\d+) levels? (.+)$/.exec(s))) r.otr.push(`${{ es: "Habilidad", ru: "Навык" }[lang] ?? "Skill"} ${m[2]} +${m[1]}`);
      else if ((m = /^Unlocks (.+?) (?:clothing|t-shirt clothing)$/.exec(s))) r.otr.push(({ es: "Ropa: ", ru: "Одежда: " }[lang] ?? "Clothing: ") + m[1]);
      else if (/^\[?\[?(?:Unlocks|\+\d+ (?:Oper|inven))/.test(t)) { const [x, e] = molde(t, resuelve); r.otr.push(tr(x, e) ?? s); }
      else if (!/ on |second floor|^Inside|^Bunker|^Mattress|^Radome/.test(s)) r.otr.push(s);
    }
    return [x, sin0({ ...r, ofe: r.ofe.filter((y) => y[0]) })];
  };

  const act = new Set(ev.filter((e) => e.a).flatMap((e) => e.q)), suyo = new Map(); ev.forEach((e, i) => e.q.forEach((t) => suyo.has(t) || suyo.set(t, i)));
  const esPov = (m) => /^The Guiding Hand/.test(m.t) || m.m?.includes("End of the Line") || m.ant?.some((t) => /^The Guiding Hand/.test(t));
  const grupo = (m) => (m.cap ? "his" : act.has(m.t) ? "act" : esPov(m) ? "pov" : suyo.has(m.t) || m.ev ? "pas" : m.hi ? "ret" : m.tr?.includes("Ref") ? "ar" : "otr");
  const banner = new Map(Q.filter((q) => q.img).map((q) => [(q.en || q.n).toLowerCase(), q.id])), usados = new Set(Q.map((q) => q.s)), slug = new Map();
  for (const q of Q) if (q.w) slug.set(decodeURIComponent(q.w).replace(/_/g, " ").split("#")[0], q.s);
  for (const m of ms) { let s = aSlug(m.t); while (usados.has(s)) s += "-2"; usados.add(s); slug.set(m.t, s); }
  // En algún modo tarkov.dev sí trae ese evento, con otro título de página: allí manda la suya (du: su identificador).
  const deCom = new Map(MODOS.flatMap((m) => f[`guia/${m}/comercio.json`].t.map((t, i) => [m + i, t.s]))), igual = new Map(MODOS.flatMap((m) => f[`guia/${m}/misiones.json`].map((q) => [(q.en || q.n) + "|" + deCom.get(m + q.c), q])));
  const q = ms.map((m) => {
    const [x, fin] = premio(m.r), [xs, fis] = premio(m.rs), en = m.t.replace(/\s*\((?:\d{4}|quest|story chapter|[^()]*\d{4})\)$/, ""), mia = igual.get(en + "|" + aSlug(m.tr?.[0] ?? "")), n = mia?.n ?? nombre(m.t, m.ru);
    return sin0({
      id: "w-" + slug.get(m.t), s: slug.get(m.t), n, en, g: grupo(m), du: ["pas", "ret"].includes(grupo(m)) ? "" : mia?.id, c: com.get(aSlug(m.tr?.[0] ?? ""))?.s, w: encodeURIComponent(m.t.replace(/ /g, "_")), ev: suyo.has(m.t) ? suyo.get(m.t) + 1 : 0,
      m: [...new Set((m.m ?? []).map((t) => mapa.get(t.toLowerCase())?.slug).filter(Boolean))], im: banner.get((m.img ?? "").replace(/ banner.*$/i, "").toLowerCase()), x, fin: Object.keys(fin).length ? fin : 0, xs: xs !== x ? xs : 0, fis: Object.keys(fis).length ? fis : 0,
      o: m.o.map(objetivo), ant: (m.ant ?? []).map((t) => slug.get(t)).filter(Boolean), sig: (m.sig ?? []).map((t) => slug.get(t)).filter(Boolean),
      te: m.req?.some((r) => /Seasonal mode/i.test(r)) || ev[suyo.get(m.t)]?.temp ? 1 : 0, l: +(/Must be level (\d+)/.exec(m.req?.join("\n") ?? "")?.[1] ?? 0),
    });
  });
  const e = ev.map((e) => sin0({ n: nombre(e.n), en: lang !== "en" && nombre(e.n) !== e.n ? e.n : "", f: e.f, a: e.a, te: e.temp, ar: e.ar, q: e.q.map((t) => slug.get(t)), c: e.a ? e.c.filter((t) => !/^Quest \[\[/.test(t)).map((t) => frase(t.replace(/\.$/, ""))).map(([d, , en]) => (en && lang !== "en" ? [d, 1] : [d])) : [] }));
  console.log(`Misiones de la wiki ${lang}: ${q.length}, ${e.length} eventos` + (lang === "en" ? "" : `, ${faltan.length} frases sin traducir`)); for (const x of faltan.slice(0, 40)) console.log("   ", x);
  return { q, ev: e };
}
export { titulosDe };
