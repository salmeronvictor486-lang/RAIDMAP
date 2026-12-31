/* Saca de la propia web un plano de cada mapa y cómo pasar de coordenadas del juego a píxeles.
   Uso: python3 -m http.server 8123   y, en otra terminal:   node scripts/planos.cjs [mapa …]
   Solo hace falta repetirlo cuando tarkov.dev cambia sus planos. Necesita Playwright y Pillow. */
const { chromium } = require("playwright"), { execFileSync } = require("child_process"), fs = require("fs"), path = require("path");
const DIR = path.join(__dirname, "..", "assets", "planos"), W = 1700, quien = process.argv.slice(2), PARTES = quien.length === 1 ? 1 : 3;
(async () => {
  fs.mkdirSync(DIR, { recursive: true });
  const nav = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: "localhost" } } : {});
  const saca = async (n) => {
    const p = await nav.newPage({ viewport: { width: W, height: W } }), out = {};
    await p.goto("http://localhost:8123/#factory/pvp/pmc"); await p.waitForTimeout(2500);
    const slugs = quien.length ? quien : await p.evaluate(() => IDX.maps.map((m) => m.slug));
    await p.addStyleTag({ content: "body>*:not(#ui-mapa):not(#ui-lienzo){visibility:hidden!important}#ui-lienzo{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;z-index:99999;visibility:visible!important}.leaflet-overlay-pane canvas,.leaflet-marker-pane,.leaflet-tooltip-pane{display:none!important}" });
    for (const s of slugs.filter((_, i) => i % PARTES === n)) {
      const r = await p.evaluate(async (s) => {
        await abre(s); await new Promise((r) => setTimeout(r, 1200)); map.invalidateSize({ animate: false });
        map.setMaxBounds(null); map.off("moveend", map._panInsideMaxBounds); map.setMinZoom(-5); map.fitBounds(limites(GEO.bounds), { animate: false, padding: [0, 0] });
        await new Promise((r) => setTimeout(r, 2500));
        const f = (x, z) => map.latLngToContainerPoint([z, x]), [a, b] = GEO.bounds, e = [[a[0], a[1]], [a[0], b[1]], [b[0], a[1]], [b[0], b[1]]].map(([x, z]) => f(x, z));
        const o = f(0, 0), i = f(1000, 0), j = f(0, 1000), x0 = Math.max(0, Math.min(...e.map((q) => q.x))), y0 = Math.max(0, Math.min(...e.map((q) => q.y))), x1 = Math.min(innerWidth, Math.max(...e.map((q) => q.x))), y1 = Math.min(innerHeight, Math.max(...e.map((q) => q.y)));
        const X = Math.floor(x0), Y = Math.floor(y0);
        return { x: X, y: Y, w: Math.floor(x1 - X), h: Math.floor(y1 - Y), m: [i.x - o.x, j.x - o.x, i.y - o.y, j.y - o.y].map((v) => +(v / 1000).toFixed(6)).concat([+(o.x - X).toFixed(2), +(o.y - Y).toFixed(2)]) };
      }, s);
      const png = path.join(DIR, s + ".png"); await p.screenshot({ path: png, clip: { x: r.x, y: r.y, width: r.w, height: r.h } });
      execFileSync("python3", ["-c", "import sys;from PIL import Image;Image.open(sys.argv[1]).convert('RGB').save(sys.argv[1][:-3]+'webp',quality=72,method=6)", png]); fs.unlinkSync(png);
      out[s] = [r.w, r.h, ...r.m];
    }
    await p.close(); return out;
  };
  const r = Object.assign(quien.length ? JSON.parse(fs.readFileSync(path.join(DIR, "planos.json"))) : {}, ...(await Promise.all([...Array(PARTES).keys()].map(saca)))); await nav.close();
  fs.writeFileSync(path.join(DIR, "planos.json"), JSON.stringify(Object.fromEntries(Object.entries(r).sort())) + "\n");
  console.log(Object.keys(r).length, "planos");
})();
