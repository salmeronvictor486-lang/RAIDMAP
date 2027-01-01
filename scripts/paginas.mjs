/* Prepara la web para publicarla: una página real por ficha e idioma, para que los buscadores la encuentren
   y los enlaces se vean bien al compartirlos.

   node scripts/paginas.mjs <salida>     SITIO=https://victorsalmeron.dev/RAIDMAP/ por defecto

   Copia la web en <salida>, separa index.html en app.css y app.js, abre la app en Chrome y guarda lo que pinta
   en cada ruta. Al cargar una de esas páginas, la app arranca encima y sigue igual que siempre.
   Si algo falla sale con error y no hay despliegue: se queda publicada la versión anterior. */
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), ".."), SALE = resolve(process.argv[2] || join(RAIZ, "_site"));
const SITIO = process.env.SITIO || "https://victorsalmeron.dev/RAIDMAP/", BASE = new URL(SITIO).pathname, ORIGEN = new URL(SITIO).origin;
const IDIOMAS = ["es", "en", "ru"], LOCAL = { es: "es_ES", en: "en_US", ru: "ru_RU" };
const require = createRequire(import.meta.url);
const { chromium } = (() => { try { return require("playwright-core"); } catch { return require("playwright"); } })();
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/* ── 1. Copia y separa index.html ── */
await rm(SALE, { recursive: true, force: true }); await mkdir(SALE, { recursive: true });
for (const f of ["manifest.webmanifest", "assets", "data", "idiomas"]) await cp(join(RAIZ, f), join(SALE, f), { recursive: true });
const html = await readFile(join(RAIZ, "index.html"), "utf8");
const parte = (re) => { const m = html.match(re); if (!m) throw new Error("index.html ha cambiado de forma: " + re); return m; };
const [, css] = parte(/<style>\n([\s\S]*?)<\/style>/), [, js] = parte(/<script>\n([\s\S]*?)<\/script>\s*<\/body>/), [, cuerpo] = parte(/<body>\n([\s\S]*?)<script src="assets\/leaflet\.js">/);
const [, cabecera] = parte(/<head>\n([\s\S]*?)<style>/), fija = cabecera.replace(/<title>.*?<\/title>\n/, "").replace(/<meta name="description".*?>\n/, "");
const sello = (t) => createHash("sha256").update(t).digest("hex").slice(0, 10);
// Las fuentes del CSS cuelgan de assets/, igual que app.css de la raíz: las rutas relativas siguen valiendo.
await writeFile(join(SALE, "app.css"), css); await writeFile(join(SALE, "app.js"), js);
const sw = await readFile(join(RAIZ, "sw.js"), "utf8"); if (!sw.includes('"index.html", ')) throw new Error("sw.js ha cambiado de forma");
await writeFile(join(SALE, "sw.js"), sw.replace('"index.html", ', '"index.html", "app.js", "app.css", '));

/** Una página completa. x: { l idioma, ruta, cab, dentro, menu, sub } */
function pagina({ l, ruta = null, cab, dentro = "", menu = "", sub = "", raiz, no }) {
  const url = raiz ? SITIO : SITIO + l + "/" + (ruta ? ruta + "/" : ""), img = cab.i.startsWith("http") ? cab.i : SITIO + cab.i;
  const otras = ruta === null ? "" : [...IDIOMAS.map((x) => [x, `${x}/${ruta ? ruta + "/" : ""}`]), ["x-default", ruta ? `en/${ruta}/` : ""]].map(([x, u]) => `<link rel="alternate" hreflang="${x}" href="${esc(SITIO + u)}">\n`).join("");
  let c = cuerpo;
  const pon = (id, t, at = "") => { const a = c; c = c.replace(new RegExp(`(<(\\w+) id="ui-${id}"[^>]*)>[^<]*(</\\2>)`), (_, x, _y, z) => `${x}${at}>${t}${z}`); if (a === c && t) throw new Error("No encuentro ui-" + id); };
  if (dentro) { pon("gcuerpo", dentro, ` data-previa="1" data-pag="${esc(ruta.split("/")[0])}"`); pon("gmenu", menu); pon("gsub", sub, sub ? "" : " hidden"); }
  return `<!DOCTYPE html>
<html lang="${l}" data-base="${BASE}">
<head>
<base href="${BASE}">
<title>${esc(cab.t)}</title>
<meta name="description" content="${esc(cab.d)}">
${fija}<link rel="stylesheet" href="app.css?v=${sello(css)}">
${no ? '<meta name="robots" content="noindex">\n' : `<link rel="canonical" href="${esc(url)}">
${otras}<meta property="og:type" content="website">
<meta property="og:site_name" content="RAIDMAP">
<meta property="og:locale" content="${LOCAL[l]}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:title" content="${esc(cab.t.replace(" | RAIDMAP", ""))}">
<meta property="og:description" content="${esc(cab.d)}">
<meta property="og:image" content="${esc(img)}">
<meta name="twitter:card" content="${cab.g ? "summary_large_image" : "summary"}">
`}<script defer src="assets/leaflet.js"></script>
<script defer src="app.js?v=${sello(js)}"></script>
</head>
<body class="guia">
${c}</body>
</html>
`;
}

