/**
 * Misiones que tarkov.dev no trae: eventos (también los pasados), capítulos de la historia,
 * Arena y retiradas. Se leen de la Escape from Tarkov Wiki (CC BY-NC-SA) por su API.
 *
 * lee() devuelve lo extraído en inglés; scripts/misiones.json es la copia que se usa si la
 * wiki no responde. Solo se guardan datos: quién la da, objetivos, premios y cadena.
 */
const API = "https://escapefromtarkov.fandom.com/api.php?format=json&formatversion=2&";
const pide = async (q) => {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(API + new URLSearchParams(q), { signal: AbortSignal.timeout(30000), headers: { "user-agent": "Mozilla/5.0 (compatible; raidmap-build)" } });
      if (!r.ok) throw new Error("wiki " + r.status);
      const d = await r.json(); if (d.error) throw new Error("wiki " + d.error.info); return d;
    } catch (e) { if (i > 2) throw e; await new Promise((ok) => setTimeout(ok, 1500 * (i + 1))); }
  }
};
const categoria = async (c) => { const l = []; let s = {}; do { const d = await pide({ action: "query", list: "categorymembers", cmtitle: "Category:" + c, cmlimit: 500, cmtype: "page", ...s }); l.push(...d.query.categorymembers.map((x) => x.title)); s = d.continue; } while (s); return l; };
const paginas = async (titulos) => {
  const P = new Map(), lotes = []; for (let i = 0; i < titulos.length; i += 50) lotes.push(titulos.slice(i, i + 50));
  const una = async () => { for (let l; (l = lotes.shift()); ) for (const p of (await pide({ action: "query", prop: "revisions", rvprop: "content", rvslots: "main", titles: l.join("|") })).query.pages) if (p.revisions) P.set(p.title, p.revisions[0].slots.main.content); };
  await Promise.all([una(), una(), una(), una()]); return P;
};

const FUERA = ["Events", "Arena Events", "Quests", "Story chapters"];
export const aSlug = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f'’.]/g, "").replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const sinHtml = (s) => s.replace(/<ref.*?<\/ref>|<!--.*?-->/gs, "").replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, "").replace(/'''?/g, "").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
/** Enlaces de un trozo de texto: [título, texto]. */
const enlaces = (s) => [...s.matchAll(/\[\[([^|\]]+)(?:\|([^\]]*))?\]\]/g)].filter((m) => !/^(file|image|category|[a-z]{2}):/i.test(m[1])).map((m) => [m[1].trim(), (m[2] ?? m[1]).trim()]);
const ficha = (w, k) => new RegExp(`\\|\\s*${k}\\s*=([^\\n]*)`).exec(w)?.[1].trim() ?? "";
const trozo = (w, t) => new RegExp(`(?:^|\\n)==\\s*${t}\\s*==[ \\t]*\\n(.*?)(?=\\n==[^=]|\\n\\{\\{Navbox|\\n\\[\\[Category|$)`, "s").exec(w)?.[1] ?? "";
/** Líneas de una lista: [nivel, texto]. Las citas de diálogo no se guardan. */
const lista = (t) => t.replace(/\{\{quote.*?\}\}/gs, "").split("\n").map((l) => /^(\*+)\s*(.+)/.exec(l)).filter(Boolean).map((m) => [m[1].length, sinHtml(m[2])]).filter((x) => x[1]);
const MES = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const fecha = (s) => { const m = /(\d{1,2})(?:-\d{1,2})? ([a-z]+) (\d{4})/i.exec(s); return m && MES.includes(m[2].toLowerCase()) ? `${m[3]}-${String(MES.indexOf(m[2].toLowerCase()) + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}` : ""; };

