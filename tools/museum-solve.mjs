// Course solver (plan K1: "kurs adımları çözülebilir"). Needs a running preview like museum-test.mjs.
// node tools/museum-solve.mjs [deviceId ...]   (JOBS=4 pages in parallel)
// For every device it powers the machine on and walks the whole course using only the guide card's own buttons:
// "Do it for me", "Type it for me", the acknowledge button and "Next lesson". A step that has a helper button but
// does not pass within the time limit is a FAIL. A step with no helper at all (the visitor must act by hand, for
// example click a part in 3D) is skipped through the debug handle and listed as "manual", so it is visible but
// does not fail the run.
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const { DEVICES } = await import("../src/museum/catalog.js");

const BASE = process.env.BASE || "http://localhost:4173";
const JOBS = Number(process.env.JOBS || 4);
const only = process.argv.slice(2);
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const fails = [], manual = [];
let solved = 0;
const T0 = Date.now();

async function solve(d) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message));
  await page.addInitScript(() => { if (!sessionStorage.t) { sessionStorage.t = 1; localStorage.clear(); localStorage.setItem("muze-dil", "tr"); } });
  try {
    await page.goto(`${BASE}/device.html?d=${d.id}`);
    await page.waitForFunction(() => window.__dev?.os && window.__dev.LESSONS, null, { timeout: 20000 });
    await page.evaluate(() => window.__dev.setPower(true));
    await page.waitForFunction(() => window.__dev.P.on && window.__dev.P.booted, null, { timeout: 30000 });
    const total = await page.evaluate(() => window.__dev.LESSONS.length);
    let last = "", since = Date.now(), tries = 0;
    for (let guard = 0; guard < 600; guard++) {
      const st = await page.evaluate(() => {
        const { prog, LESSONS } = window.__dev, g = document.querySelector("#guide");
        const s = LESSONS[prog.l]?.steps[prog.s];
        return { l: prog.l, s: prog.s, done: prog.l >= LESSONS.length, text: s ? s.t.replace(/<[^>]+>/g, "").slice(0, 70) : "",
          btn: ["[data-skip][data-ready]", "[data-next]", "[data-do]", "[data-type]", "[data-ack]"].find((q) => g?.querySelector(q)) || "", hasCheck: !!s?.check };
      });
      if (process.env.V) console.log(((Date.now() - T0) / 1000).toFixed(1), d.id, JSON.stringify(st));
      if (st.done) break;
      const key = `${st.l}.${st.s}`;
      if (key !== last) { last = key; since = Date.now(); tries = 0; }
      const stuck = Date.now() - since;
      if ((!st.btn && (!st.hasCheck || stuck > 20000)) || (st.btn === "[data-ack]" && st.hasCheck && tries > 0)) {
        // nothing the card can do for the visitor: count it as a manual step and move on
        manual.push(`${d.id} ${st.l + 1}.${st.s + 1}: ${st.text}`);
        await page.evaluate(() => window.__dev.skipStep());
        continue;
      }
      if (stuck > 45000) {  // 45 s: the DynaTAC battery lesson really takes 30 s
        fails.push(`${d.id} ${st.l + 1}.${st.s + 1}: did not pass after ${st.btn} · ${st.text}`); if (process.env.V) console.log("FAIL " + fails.at(-1));
        if (process.env.DUMP) console.log(await page.evaluate(() => { const o = window.__dev.os, ts = o.ts || o.up; return ts?.cells ? ts.cells.map((r) => r.map((c) => c?.ch ?? " ").join("").trimEnd()).filter(Boolean).join("\n") : ""; })); await page.evaluate(() => window.__dev.skipStep()); continue; }
      if (tries === 0 || (st.btn !== "[data-type]" && stuck > tries * 4000)) {
        // during the hardware tour the tour card covers the guide card, so press the button through the DOM
        await page.evaluate((q) => document.querySelector(q)?.click(), `#guide ${st.btn}`);
        tries++;
      }
      await page.waitForTimeout(st.btn === "[data-type]" ? 1500 : 500);
    }
    const done = await page.evaluate(() => window.__dev.prog.done.length);
    if (done === total) solved++; else fails.push(`${d.id}: ${done} / ${total} lessons marked done`);
    // report each device as soon as it is finished, so a long run can be followed and a timeout loses nothing
    for (const m of manual.filter((x) => x.startsWith(d.id + " "))) console.log("MANUAL " + m);
    for (const f of fails.filter((x) => x.startsWith(d.id + " ") || x.startsWith(d.id + ":"))) console.log("FAIL " + f);
    console.log(`DONE ${d.id} ${done}/${total}`);
  } catch (e) { fails.push(`${d.id}: ${e.message.split("\n")[0]}`); console.log("FAIL " + fails.at(-1)); }
  if (errs.length) fails.push(`${d.id}: page errors ${[...new Set(errs)].join(" | ")}`);
  await page.close();
}

const queue = DEVICES.filter((x) => !x.page && (!only.length || only.includes(x.id)));
await Promise.all(Array.from({ length: JOBS }, async () => { while (queue.length) await solve(queue.shift()); }));
await browser.close();
console.log(`\n${solved} devices solved end to end, ${fails.length} failures, ${manual.length} manual steps`);
process.exit(fails.length ? 1 : 0);
