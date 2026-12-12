// Uygulama ikonu ve açılış ekranı kaynaklarını (assets/*.png) markanın SVG'sinden üretir.
// Sonra `capacitor-assets generate` tüm Android/iOS boyutlarını oluşturur. Çalıştırma: npm run ikon
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";

// Yalnızca ikonları yeniden üretmek için gerekir: npm i -D playwright && npx playwright install chromium
const { chromium } = createRequire(import.meta.url)("playwright");

const BG = "#16211b";
const mark = (s) => `<svg width="${s}" height="${s}" viewBox="0 0 28 28"><circle cx="14" cy="14" r="12.5" fill="none" stroke="#e4ece2" stroke-width="2"/><path d="M14 4l3.2 10L14 24l-3.2-10z" fill="#ff6c50"/><path d="M14 14l3.2 0L14 24z" fill="#b3321f"/></svg>`;
const page = (w, h, inner, bg = BG) => `<html><body style="margin:0;width:${w}px;height:${h}px;display:grid;place-items:center;background:${bg}">${inner}</body></html>`;
const files = [
  ["icon-only.png", 1024, 1024, page(1024, 1024, mark(700))],
  ["icon-foreground.png", 1024, 1024, page(1024, 1024, mark(560), "transparent")],
  ["icon-background.png", 1024, 1024, page(1024, 1024, "")],
  ["splash.png", 2732, 2732, page(2732, 2732, `<div style="display:grid;justify-items:center;gap:60px">${mark(520)}<div style="font:800 150px system-ui;color:#e4ece2;letter-spacing:-3px">Pusula</div></div>`)],
  ["splash-dark.png", 2732, 2732, page(2732, 2732, `<div style="display:grid;justify-items:center;gap:60px">${mark(520)}<div style="font:800 150px system-ui;color:#e4ece2;letter-spacing:-3px">Pusula</div></div>`)],
];
mkdirSync("assets", { recursive: true });
const b = await chromium.launch();
for (const [name, w, h, html] of files) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await p.setContent(html);
  await p.screenshot({ path: `assets/${name}`, omitBackground: name.includes("foreground") });
  await p.close();
  console.log("assets/" + name);
}
await b.close();
