/* Imágenes que salen al compartir un enlace (1200×630): assets/og/<mapa>.jpg y raidmap.jpg.
   Se hacen a mano cuando cambian las portadas: node scripts/og.cjs (necesita Playwright). */
const { chromium } = require("playwright"), fs = require("fs"), path = require("path");
const raiz = path.join(__dirname, ".."), b64 = (f) => fs.readFileSync(path.join(raiz, f)).toString("base64");
(async () => {
  const mapas = JSON.parse(fs.readFileSync(path.join(raiz, "data/es/index.json"))).maps.map((m) => m.slug), dir = path.join(raiz, "assets/og"); fs.mkdirSync(dir, { recursive: true });
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  for (const [sale, foto] of [["raidmap", "customs"], ...mapas.map((m) => [m, m])]) {
    await p.setContent(`<style>@font-face{font-family:C;src:url(data:font/woff2;base64,${b64("assets/sofia-latin.woff2")});font-weight:1 1000}
      body{margin:0;width:1200px;height:630px;overflow:hidden;background:#0f1316;position:relative}img{position:absolute;left:50%;top:46%;width:112%;transform:translate(-50%,-50%)}
      i{position:absolute;inset:0;background:linear-gradient(#0f131600 60%,#0f1316e6 92%)}b{position:absolute;left:52px;bottom:38px;font:800 84px/1 C;color:#eef1f1;display:flex;align-items:center;gap:24px}b::before{content:"";width:28px;height:58px;border-radius:7px;background:#f5b041}</style>
      <img src="data:image/webp;base64,${b64(`assets/mapas/g/${foto}.webp`)}"><i></i><b>RAIDMAP</b>`);
    await p.evaluate(() => Promise.all([document.fonts.load("800 84px C"), ...[...document.images].map((i) => i.decode())]));
    await p.screenshot({ path: path.join(dir, sale + ".jpg"), type: "jpeg", quality: 80 });
  }
  await b.close();
})();
