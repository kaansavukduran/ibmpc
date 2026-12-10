// End-to-end checks in a real browser (PLAN §11, phases 5 and 11). Run: npm run e2e
// Needs Playwright with Chromium (`npm i -D playwright && npx playwright install chromium` on a new machine).
// Starts `vite preview` on the built site, drives the app like a user, and exits with 1 when a check fails.
const { spawn } = require("node:child_process");
const { chromium } = require("playwright");

const PORT = 4321;
// In the museum the app is pc-topla.html. BASE points at a running server (e.g. vite preview of the museum);
// without it this script starts `vite preview` itself from the repository root.
const BASE = process.env.BASE;
const URL = `${BASE || `http://localhost:${PORT}`}/pc-topla.html?test`;
const results = [];

async function check(name, fn) {
  const t0 = Date.now();
  try {
    const info = await fn();
    results.push({ name, ok: true, info, ms: Date.now() - t0 });
    console.log(`  ✓ ${name}${info ? ` — ${info}` : ""}`);
  } catch (e) {
    results.push({ name, ok: false, info: String(e && e.message ? e.message : e) });
    console.log(`  ✗ ${name} — ${String(e && e.message ? e.message : e).split("\n")[0]}`);
  }
}
const assert = (c, msg) => {
  if (!c) throw new Error(msg);
};

async function page(browser, opts = {}) {
  const p = await browser.newPage({ viewport: { width: 1280, height: 900 }, locale: "tr-TR", ...opts });
  p.errors = [];
  p.on("pageerror", (e) => p.errors.push(String(e)));
  p.on("console", (m) => m.type() === "error" && p.errors.push(m.text()));
  await p.goto(URL);
  await p.waitForSelector("#scene canvas");
  return p;
}

/** Drive the guide to its end: confirm steps press the button, place steps click each pending target. */
async function runGuide(p, startSel) {
  await p.click(startSel);
  for (let i = 0; i < 120; i++) {
    const g = await p.evaluate(() => window.__guide());
    assert(g, "no guide");
    if (g.finished) return i;
    if (g.confirm) await p.click("#g-confirm");
    else {
      assert(g.pending.length, `step ${g.step} has nothing to click`);
      await p.evaluate((x) => window.__pick(x), g.pending[0]);
    }
    await p.waitForTimeout(40);
  }
  throw new Error("guide did not finish in 120 actions");
}

