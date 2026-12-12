// Museum smoke test (plan K1). Needs a running preview: npm run build && npx vite preview --port 4173
// Then: node tools/museum-test.mjs [deviceId ...]   (BASE=http://... to point elsewhere)
// For every device: the page loads, the lesson list exists, the device powers on and draws, the English mode loads,
// and no page error is thrown. The English pass runs at phone size (390x844) and also checks the layout: no sideways
// overflow, no visible control off screen, the lesson card inside the screen. Home, workshop and IBM PC pages get the
// same phone check. SHOTS=dir keeps a phone screenshot of each page.
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const { DEVICES } = await import("../src/museum/catalog.js");
const { PATHS } = await import("../src/museum/paths.js");
const { walkthroughs } = await import("../src/museum/walkthroughs.js");

const BASE = process.env.BASE || "http://localhost:4173";
const only = process.argv.slice(2);
// Deterministic halves in CI. An unsharded local run still covers the whole museum.
const shard = process.env.MUSEUM_HALF;
if(shard && (!["first","second"].includes(shard)||only.length)) throw Error("Invalid museum half or explicit device list");
const devices = DEVICES.filter(d=>!d.page && (!only.length || only.includes(d.id)))
  .filter((_,i)=>!shard || i%2===(shard==="first"?0:1));
if(!devices.length || only.some(id=>!devices.some(d=>d.id===id)))throw Error("Empty or unknown device selection");
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const fails = [];
let pass = 0;
const lessonCount = {};
const check = (ok, what) => { if (ok) pass++; else fails.push(what); };

const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
async function open(url, lang = "tr", phone = false) {
  const page = await browser.newPage(phone ? PHONE : { viewport: { width: 1280, height: 860 } });
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message));
  await page.addInitScript((l) => { if (!sessionStorage.t) { sessionStorage.t = 1; localStorage.clear(); localStorage.setItem("muze-dil", l); } }, lang);
  await page.goto(BASE + url, { waitUntil: "load" });
  return { page, errs };
}

