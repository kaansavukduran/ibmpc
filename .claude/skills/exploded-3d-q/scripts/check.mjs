// Browser check for an exploded-3d-q page: physics audit + content check (make/source fields) + seven screenshots.
// Usage (run from a work folder):
//   npm i three three-mesh-bvh playwright-core
//   node <skill>/scripts/check.mjs <page.html> [outDir] [--no-audit] [--no-shots]
// Needs Chrome/Chromium (CHROME env var or /usr/bin/google-chrome).
// The shell may not reach the CDN, so a temp copy of the page loads three.js from ./node_modules.
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync } from "node:fs";
import { resolve, extname, join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith("--")));
const [pageArg, outArg] = args.filter((a) => !a.startsWith("--"));
const page = resolve(pageArg || "index.html");
const out = resolve(outArg || "shots");
mkdirSync(out, { recursive: true });
const rootDir = process.cwd();
for (const m of ["three", "three-mesh-bvh", "playwright-core"]) if (!existsSync(join(rootDir, "node_modules", m))) {
  console.error(`Missing ${m}. Run: npm i three three-mesh-bvh playwright-core`); process.exit(2);
}
const { chromium } = createRequire(join(rootDir, "x.js"))("playwright-core");
const html = readFileSync(page, "utf8")
  .replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@[^/]+\//g, "/node_modules/three/")
  .replace(/"imports"\s*:\s*\{/, `"imports": { "three-mesh-bvh": "/node_modules/three-mesh-bvh/src/index.js",`);
writeFileSync(join(rootDir, "__check.html"), html);
copyFileSync(join(dirname(fileURLToPath(import.meta.url)), "audit.js"), join(rootDir, "__audit.js"));

const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".png": "image/png" };
const srv = createServer((q, r) => {
  const f = join(rootDir, decodeURIComponent(q.url.split("?")[0]));
  if (!f.startsWith(rootDir) || !existsSync(f)) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { "content-type": types[extname(f)] || "application/octet-stream" }); r.end(readFileSync(f));
}).listen(0);
const url = `http://localhost:${srv.address().port}/__check.html`;

const browser = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] });
const pg = await browser.newPage({ viewport: { width: 1200, height: 760 } });
const errs = [];
pg.on("pageerror", (e) => errs.push(e.message));
pg.on("console", (m) => m.type() === "error" && !/favicon|404/.test(m.text()) && errs.push(m.text()));
await pg.goto(url);
try { await pg.waitForFunction(() => window.__exploded, null, { timeout: 20000 }); }
catch { console.log(JSON.stringify({ pageErrors: errs.length ? errs : ["page did not start (window.__exploded missing)"] }, null, 1)); await browser.close(); srv.close(); process.exit(1); }
await pg.waitForTimeout(1500);

let audit = null;
if (!flags.has("--no-audit")) {
  await pg.addScriptTag({ type: "module", content: `import { runAudit } from "/__audit.js"; try { window.__auditResult = runAudit(); } catch (e) { window.__auditResult = { crash: String(e.stack || e) }; }` });
  await pg.waitForFunction(() => window.__auditResult, null, { timeout: 180000 });
  audit = await pg.evaluate(() => window.__auditResult);
  writeFileSync(join(out, "audit.json"), JSON.stringify(audit, null, 1));
}
// Content check: every part must teach how to make it or where to get it.
const content = await pg.evaluate(() => {
  const errs = [], warns = [], { PARTS } = window.__exploded;
  const ids = new Set(PARTS.map((d) => d.id));
  for (const d of PARTS) {
    const m = d.make, at = `${d.id}:`;
    if (!m) { errs.push(`${at} make yok`); continue; }
    if (!["diy", "mod", "buy"].includes(m.mode)) errs.push(`${at} make.mode diy/mod/buy değil`);
    if (!d.plain) errs.push(`${at} plain yok`);
    if (!m.joins) errs.push(`${at} make.joins yok (nasıl bağlanır)`);
    if (m.mode === "diy" || m.mode === "mod") {
      if (!(m.materials?.length)) errs.push(`${at} make.materials yok`);
      if (!(m.tools?.length)) errs.push(`${at} make.tools yok`);
      if (!(m.steps?.length >= 3)) errs.push(`${at} make.steps en az 3 adım olmalı`);
      if (!m.check) warns.push(`${at} make.check yok (doğru oldu mu testi)`);
    }
    if (m.mode === "buy" || m.mode === "mod") {
      if (!m.source?.names?.length) errs.push(`${at} make.source.names yok (piyasadaki adı)`);
      if (!m.source?.where?.length) errs.push(`${at} make.source.where yok (nerelerde bulunur)`);
      if (!m.source?.search?.length) warns.push(`${at} make.source.search yok`);
    }
    if (m.mode === "buy" && !m.why) warns.push(`${at} make.why yok (neden evde yapılamaz)`);
    for (const c of m.connects || []) if (!ids.has(c)) errs.push(`${at} connects bilinmeyen parça: ${c}`);
    for (const l of m.source?.links || []) if (!/^https:\/\//.test(l.url || "")) errs.push(`${at} link https değil`);
    if (/₺|\$\s?\d|\d\s?(TL|USD|EUR)\b/.test(JSON.stringify(m)) && !m.source?.priceDate) warns.push(`${at} fiyat var ama source.priceDate yok`);
  }
  return { errors: errs, warnings: warns };
});
writeFileSync(join(out, "content.json"), JSON.stringify(content, null, 1));

if (!flags.has("--no-shots")) {
  await pg.screenshot({ path: `${out}/1-assembled.png` });
  await pg.keyboard.press("e"); await pg.waitForTimeout(2500);
  await pg.screenshot({ path: `${out}/2-exploded.png` });
  await pg.keyboard.press("c"); await pg.waitForTimeout(800);
  await pg.screenshot({ path: `${out}/3-colour-code.png` });
  await pg.keyboard.press("c");
  const first = await pg.$("#parts button.name");
  if (first) { await first.click(); await pg.waitForTimeout(2200); await pg.screenshot({ path: `${out}/4-selected-card.png`, fullPage: true }); }
  await pg.click("#tabBom"); await pg.waitForTimeout(400);
  await pg.screenshot({ path: `${out}/5-bom.png`, fullPage: true });
  await pg.click("#tabBuild"); await pg.waitForTimeout(200);
  await pg.evaluate(() => window.__exploded.setStep(Math.floor(window.__exploded.ORDER.length / 2)));
  await pg.evaluate(() => scrollTo(0, 0)); await pg.waitForTimeout(2600);
  await pg.screenshot({ path: `${out}/6-assembly-step.png`, fullPage: true });
  await pg.setViewportSize({ width: 390, height: 800 }); await pg.waitForTimeout(1200);
  await pg.click("#tabPart"); await pg.waitForTimeout(400);
  await pg.screenshot({ path: `${out}/7-phone.png`, fullPage: true });
}
console.log(JSON.stringify({ pageErrors: errs, content, audit, shots: out }, null, 1));
await browser.close(); srv.close();
process.exit(errs.length || content.errors.length || audit?.crash || (audit && !audit.ok) ? 1 : 0);