(async () => {
  const server = BASE ? { kill() {} } : spawn("npx", ["vite", "preview", "--port", String(PORT), "--strictPort"], { stdio: "ignore", cwd: require("node:path").resolve(__dirname, "../../../..") });
  let up = false;
  for (let i = 0; i < 50 && !up; i++) {
    await new Promise((r) => setTimeout(r, 200));
    up = await fetch(URL).then((r) => r.ok, () => false);
  }
  if (!up) {
    server.kill();
    console.error("vite preview did not start (run `npm run build` first)");
    process.exit(1);
  }
  const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  console.log("PC Topla e2e");

  await check("full guided build, then full take-apart", async () => {
    const p = await page(browser);
    const n = await runGuide(p, "#g-start");
    assert(await p.$("#g-remove"), "no take-apart button at the end of the build");
    const m = await runGuide(p, "#g-remove");
    assert(!p.errors.length, p.errors.join(" | "));
    await p.close();
    return `${n} build actions, ${m} take-apart actions`;
  });

  await check("BIOS: POST, EZ mode, advanced mode, save", async () => {
    const p = await page(browser);
    await p.click("#bios-open");
    await p.waitForSelector(".bios .okbox, .bios .fail", { timeout: 15000 });
    await p.click(".bios [data-act=setup]");
    await p.waitForSelector(".bios .ez");
    await p.click(".bios [data-fan=full]");
    await p.keyboard.press("F7");
    await p.waitForSelector(".bios .btabs");
    await p.click(".bios [data-act=ask]");
    await p.click(".bios [data-act=save]");
    await p.waitForSelector(".bios .okbox, .bios .fail", { timeout: 15000 });
    assert(!p.errors.length, p.errors.join(" | "));
    await p.close();
  });

  await check("every 3D part opens without errors", async () => {
    const p = await page(browser);
    await p.click("#explore-open");
    await p.waitForSelector(".xtabs [data-x^='part:']");
    const ids = await p.$$eval(".xtabs [data-x^='part:']", (x) => x.map((e) => e.dataset.x));
    for (const id of ids) {
      await p.click(`.xtabs [data-x='${id}']`);
      await p.waitForTimeout(150);
    }
    assert(ids.length >= 16, `only ${ids.length} parts`);
    assert(!p.errors.length, p.errors.join(" | "));
    await p.close();
    return `${ids.length} parts`;
  });

  await check("course: a watch lesson plays in 3D", async () => {
    const p = await page(browser);
    await p.click("#course-open");
    await p.click(".course [data-c='open:1']");
    const tour = await p.$(".course [data-c^='tour:']");
    assert(tour, "no tour button in lesson 2");
    await tour.click();
    await p.waitForSelector(".xtour", { timeout: 5000 });
    assert(!p.errors.length, p.errors.join(" | "));
    await p.close();
  });

  await check("eras: the ATX era opens its 3D board", async () => {
    const p = await page(browser);
    await p.click("#eras-open");
    await p.click("#era-1995 [data-e='x:board-old']");
    await p.waitForSelector(".xtabs [data-x='part:board-old']");
    assert(!p.errors.length, p.errors.join(" | "));
    await p.close();
  });

  await check("old socket: a Coffee Lake CPU on a 200-series board is flagged", async () => {
    const p = await page(browser);
    await p.selectOption("#socket", "LGA1151");
    await p.selectOption("#cpu", "intel-core-i7-8700k");
    await p.selectOption("#chipset", "intel-z270");
    const txt = await p.textContent("#findings");
    assert(/Z270/.test(txt) && /Coffee Lake/.test(txt), "no chipset finding: " + txt.slice(0, 200));
    assert(!p.errors.length, p.errors.join(" | "));
    await p.close();
  });

  await check("no graphics card: the benchmark scores the CPU's graphics unit", async () => {
    const p = await page(browser);
    await p.selectOption("#socket", "AM4");
    await p.selectOption("#cpu", "amd-ryzen-5-5600g");
    await p.selectOption("#gpuv", "none");
    await p.click("#bench-open");
    await p.waitForSelector(".bench .metric");
    const txt = await p.textContent(".bench");
    assert(/1\.7 TFLOPS/.test(txt) && /Radeon Graphics/.test(txt), "no iGPU score: " + txt.slice(0, 300));
    assert(!p.errors.length, p.errors.join(" | "));
    await p.close();
  });

  await check("every screen in TR and EN: no missing text, no error", async () => {
    let n = 0;
    for (const lang of ["tr", "en"]) {
      const p = await browser.newPage({ viewport: { width: 1280, height: 900 } });
      p.errors = [];
      p.on("pageerror", (e) => p.errors.push(String(e)));
      await p.addInitScript((l) => localStorage.setItem("pctopla.lang", l), lang);
      await p.goto(URL);
      await p.waitForSelector("#scene canvas");
      for (const id of ["explore", "course", "eras", "bios", "bench", "lab"]) {
        await p.click(`#${id}-open`);
        await p.waitForTimeout(600);
        const bad = await p.evaluate(() => document.body.innerText.match(/undefined|NaN|\[object/));
        assert(!bad, `${lang}/${id}: "${bad && bad[0]}" on screen`);
        await p.keyboard.press("Escape");
        const x = await p.$(".bios-x");
        if (x && (await x.isVisible())) await x.click().catch(() => {});
        n++;
      }
      assert(!p.errors.length, p.errors.join(" | "));
      await p.close();
    }
    return `${n} screens`;
  });

  await check("benchmark shows the system section", async () => {
    const p = await page(browser);
    await p.click("#bench-open");
    await p.waitForSelector(".bench .stack");
    assert(!p.errors.length, p.errors.join(" | "));
    await p.close();
  });

  await check("phone 390 px: full-width scene, every button and input named, no sideways scroll", async () => {
    const p = await page(browser, { viewport: { width: 390, height: 844 } });
    const r = await p.evaluate(() => {
      const name = (e) => (e.getAttribute("aria-label") || e.textContent || e.getAttribute("title") || "").trim();
      const btn = [...document.querySelectorAll("button")].filter((e) => !name(e)).length;
      const inputs = [...document.querySelectorAll("input,select,textarea")].filter((e) => !(e.closest("label") || e.getAttribute("aria-label") || (e.id && document.querySelector(`label[for="${e.id}"]`)))).length;
      const sc = document.querySelector("#scene").getBoundingClientRect();
      return { btn, inputs, scene: Math.round(sc.width), docW: document.documentElement.scrollWidth };
    });
    assert(r.btn === 0, `${r.btn} unnamed buttons`);
    assert(r.inputs === 0, `${r.inputs} unlabelled inputs`);
    assert(r.scene >= 380, `scene is ${r.scene} px wide`);
    assert(r.docW <= 390, `page is ${r.docW} px wide`);
    await p.close();
    return JSON.stringify(r);
  });

  await check("frame rate (information: software rendering here, not a phone)", async () => {
    const p = await page(browser, { viewport: { width: 390, height: 844 } });
    const fps = () => p.evaluate(() => new Promise((res) => {
      let n = 0;
      const t0 = performance.now();
      const f = () => (++n, performance.now() - t0 < 2000 ? requestAnimationFrame(f) : res(Math.round((n * 1000) / (performance.now() - t0))));
      requestAnimationFrame(f);
    }));
    const normal = await fps();
    await p.click("#low");
    await p.waitForSelector("#scene canvas");
    const low = await fps();
    await p.close();
    return `normal ${normal} fps, low detail ${low} fps (page frames; low detail caps the scene at 30)`;
  });

  await browser.close();
  server.kill();
  const bad = results.filter((r) => !r.ok);
  console.log(`${results.length - bad.length}/${results.length} passed`);
  process.exit(bad.length ? 1 : 0);
})();