// Phone layout: nothing scrolls sideways, no visible button or link is cut off at the screen edge, the lesson card fits.
async function layout(page) {
  return page.evaluate(() => {
    const W = innerWidth, H = innerHeight, out = [];
    const vis = (el) => el && el.checkVisibility({ visibilityProperty: true, contentVisibilityAuto: true });
    if (document.documentElement.scrollWidth > W + 1) out.push(`sideways overflow ${document.documentElement.scrollWidth}px`);
    for (const el of document.querySelectorAll("button, a")) {
      if (!vis(el)) continue;
      if (el.closest(".special, .l-scroll")) continue; // swipe row and wide tables scroll sideways on purpose
      const q = el.getBoundingClientRect();
      if (q.width && (q.right > W + 1 || q.left < -1)) out.push(`off screen: "${el.textContent.trim().slice(0, 20)}"`);
    }
    const g = document.querySelector("#guide");
    if (vis(g)) { const q = g.getBoundingClientRect(); if (q.bottom > H + 1 || q.top < 0) out.push("lesson card leaves the screen"); }
    return out;
  });
}
// SHOTS=dir saves a phone screenshot of every page checked (for a person to look over).
async function shot(page, name) {
  if (!process.env.SHOTS) return;
  const { mkdirSync } = await import("node:fs");
  mkdirSync(process.env.SHOTS, { recursive: true });
  await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` });
}

if (!only.length && shard!=="second") {
  for (const url of ["/index.html", "/lab.html", "/ibm-pc.html"]) {
    const { page, errs } = await open(url, "en", true);
    await page.waitForTimeout(1500);
    const bad = await layout(page);
    check(!bad.length, `${url}: phone layout ${bad.join(" | ")}`);
    check(!errs.length, `${url} (phone): page errors ${errs.join(" | ")}`);
    await shot(page, url.slice(1, -5));
    await page.close();
  }
  const { page, errs } = await open("/index.html");
  await page.waitForSelector(".m-card");
  check(await page.$$eval(".m-card", (c) => c.length) === DEVICES.length, `home: ${DEVICES.length} device cards`);
  check(await page.locator(".m-practice").count() === walkthroughs.length, "home: guided lessons");
  check(await page.locator('.m-badge, [href*="sinav="]').count() === 0, "home: no closed-book mode");
  const stops = await page.locator(".m-card").evaluateAll(cards => cards.map(c=>c.id));
  check(DEVICES.every((d,i)=>stops[i]==="st-"+d.id && (!i || d.year>=DEVICES[i-1].year)), "home: chronological sequence");
  const years = await page.locator("#timeline [data-year]").evaluateAll(rows => rows.map(r=>Number(r.dataset.year)));
  check(years.every((year,i)=>!i||year>=years[i-1]), "home: research notes in the appropriate year");
  await page.locator("#st-pascaline").waitFor({ state: "attached" });
  check(await page.locator(".p-st").count() === 39, "home: 39 mechanical stations");
  await page.goto(BASE + "/index.html#st-pascaline");
  const pascaline = page.locator("#st-pascaline");
  await pascaline.waitFor({ state: "visible" });
  check(await pascaline.locator('a[href="device.html?d=pascaline"]').count() === 1, "home: Pascaline station links to the device");
  check(await pascaline.locator('a[href="./parca.html?d=pascaline"]').count() === 1, "home: Pascaline station links to the Q model");
  await page.locator("#filter").selectOption("konsol");
  check(!(await pascaline.isVisible()), "home: the type filter hides Pascaline for consoles");
  await page.locator("#filter").selectOption("mekanik");
  check(await pascaline.isVisible(), "home: the type filter shows Pascaline for mechanisms");
  check(!errs.length, `home: page errors ${errs.join(" | ")}`);
  await page.close();
  for (const lang of ["tr", "en"]) {
    const lab = await open("/lab.html", lang);
    try {
      await lab.page.locator('#builder [data-era="1993"]').click();
      for (const part of ["cpu", "ram", "gpu", "psu", "disk"]) {
        await lab.page.locator(`#builder input[name="${part}"][value="0"]`).check();
      }
      const post = lab.page.locator("#builder .l-post");
      const ide = lang === "en" ? "IDE primary master" : "IDE birincil ana";
      const floppy = lang === "en" ? "Floppy drive A:" : "Disket sürücüsü A:";
      check((await post.innerText()).includes(ide), `lab/${lang}: IDE disk reported on IDE`);
      await lab.page.locator('#builder input[name="disk"][value="1"]').check();
      const text = await post.innerText();
      check(text.includes(floppy) && !text.includes(ide), `lab/${lang}: floppy reported on A:`);
    } catch (e) {
      check(false, `lab/${lang}: POST check failed (${e.message.split("\n")[0]})`);
    } finally {
      check(!lab.errs.length, `lab/${lang}: page errors ${lab.errs.join(" | ")}`);
      await lab.page.close();
    }
  }
}

for (const d of devices) {
  for (const lang of ["tr", "en"]) {
    const { page, errs } = await open(`/device.html?d=${d.id}`, lang, lang === "en");
    try {
      await page.waitForFunction(() => window.__dev?.LESSONS && window.__dev.os, null, { timeout: 20000 });
      const n = await page.evaluate(() => window.__dev.LESSONS.length);
      check(n >= 2, `${d.id}/${lang}: lessons (${n})`);
      lessonCount[d.id] = n;
      if (lang === "tr") {
        await page.evaluate(() => window.__dev.setPower(true));
        await page.waitForTimeout(2500);
        check(await page.evaluate(() => window.__dev.P.on), `${d.id}: powers on`);
      } else {
        await page.evaluate(() => window.__dev.setPower(true));
        await page.waitForTimeout(1500);
        const bad = await layout(page);
        check(!bad.length, `${d.id}: phone layout ${bad.join(" | ")}`);
        await shot(page, d.id);
      }
    } catch (e) { fails.push(`${d.id}/${lang}: ${e.message.split("\n")[0]}`); }
    check(!errs.length, `${d.id}/${lang}: page errors ${errs.join(" | ")}`);
    await page.close();
  }
  process.stdout.write(".");
}

// concept-path stops and badge exams must point at real lessons
const lessonOk = (d, l) => DEVICES.some((x) => x.id === d) && (lessonCount[d] === undefined || l < lessonCount[d]);
for (const p of PATHS) for (const [d, l] of p.stops) check(lessonOk(d, l), `path ${p.id}: ${d} has no lesson ${l}`);
for (const [id,key,lesson] of walkthroughs) if (typeof lesson==="number") check(lessonOk(id,lesson), `guide ${key}: ${id} has no lesson ${lesson}`);

await browser.close();
console.log(`\n${pass} checks passed, ${fails.length} failed`);
for (const f of fails) console.log("FAIL " + f);
process.exit(fails.length ? 1 : 0);