/* ── 2. Sirve la copia y la abre en Chrome ── */
const TIPO = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2" };
const vacia = pagina({ l: "es", cab: { t: "RAIDMAP", d: "", i: "" }, no: 1 });
const srv = createServer(async (q, r) => {
  const p = decodeURIComponent(new URL(q.url, "http://x").pathname), f = resolve(SALE, "./" + p.slice(BASE.length));
  if (!p.startsWith(BASE) || !(f + sep).startsWith(SALE + sep)) { r.writeHead(404).end(); return; }
  if (!extname(f)) { r.writeHead(200, { "content-type": "text/html" }).end(vacia); return; }
  try { const d = await readFile(f); r.writeHead(200, { "content-type": TIPO[extname(f)] || "application/octet-stream" }).end(d); } catch { r.writeHead(404).end(); }
});
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
const local = `http://127.0.0.1:${srv.address().port}`, chrome = "/opt/pw-browsers/chromium";
const nav = await chromium.launch(existsSync(chrome) ? { executablePath: chrome } : { channel: "chrome" });

/* ── 3. Guarda lo que pinta la app en cada ruta ── */
const urls = [], cuenta = {}, fallos = []; let bytes = 0;
const guarda = async (ruta, t) => { const f = join(SALE, ruta); await mkdir(dirname(f), { recursive: true }); await writeFile(f, t); bytes += Buffer.byteLength(t); };
try {
  await Promise.all(IDIOMAS.map(async (l) => {
    const c = await nav.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: "block" }), p = await c.newPage();
    // Fuera de aquí, nada: ni imágenes ni precios del momento, para que salga igual cada vez.
    await c.route("**/*", (r) => (r.request().url().startsWith(local) && r.request().resourceType() !== "image" ? r.continue() : r.abort()));
    p.on("pageerror", (e) => fallos.push(`${l}: ${e.message}`));
    await p.goto(`${local}${BASE}${l}/`); await p.waitForFunction(() => typeof G !== "undefined" && G.modo === "pvp" && G.o && document.querySelector("#ui-plan .lin, #ui-plan .vacio"), null, { timeout: 60000 });
    const rutas = await p.evaluate(async () => {
      window.TXT = await json("data/guia/textos.json");
      return [...PAGINAS, ...IDX.maps.map((m) => "mapa/" + m.slug), ...new Set(G.jefes.map((b) => "jefe/" + b.s)), ...G.q.map((q) => "mision/" + q.s), ...G.x.map((q) => "mision/" + q.s), ...G.t.map((t) => "comerciante/" + t.s), ...G.slug.keys().map((s) => "objeto/" + s)].filter(conPagina);
    });
    for (let i = 0; i < rutas.length; i += 40) {
      const l40 = await p.evaluate(async (rs) => {
        const sale = [], inerte = document.implementation.createHTMLDocument("");
        const listo = (z) => { traduce(z); pulcro(z); z.querySelectorAll("script").forEach((x) => x.remove()); return z.innerHTML; };
        for (const r of rs) {
          const [pag, ...x] = r.split("/"), arg = x.join("/"), z = inerte.createElement("main"), vivo = pag === "" || pag === "mapa";
          rutaG = r; despues = null; E.vistos = []; pintaMenu();
          const h = await P[pag](arg), t = h.lista ? `${h.h}<div id="ui-glista">${h.lista()}</div>` : h;
          if (vivo) { // estas dos rellenan bloques después de pintarse
            turnoG++; const g = $("gcuerpo"); g.innerHTML = t; if (pag) await despues?.(); else { pintaPlan(V.portada); pintaCuentas(); }
            g.querySelectorAll("#ui-estado,#ui-fotosw,#ui-planos").forEach((y) => (y.innerHTML = "")); g.querySelectorAll(".mapa em").forEach((y) => y.remove()); z.innerHTML = g.innerHTML;
          } else z.innerHTML = t;
          if (pag === "objeto") { const o = G.slug.get(arg); if (TXT[o.i]) z.querySelector("#ui-texto").textContent = TXT[o.i]; }
          const m = inerte.createElement("div"), s = inerte.createElement("div"); m.innerHTML = $("gmenu").innerHTML; s.innerHTML = $("gsub").hidden ? "" : $("gsub").innerHTML;
          sale.push({ ruta: r, dentro: listo(z), menu: listo(m), sub: listo(s), cab: cabeza(r) });
        }
        return sale;
      }, rutas.slice(i, i + 40));
      for (const x of l40) { await guarda(`${l}/${x.ruta ? x.ruta + "/" : ""}index.html`, pagina({ l, ...x })); urls.push(SITIO + l + "/" + (x.ruta ? encodeURI(x.ruta) + "/" : "")); const k = x.ruta.split("/")[0] || "inicio"; cuenta[k] = (cuenta[k] || 0) + 1; }
    }
    if (l === "es") { const cab = await p.evaluate(() => cabeza("")); await guarda("index.html", pagina({ l, ruta: "", raiz: 1, cab })); await guarda("404.html", pagina({ l, cab, no: 1 })); }
    await c.close();
  }));
} finally { await nav.close(); srv.close(); }
if (fallos.length) throw new Error(fallos.slice(0, 5).join("\n"));
if (urls.length < 3000) throw new Error(`Solo han salido ${urls.length} páginas: algo va mal`);

/* ── 4. Mapa del sitio ── */
await writeFile(join(SALE, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[SITIO, ...urls.sort()].map((u) => `<url><loc>${esc(u)}</loc></url>`).join("\n")}\n</urlset>\n`);
console.log(`${urls.length} páginas, ${(bytes / 1e6).toFixed(0)} MB`, cuenta);