function mision(t, w, historia) {
  const o = lista(trozo(w, "Objectives")).map(([n, d]) => (n > 1 ? [d, 1] : [d]));
  const pre = trozo(w, "Rewards"), corte = /\n====?\s*PvP S\s*====?/.exec("\n" + pre);
  const q = {
    t, tr: enlaces(ficha(w, "given by")).map((x) => x[1]), m: enlaces(ficha(w, "location")).map((x) => x[0]), img: ficha(w, "image"), ico: ficha(w, "icon"),
    ant: enlaces(ficha(w, "previous")).map((x) => x[0]), sig: enlaces(ficha(w, "leads to")).map((x) => x[0]), rel: enlaces(ficha(w, "related")).map((x) => x[0]),
    o, r: lista(corte ? pre.slice(0, corte.index) : pre).map((x) => x[1]), rs: corte ? lista(pre.slice(corte.index)).map((x) => x[1]) : [],
    req: lista(trozo(w, "Requirements")).map((x) => x[1]), ru: /\[\[ru:([^\]]+)\]\]/i.exec(w)?.[1].trim() ?? "", es: /\[\[es:([^\]]+)\]\]/i.exec(w)?.[1].trim() ?? "",
    ev: /\{\{Event content/i.test(w) ? 1 : 0, hi: /\{\{(Historical|Removed)[ _]content/i.test(w) ? 1 : 0, cap: historia ? 1 : 0,
  };
  for (const k in q) if (!q[k] || (Array.isArray(q[k]) && !q[k].length)) delete q[k];
  return q;
}
function eventos(w) {
  const corte = w.search(/describes past events/i), l = [];
  for (const m of w.matchAll(/(?:^|\n)==([^=\n].*?)==[ \t]*\n(.*?)(?=\n==[^=]|$)/gs)) {
    const n = sinHtml(m[1]).replace(/\s*\([^()]*\d{4}\)\s*$/, ""), b = m[2].split(/\{\| style="border/)[0];
    l.push({ n, f: fecha(m[1]), a: corte > 0 && m.index < corte ? 1 : 0, temp: /Only available in.{0,80}Seasonal PvP/s.test(b) ? 1 : 0, img: /<gallery[^>]*>\s*(?:File:)?([^|\n<]+)/i.exec(b)?.[1].trim() ?? "", q: enlaces(b).map((x) => x[0]), c: lista(b).map((x) => x[1]) });
  }
  return l;
}

/** ya: títulos de la wiki que tarkov.dev ya trae. */
export async function lee(ya = new Set()) {
  const [q, c] = await Promise.all([categoria("Quests"), categoria("Story chapters")]);
  const P = await paginas([...new Set([...q, ...c, "Events", "Arena Events"])]), ms = [];
  for (const [t, w] of P) if (![...FUERA].includes(t) && !ya.has(t)) { const m = mision(t, w, c.includes(t) && !q.includes(t)); if (m.o) ms.push(m); }
  const ev = [...eventos(P.get("Events") ?? ""), ...eventos(P.get("Arena Events") ?? "").map((e) => ({ ...e, ar: 1 }))].map((e) => ({ ...e, q: e.q.filter((t) => ms.some((m) => m.t === t)) })).filter((e) => e.a || e.q.length);
  if (ms.length < 300 || ev.length < 20) throw new Error(`la wiki ha devuelto ${ms.length} misiones y ${ev.length} eventos`);
  ms.sort((a, b) => (a.t < b.t ? -1 : 1));
  return { ms, ev };
}
export const enTexto = (d) => JSON.stringify(d).replace(/\{"[tn]":/g, "\n$&") + "\n";
/** Títulos de la wiki que ya están en data/. */
export const titulosDe = (l) => l.map((q) => decodeURIComponent(q.w ?? "").replace(/_/g, " ").split("#")[0]).filter(Boolean);
if (process.argv[1]?.endsWith("misiones.mjs")) {
  const { readFile, writeFile } = await import("node:fs/promises"), ya = new Set();
  for (const m of ["pvp", "pve", "season"]) for (const t of titulosDe(JSON.parse(await readFile(new URL(`../data/en/guia/${m}/misiones.json`, import.meta.url), "utf8")))) ya.add(t);
  const d = await lee(ya); await writeFile(new URL("misiones.json", import.meta.url), enTexto(d)); console.log(d.ms.length, "misiones,", d.ev.length, "eventos");
}
