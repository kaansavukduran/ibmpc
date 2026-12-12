// End-to-end checks in a real browser (PLAN §11, phases 5 and 11). Run: npm run e2e
// Needs Playwright with Chromium (`npm ci && npx playwright install chromium` on a new machine).
// Starts `vite preview` on the built site, drives the app like a user, and exits with 1 when a check fails.
const { spawn } = require("node:child_process");
const { chromium } = require("playwright");

const PORT = 4321;
// In the museum the app is pc-topla.html. BASE points at a running server (e.g. vite preview of the museum);
// without it this script starts `vite preview` itself from the repository root.
const BASE = process.env.BASE;
const URL = `${BASE || `http://localhost:${PORT}`}/pc-topla.html?test`;
const results = [];

async function check(browser, name, fn) {
  const t0 = Date.now();
  const pages = [];
  async function openPage(opts = {}, lang, preset) {
    const p = await browser.newPage({ viewport: { width: 1280, height: 900 }, locale: "tr-TR", ...opts });
    pages.push(p);
    p.errors = [];
    p.on("pageerror", (e) => p.errors.push(String(e)));
    p.on("console", (m) => m.type() === "error" && p.errors.push(m.text()));
    if (lang) await p.addInitScript((l) => localStorage.setItem("pctopla.lang", l), lang);
    if (preset) await p.addInitScript(()=>localStorage.setItem("pctopla.lowDetail","1"));
    await p.goto(URL+(preset?"&build="+preset:""));
    await p.waitForSelector("#scene canvas");
    return p;
  }
  try {
    const info = await fn(openPage);
    results.push({ name, ok: true, info, ms: Date.now() - t0 });
    console.log(`  ✓ ${name}${info ? ` — ${info}` : ""}`);
  } catch (e) {
    if(process.env.GITHUB_ACTIONS){
      const reason=String(e.message||e).split("\n").slice(0,3).join(" ").replaceAll("%","%25");
      console.error(`::error title=PC Builder::${name} · ${reason}`);
    }
    results.push({ name, ok: false, info: String(e && e.message ? e.message : e) });
    console.log(`  ✗ ${name} — ${String(e && e.message ? e.message : e).split("\n")[0]}`);
  } finally {
    await Promise.all(pages.filter((p) => !p.isClosed()).map((p) => p.close()));
  }
}
const assert = (c, msg) => {
  if (!c) throw new Error(msg);
};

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
    await p.waitForFunction(previous=>JSON.stringify(window.__guide())!==previous,JSON.stringify(g));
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
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  console.log("PC Topla e2e");

  for(const id of ["compact","desktop"]) await check(browser,"reference "+id,async(openPage)=>{
    const p=await openPage({viewport:{width:960,height:750}},"en",id);
    const report=await p.evaluate(()=>window.__buildReport());
    assert(report.post && !report.issues.length,JSON.stringify(report));
    const badge=()=>p.evaluate(()=>JSON.parse(localStorage.getItem("muze-ilerleme")||"{}").badges?.["pc-post"]);
    assert(!await badge(),"preset alone earned the badge");
    const n=await runGuide(p,"#g-start");
    assert(await badge(),"no assembly badge: "+await p.innerText("#guide"));
    const matched=await p.evaluate(k=>JSON.parse(localStorage.getItem("muze-ilerleme")).done.pctopla["reference-"+k],id);
    assert(matched,"preset mismatch");
    await p.click("#g-eps");
    assert(!await p.evaluate(()=>window.__buildReport().eps) && await p.isDisabled("#g-remove"),"missing EPS did not block");
    assert((await p.innerText("#guide")).includes("CPU"),"missing CPU diagnosis");
    await p.click("#g-eps");
    assert(await p.evaluate(()=>window.__buildReport().eps) && (await p.innerText("#guide")).includes("POST OK"),"EPS recovery");
    const m=await runGuide(p,"#g-remove");
    assert(!p.errors.length,p.errors.join(" | "));
    return n+" build, EPS fault and repair, "+m+" removal";
  });
  await check(browser, "full guided build, then full take-apart", async (openPage) => {
    const p = await openPage();
    const n = await runGuide(p, "#g-start");
    assert(await p.$("#g-remove"), "no take-apart button at the end of the build");
    const m = await runGuide(p, "#g-remove");
    assert(!p.errors.length, p.errors.join(" | "));
    return `${n} build actions, ${m} take-apart actions`;
  });

  await check(browser, "BIOS: POST, EZ mode, advanced mode, save", async (openPage) => {
    const p = await openPage();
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
  });

  await check(browser, "every 3D part opens without errors", async (openPage) => {
    const p = await openPage();
    await p.click("#explore-open");
    await p.waitForSelector(".xtabs [data-x^='part:']");
    const ids = await p.$$eval(".xtabs [data-x^='part:']", (x) => x.map((e) => e.dataset.x));
    for (const id of ids) {
      await p.click(`.xtabs [data-x='${id}']`);
      await p.waitForSelector(`.xtabs [data-x='${id}'].on`);
    }
    assert(ids.length >= 16, `only ${ids.length} parts`);
    assert(!p.errors.length, p.errors.join(" | "));
    return `${ids.length} parts`;
  });

  await check(browser, "course: a watch lesson plays in 3D", async (openPage) => {
    const p = await openPage();
    await p.click("#course-open");
    await p.click(".course [data-c='open:1']");
    const tour = await p.$(".course [data-c^='tour:']");
    assert(tour, "no tour button in lesson 2");
    await tour.click();
    await p.waitForSelector(".xtour");
    assert(!p.errors.length, p.errors.join(" | "));
  });

  await check(browser, "eras: the ATX era opens its 3D board", async (openPage) => {
    const p = await openPage();
    await p.click("#eras-open");
    await p.click("#era-1995 [data-e='x:board-old']");
    await p.waitForSelector(".xtabs [data-x='part:board-old']");
    assert(!p.errors.length, p.errors.join(" | "));
  });

  await check(browser, "old socket: a Coffee Lake CPU on a 200-series board is flagged", async (openPage) => {
    const p = await openPage();
    await p.selectOption("#socket", "LGA1151");
    await p.selectOption("#cpu", "intel-core-i7-8700k");
    await p.selectOption("#chipset", "intel-z270");
    const txt = await p.textContent("#findings");
    assert(/Z270/.test(txt) && /Coffee Lake/.test(txt), "no chipset finding: " + txt.slice(0, 200));
    assert(!p.errors.length, p.errors.join(" | "));
  });

  await check(browser, "no graphics card: the benchmark scores the CPU's graphics unit", async (openPage) => {
    const p = await openPage();
    await p.selectOption("#socket", "AM4");
    await p.selectOption("#cpu", "amd-ryzen-5-5600g");
    await p.selectOption("#gpuv", "none");
    await p.click("#bench-open");
    await p.waitForSelector(".bench .metric");
    const txt = await p.textContent(".bench");
    assert(/1\.7 TFLOPS/.test(txt) && /Radeon Graphics/.test(txt), "no iGPU score: " + txt.slice(0, 300));
    assert(!p.errors.length, p.errors.join(" | "));
  });

  await check(browser, "every screen in TR and EN: no missing text, no error", async (openPage) => {
    let n = 0;
    for (const lang of ["tr", "en"]) {
      const p = await openPage({}, lang);
      for (const id of ["explore", "course", "eras", "bios", "bench", "lab"]) {
        await p.click(`#${id}-open`);
        const panel = id==="bench"?".bench-in":"."+id+" .bios-x";
        await p.waitForSelector(panel);
        const bad = await p.evaluate(() => document.body.innerText.match(/undefined|NaN|\[object/));
        assert(!bad, `${lang}/${id}: "${bad && bad[0]}" on screen`);
        await p.keyboard.press("Escape");
        const close=p.locator(".bios-x:visible").first();
        if(await close.isVisible())await close.click();
        await p.waitForSelector(panel,{state:"hidden"});
        n++;
      }
      assert(!p.errors.length, p.errors.join(" | "));
      await p.close();
    }
    return `${n} screens`;
  });

  await check(browser, "benchmark shows the system section", async (openPage) => {
    const p = await openPage();
    await p.click("#bench-open");
    await p.waitForSelector(".bench .stack");
    assert(!p.errors.length, p.errors.join(" | "));
  });

  await check(browser, "phone 390 px: full-width scene, every button and input named, no sideways scroll", async (openPage) => {
    const p = await openPage({ viewport: { width: 390, height: 844 } });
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
    return JSON.stringify(r);
  });

  await check(browser, "frame rate (information: software rendering here, not a phone)", async (openPage) => {
    const p = await openPage({ viewport: { width: 390, height: 844 } });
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
    return `normal ${normal} fps, low detail ${low} fps (page frames; low detail caps the scene at 30)`;
  });

  await browser.close();
  server.kill();
  const bad = results.filter((r) => !r.ok);
  console.log(`${results.length - bad.length}/${results.length} passed`);
  process.exit(bad.length ? 1 : 0);
})();
