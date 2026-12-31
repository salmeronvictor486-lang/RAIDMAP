/* Portadas: renders de la maqueta 3D, en pequeño (assets/mapas/{mapa}.webp, 720×450) y a sangre
   para la página de inicio (assets/mapas/g/{mapa}.webp, 1920×1200).
   Con la web servida en el puerto 8123: node scripts/tres-portadas.cjs [mapa …] */
const { chromium } = require("playwright"), path = require("path"), { execFileSync } = require("child_process"), fs = require("fs"), os = require("os");
const CAMARA = { customs: [0.62], factory: [0.72], "ground-zero": [0.62], interchange: [0.8], lighthouse: [0.62], reserve: [0.5], shoreline: [0.62], "streets-of-tarkov": [0.45], woods: [0.42], "the-lab": [0.7], "the-labyrinth": [0.62], icebreaker: [0.8, 8], terminal: [0.62], "end-of-the-line": [0.84] };
(async () => {
  const quien = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(CAMARA), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "portada"));
  const nav = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"], ...(process.env.HTTPS_PROXY && { proxy: { server: process.env.HTTPS_PROXY, bypass: "localhost" } }) });
  const cola = [...quien];
  await Promise.all([0, 1, 2].map(async () => {
    for (let s; (s = cola.shift()); ) {
      const p = await nav.newPage({ viewport: { width: 1920, height: 1200 } });
      await p.addInitScript(() => localStorage.setItem("raidmap", '{"idioma":"es","tres":true,"pista3":1}'));
      await p.goto(`http://localhost:8123/#${s}/pvp/pmc`);
      await p.addStyleTag({ content: "#ui-cabeza,#ui-arriba,#ui-der,#ui-panel,#ui-barramenu,#ui-tres canvas+canvas,#ui-aviso{display:none!important}#ui-zona{position:fixed!important;inset:0!important}" });
      const listo = () => p.waitForFunction(() => T3 && !T3.viaje && !T3.raf, null, { timeout: 90000, polling: 200 }); await listo(); await p.waitForTimeout(800);
      await p.evaluate(([f, planta]) => { T3.ponHaces = () => {}; T3.haces.clear(); if (planta !== undefined) cambiaPlanta(planta); T3.mide(); T3.acerca(f * 0.86); }, CAMARA[s]); await p.waitForTimeout(400); await listo(); await p.waitForTimeout(300);
      await p.screenshot({ path: path.join(tmp, s + ".png") }); await p.close(); console.log(s);
    }
  }));
  await nav.close();
  execFileSync("python3", ["-c", `import cv2,sys,os
os.makedirs("assets/mapas/g", exist_ok=True)
for s in sys.argv[2:]:
    i = cv2.imread(os.path.join(sys.argv[1], s + ".png"))
    cv2.imwrite(f"assets/mapas/g/{s}.webp", i, [cv2.IMWRITE_WEBP_QUALITY, 74])
    cv2.imwrite(f"assets/mapas/{s}.webp", cv2.resize(i, (720, 450), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 82])`, tmp, ...quien], { cwd: path.join(__dirname, "..") });
})();
