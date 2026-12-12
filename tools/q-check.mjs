// exploded-3d-q check for the museum's parts pages (PLAN-BIRLESIK section 0.2), on a built site:
//   npx vite build && npx vite preview --port 4173 &   then   node tools/q-check.mjs [id ...] (or --all)
//   BASE=http://... points elsewhere; OUT=dir sets where the screenshots go (default shots/q-<id>).
// The same three checks as the skill's scripts/check.mjs: the physics audit is the skill's scripts/audit.js
// unchanged (bundled with three-mesh-bvh and injected into the page), the content rules are copied from check.mjs,
// and the seven screenshots are taken the same way. Exit code 1 on any audit, content or console error.
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const here = dirname(fileURLToPath(import.meta.url));
const { Q_LOADERS } = await import("../src/museum/q/index.js");

const BASE = process.env.BASE || "http://localhost:4173";
const args = process.argv.slice(2);
const ids = args.includes("--all") || !args.length ? Object.keys(Q_LOADERS) : args.filter((a) => !a.startsWith("--"));
const lang = process.env.QLANG || "tr";
const unknown = ids.filter((id) => !Object.hasOwn(Q_LOADERS, id));
if (!ids.length || unknown.length) {
  console.error(unknown.length ? `No Q model to audit: ${unknown.join(", ")}` : "No Q models to audit");
  process.exit(1);
}

// the skill's audit.js, bundled (three + three-mesh-bvh) into one script that sets window.__runAudit
const bundle = await build({ entryPoints: [resolve(here, "../.claude/skills/exploded-3d-q/scripts/audit.js")], bundle: true, write: false, format: "iife", platform: "browser", logLevel: "silent" });
const auditJs = bundle.outputFiles[0].text;

import { contentCheck } from "./q-rules.mjs";

const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
let bad = 0;
const summary = [];
for (const id of ids) {
  const out = resolve(process.env.OUT ? join(process.env.OUT, id) : join(here, "..", "shots", `q-${id}`));
  mkdirSync(out, { recursive: true });
  const pg = await browser.newPage({ viewport: { width: 1200, height: 760 } });
  const errs = [];
  pg.on("pageerror", (e) => errs.push(e.message));
  pg.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  pg.on("response", (r) => { if (r.status() >= 400) errs.push(`HTTP ${r.status()}: ${r.url()}`); });
  const train = id==="first-gears" && process.env.GEAR_TEETH;
  await pg.goto(`${BASE}/parca.html?d=${id}&lang=${lang}` + (train ? "&teeth="+encodeURIComponent(train) : ""));
  try { await pg.waitForFunction(() => window.__exploded, null, { timeout: 20000 }); }
  catch { errs.push("page did not start (window.__exploded missing)"); }
  if (train && !errs.length && await pg.evaluate(()=>window.__exploded.PARTS.length)!==train.split(",").length+2) errs.push("custom gear train not loaded");
  if (!errs.length && !(await pg.evaluate(() => window.__exploded.PARTS.length))) {
    errs.push("model has no parts");
  }
  let audit = null, content = { errors: ["page did not start"], warnings: [] };
  if (!errs.length) {
    await pg.waitForTimeout(1500);
    await pg.addScriptTag({ content: auditJs });
    audit = await pg.evaluate(() => { try { return window.__runAudit(); } catch (e) { return { crash: String(e.stack || e) }; } });
    writeFileSync(join(out, "audit.json"), JSON.stringify(audit, null, 1));
    content = await pg.evaluate(`(${contentCheck})(window.__exploded.PARTS)`);
    writeFileSync(join(out, "content.json"), JSON.stringify(content, null, 1));
    // the seven screenshots, as in the skill's check.mjs
    await pg.screenshot({ path: `${out}/1-assembled.png` });
    await pg.keyboard.press("e"); await pg.waitForTimeout(2500);
    await pg.screenshot({ path: `${out}/2-exploded.png` });
    await pg.keyboard.press("c"); await pg.waitForTimeout(800);
    await pg.screenshot({ path: `${out}/3-colour-code.png` });
    await pg.keyboard.press("c");
    await pg.selectOption("#choosePart",{index:0});
    await pg.waitForTimeout(2200);
    await pg.screenshot({ path: `${out}/4-selected-card.png`, fullPage: true });
    await pg.click("#tabBom"); await pg.waitForTimeout(400);
    await pg.screenshot({ path: `${out}/5-bom.png`, fullPage: true });
    await pg.click("#tabBuild"); await pg.waitForTimeout(200);
    await pg.evaluate(() => window.__exploded.setStep(Math.floor(window.__exploded.ORDER.length / 2)));
    await pg.evaluate(() => scrollTo(0, 0)); await pg.waitForTimeout(2600);
    await pg.screenshot({ path: `${out}/6-assembly-step.png`, fullPage: true });
    const clipped = await pg.evaluate(() => [...document.querySelectorAll("#learn,#main,#lesson,#topics,.turn")]
      .filter(el=>el.scrollHeight>el.clientHeight+1||el.scrollWidth>el.clientWidth+1).map(el=>el.id||el.className));
    if (clipped.length) errs.push("assembly overflow: "+clipped.join(", "));
    await pg.setViewportSize({ width: 390, height: 800 }); await pg.waitForTimeout(1200);
    await pg.click("#tabPart"); await pg.waitForTimeout(400);
    await pg.screenshot({ path: `${out}/7-phone.png`, fullPage: true });
    const overflow = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (overflow > 1) errs.push(`phone: page is ${overflow}px wider than the screen`);
  }
  const ok = !errs.length && !content.errors.length && audit && !audit.crash && audit.ok;
  if (!ok) bad++;
  const st = audit?.stats;
  summary.push({ id, ok, auditErrors: audit?.errors?.length ?? null, contentErrors: content.errors.length, consoleErrors: errs.length,
    massKg: st?.massKg, massAssumed: st?.massAssumed, margin: st?.rest?.margin, motions: st?.motions?.map((m) => `${m.motion}: ${m.minMargin}`) });
  if (!ok) console.log(JSON.stringify({ id, pageErrors: errs, content, audit: audit && { crash: audit.crash, errors: audit.errors, warnings: audit.warnings } }, null, 1));
  await pg.close();
}
console.table(summary);
await browser.close();
process.exit(bad ? 1 : 0);
