// Usage: node tools/shot.mjs <url> <out-prefix> [steps json]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const [url, out = "shots/s", stepsJson = "[]"] = process.argv.slice(2);
const steps = JSON.parse(stepsJson);
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const vp = process.env.PHONE ? { width: 390, height: 844 } : { width: 1440, height: 900 };
const page = await browser.newPage({ viewport: vp, deviceScaleFactor: 1 });
const logs = [];
page.on("console", (m) => { if (["error", "warning"].includes(m.type())) logs.push(m.type() + ": " + m.text()); });
page.on("pageerror", (e) => logs.push("pageerror: " + e.message));
await page.goto(url, { waitUntil: "load" });
await page.waitForTimeout(2500);
let n = 0;
for (const s of steps) {
  if (s.click) await page.click(s.click);
  if (s.eval) await page.evaluate(s.eval);
  if (s.log) console.log(JSON.stringify(await page.evaluate(s.log)));
  if (s.type) await page.keyboard.type(s.type, { delay: 60 });
  if (s.press) await page.keyboard.press(s.press);
  if (s.down) await page.keyboard.down(s.down);
  if (s.up) await page.keyboard.up(s.up);
  if (s.wait) await page.waitForTimeout(s.wait);
  if (s.shot) { await page.screenshot({ path: `${out}-${s.shot}.png` }); n++; }
  if (s.camera) console.log(JSON.stringify(await page.evaluate(() => window.__cam())));
  if (s.screen) console.log((await page.evaluate(() => window.__pc.machine.screenLines().join("\n"))).trimEnd());
}
await page.screenshot({ path: `${out}-final.png` });
console.log(logs.slice(0, 20).join("\n") || "no console errors");
await browser.close();
