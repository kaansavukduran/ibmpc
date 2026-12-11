// Accessibility audit (plan F4.5). Needs a running preview like museum-test.mjs.
// node tools/museum-a11y.mjs [deviceId ...]  Runs axe-core on the home page and on device pages (lesson card open,
// device on) and fails on any "serious" or "critical" violation. Without arguments it checks a sample of device kinds.
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const axePath = require.resolve("axe-core/axe.min.js");
const BASE = process.env.BASE || "http://localhost:4173";
const ids = process.argv.slice(2);
const { DEVICES } = await import("../src/museum/catalog.js");
const all = process.env.ALL ? DEVICES.filter((d) => !d.page).map((d) => d.id) : ["apple2", "c64", "nes", "win3", "iphone", "altair"];
const extra = (await import("node:fs")).readdirSync(new URL("..", import.meta.url)).filter((f) => f.endsWith(".html") && !["index.html", "device.html"].includes(f));
const pages = ["/", ...(ids.length ? [] : extra.map((f) => "/" + f)), ...(ids.length ? ids : all).map((d) => `/device.html?d=${d}`)];
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
let bad = 0;
for (const theme of ["dark", "light"]) for (const lang of ["tr", "en"]) for (const url of pages) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
  await page.addInitScript(([l, th]) => { localStorage.setItem("muze-dil", l); localStorage.setItem("muze-tema", th); sessionStorage.setItem("muze-dilnot", "1"); }, [lang, theme]);
  await page.goto(BASE + url);
  if (url.includes("device")) {
    await page.waitForFunction(() => window.__dev?.os, null, { timeout: 20000 });
    await page.evaluate(() => window.__dev.setPower(true));
    await page.waitForTimeout(1500);
  } else await page.waitForTimeout(800);
  await page.addScriptTag({ path: axePath });
  const res = await page.evaluate(async () => {
    const r = await window.axe.run(document, { resultTypes: ["violations"] });
    return r.violations.filter((v) => v.impact === "serious" || v.impact === "critical")
      .map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.slice(0, 4).map((n) => n.target.join(" ") + " · " + (n.failureSummary || "").split("\n")[1]) }));
  });
  for (const v of res) { bad++; console.log(`${theme} ${lang} ${url} ${v.impact} ${v.id}: ${v.help}\n   ${v.nodes.join("\n   ")}`); }
  if (!res.length) console.log(`${theme} ${lang} ${url} ok`);
  await page.close();
}
// keyboard pass: power on, open the lessons and let the guide card type a step, all without the mouse
{
  const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
  await page.addInitScript(() => { localStorage.clear(); localStorage.setItem("muze-dil", "tr"); sessionStorage.setItem("muze-dilnot", "1"); });
  await page.goto(`${BASE}/device.html?d=apple2`);
  await page.waitForFunction(() => window.__dev?.os, null, { timeout: 20000 });
  const tabTo = async (sel) => {
    if (await page.evaluate((q) => document.activeElement?.matches(q), sel)) return true;
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press("Tab");
      if (await page.evaluate((q) => document.activeElement?.matches(q), sel)) return true;
    }
    return false;
  };
  const step = async (name, ok) => { if (!ok) { bad++; console.log(`keyboard: ${name} failed`); } else console.log(`keyboard: ${name} ok`); };
  await step("reach power button", await tabTo("#guide [data-ack], #guide [data-tool]"));
  if (await page.evaluate(() => document.activeElement?.matches("#guide [data-ack]"))) { await page.keyboard.press("Enter"); await page.waitForTimeout(500); await step("reach the power step", await tabTo("#guide [data-tool]")); }
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => window.__dev.P.on && window.__dev.P.booted, null, { timeout: 30000 }).catch(() => {});
  await step("power on with Enter", await page.evaluate(() => window.__dev.P.on));
  const card = await page.evaluate(() => !document.querySelector("#guide").hidden);
  if (!card) { await step("reach lessons button", await tabTo("#btn-lessons")); await page.keyboard.press("Enter"); }
  // Apple II finishes its introduction after BASIC starts. The card automatically
  // focuses the new action. Wait for that transition before sending any more Tab keys.
  const activate = async selector => {
    await page.waitForSelector(selector, {state:"visible", timeout:30000});
    if (!await tabTo(selector)) return false;
    await page.keyboard.press("Enter");
    return true;
  };
  await step("open the first BASIC lesson", await activate("#guide [data-next]"));
  const typed = await activate("#guide [data-type]") && await page.waitForFunction(
    () => window.__dev.S().printed.some(line=>line.includes("MERHABA")), null, {timeout:30000}
  ).then(()=>true,()=>false);
  await step("guide card 'Type it for me' with the keyboard", typed);
  await page.keyboard.down("Shift"); await page.keyboard.press("Tab"); await page.keyboard.up("Shift");
  await page.evaluate(() => document.querySelector("#scene").focus());
  const before = await page.evaluate(() => window.__dev.S().typed.length);
  await page.keyboard.type("PRINT 7\n");
  await step("typing into the focused 3D device", await page.waitForFunction((b) => window.__dev.S().typed.length > b, before, { timeout: 15000 }).then(() => true, () => false));
  await page.close();
}
await browser.close();
console.log(`\n${bad} serious or critical accessibility violations`);
process.exit(bad ? 1 : 0);
