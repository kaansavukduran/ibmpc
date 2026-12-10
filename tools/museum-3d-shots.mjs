// Screenshots of each device with its case open (B1.6 aesthetic check). Usage: node tools/museum-3d-shots.mjs id1 id2 ... (OUT=dir)
import { createRequire } from "node:module"; const { chromium } = createRequire(import.meta.url)("playwright");
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const out = process.env.OUT || "/tmp/claude-0/s/276040214603/scratchpad/shots3d";
(await import("node:fs")).mkdirSync(out, { recursive: true });
for (const id of process.argv.slice(2)) {
  const p = await b.newPage({ viewport: { width: 800, height: 600 } });
  await p.goto(`${process.env.BASE || "http://localhost:4174"}/device.html?d=${id}`);
  await p.waitForFunction(() => window.__dev?.built, null, { timeout: 20000 });
  await p.evaluate(() => { const d = window.__dev; d.setPower(false); d.setCase(true); });
  await p.waitForTimeout(2600);
  await p.screenshot({ path: `${out}/${id}-open.png` });
  await p.close();
}
await b.close();
