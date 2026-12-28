/* Paso 1 del 3D: saca de la web los polígonos de cada plano, en metros del juego, y la textura del suelo.
   Necesita Playwright y path-data-polyfill (npm); el paso 2, numpy, scipy, shapely y opencv-python-headless.
   Uso (con la web servida en el puerto 8123):  node scripts/tres-extrae.cjs <carpeta de trabajo>
   Después:                                      python3 scripts/tres-monta.py <carpeta de trabajo> */
const { chromium } = require("playwright"), fs = require("fs"), path = require("path");
const DIR = process.argv[2], W = 2300, PARTES = 4;
(async () => {
  fs.mkdirSync(DIR, { recursive: true });
  const nav = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: "localhost" } } : {});
  const saca = async (n) => {
    const p = await nav.newPage({ viewport: { width: W, height: W } });
    p.on("pageerror", (e) => console.log("ERR", e.message));
    await p.goto("http://localhost:8123/#factory/pvp/pmc"); await p.waitForTimeout(2500);
    await p.addScriptTag({ path: require.resolve("path-data-polyfill", { paths: [process.cwd(), path.join(DIR, ".."), DIR] }) });
    const slugs = await p.evaluate(() => IDX.maps.map((m) => m.slug).filter((s) => s !== "end-of-the-line"));
    await p.addStyleTag({ content: `html,body,#ui-zona,#ui-lienzo,.leaflet-container{background:none!important}body>*:not(#ui-zona),#ui-zona>*:not(#ui-lienzo){visibility:hidden!important}#ui-lienzo{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;z-index:99999;visibility:visible!important}.leaflet-marker-pane,.leaflet-tooltip-pane{display:none!important}
      .plano .building,.plano .wall,.plano .floor,.plano .stairs,.plano .fence,.plano .locked,.plano .chopper,.plano .map_border,.plano .powerline,.plano .water{display:none!important}` });
    for (const s of slugs.filter((_, i) => i % PARTES === n)) {
      const r = await p.evaluate(async (s) => {
        E.estilo = "schema"; await abre(s); await new Promise((r) => setTimeout(r, 1500)); map.invalidateSize({ animate: false });
        map.setMaxBounds(null); map.off("moveend", map._panInsideMaxBounds); map.setMinZoom(-5); map.fitBounds(limites(GEO.bounds), { animate: false, padding: [0, 0] });
        await new Promise((r) => setTimeout(r, 2500));
        const f = (x, z) => map.latLngToContainerPoint([z, x]), mundo = (x, y) => { const l = map.containerPointToLatLng([x, y]); return [l.lng, l.lat]; };
        const [a, b] = GEO.bounds, e = [[a[0], a[1]], [a[0], b[1]], [b[0], a[1]], [b[0], b[1]]].map(([x, z]) => f(x, z)), o = map.latLngToContainerPoint([0, 0]);
        const X0 = Math.max(0, Math.floor(Math.min(...e.map((q) => q.x)))), Y0 = Math.max(0, Math.floor(Math.min(...e.map((q) => q.y)))), X1 = Math.min(innerWidth, Math.max(...e.map((q) => q.x))), Y1 = Math.min(innerHeight, Math.max(...e.map((q) => q.y)));
        // matriz afín pantalla → mundo, con mucha precisión
        const O = mundo(0, 0), Ux = mundo(1000, 0), Uy = mundo(0, 1000), m = [(Ux[0] - O[0]) / 1000, (Uy[0] - O[0]) / 1000, (Ux[1] - O[1]) / 1000, (Uy[1] - O[1]) / 1000];
        const formas = [], caja = $("lienzo").getBoundingClientRect();
        if (svgRaiz) {
          for (const u of [...svgRaiz.querySelectorAll("use")]) {
            const ref = svgRaiz.querySelector(u.getAttribute("href") || u.getAttribute("xlink:href")); if (!ref) continue;
            const g = document.createElementNS("http://www.w3.org/2000/svg", "g"); g.setAttribute("transform", `${u.getAttribute("transform") || ""} translate(${u.getAttribute("x") || 0} ${u.getAttribute("y") || 0})`); g.setAttribute("class", u.getAttribute("class") || ""); g.append(ref.cloneNode(true)); u.replaceWith(g);
          }
          for (const top of grupos(svgRaiz)) for (const el of top.querySelectorAll("path,circle,rect,polygon,polyline,line,ellipse")) {
            if (el.closest("defs,clipPath,mask,symbol")) continue;
            const con = el.closest("[class]"), cls = (con?.getAttribute("class") || "").split(/\s+/), clases = new Set(cls); for (let q = el; q && q !== top.parentNode; q = q.parentElement) for (const c of (q.getAttribute("class") || "").split(/\s+/)) if (c) clases.add(c);
            const M = el.getScreenCTM(); if (!M) continue;
            const largo = el.getTotalLength(); if (!largo) continue;
            // cada subtrazo por separado
            const d = el.nodeName === "path" ? el.getAttribute("d") : null, subs = [];
            if (d) { const pd = el.getPathData({ normalize: true }); let act = null, ini = null; for (const { type, values: v } of pd) { if (type === "M") { act = [[v[0], v[1]]]; ini = act[0]; subs.push({ p: act }); } else if (type === "L") { if (!act) { act = [ini]; subs.push({ p: act }); } act.push([v[0], v[1]]); } else if (type === "C") { if (!act) { act = [ini]; subs.push({ p: act }); } const q = act.at(-1), n2 = Math.max(2, Math.min(10, Math.ceil(Math.hypot(v[4] - q[0], v[5] - q[1]) / 1.5))); for (let i = 1; i <= n2; i++) { const t = i / n2, k = 1 - t; act.push([k * k * k * q[0] + 3 * k * k * t * v[0] + 3 * k * t * t * v[2] + t * t * t * v[4], k * k * k * q[1] + 3 * k * k * t * v[1] + 3 * k * t * t * v[3] + t * t * t * v[5]]); } } else if (type === "Z") { subs.at(-1).z = 1; act = null; } } }
            else { const pts = []; const n2 = el.nodeName === "line" ? 1 : 20; for (let i = 0; i <= n2; i++) { const q = el.getPointAtLength((largo * i) / n2); pts.push([q.x, q.y]); } subs.push({ p: pts, z: el.nodeName !== "line" && el.nodeName !== "polyline" ? 1 : 0 }); }
            formas.push({ g: top.id, con: top.dataset.keepWithGroup, c: [...clases].filter((c) => c !== "fuera" && c !== "apagado"), s: getComputedStyle(el).strokeWidth, fr: getComputedStyle(el).fillRule, p: subs.map((x) => [x.z || 0, x.p.map(([x1, y1]) => { const X = M.a * x1 + M.c * y1 + M.e - caja.left, Y = M.b * x1 + M.d * y1 + M.f - caja.top; return [+(O[0] + m[0] * X + m[1] * Y).toFixed(2), +(O[1] + m[2] * X + m[3] * Y).toFixed(2)]; })]) });
          }
        }
        return { slug: s, caja: [X0, Y0, Math.floor(X1 - X0), Math.floor(Y1 - Y0)], O: [O[0] + m[0] * X0 + m[1] * Y0, O[1] + m[2] * X0 + m[3] * Y0], m, geo: GEO, formas };
      }, s);
      const clip = { x: r.caja[0], y: r.caja[1], width: r.caja[2], height: r.caja[3] };
      const foto = (n2) => p.screenshot({ path: path.join(DIR, `${s}${n2}.png`), clip, omitBackground: true });
      await foto("");
      if (!r.geo.svgPath) for (let i = 0; i < r.geo.floors.length; i++) { await p.evaluate((i2) => cambiaPlanta(i2), i); await p.addStyleTag({ content: ".leaflet-tile-pane .apagado{opacity:0!important}" }); await p.waitForTimeout(2200); await foto("-" + i); }
      fs.writeFileSync(path.join(DIR, s + ".json"), JSON.stringify(r)); console.log(s, r.caja.slice(2), r.formas.length);
    }
    await p.close();
  };
  await Promise.all([...Array(PARTES).keys()].map(saca)); await nav.close();
})();
