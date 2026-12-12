// Exercise the 5150's bespoke desk, which is outside the general device runner.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { TOUR } from "../src/tour.js";
import { CHAPTERS } from "../src/lessons.js";
import { courseEN } from "../src/lessons-en.js";

const base = process.env.BASE || "http://localhost:4173";
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  page.on("pageerror", e => { console.error(e); errors.push(e.message); });
  page.on("response", r => { if (r.status() >= 400) errors.push(r.url()); });
  const ready = () => page.waitForFunction(() => window.__pc);
  const dos = () => page.waitForFunction(() => window.__pc.machine.screenLines().some(l => /^A>/.test(l)), null, { timeout: 60000 });
  const power = on => page.evaluate(v => window.__pc.setPower(v), on);
  const type = cmd => page.evaluate(s => window.__pc.machine.typeText(s + "\n", 60), cmd);
  await page.goto(base + "/ibm-pc.html?lang=tr&lesson=dir");
  await ready();
  await page.click("#welcome button");
  assert.match(await page.innerText("#guide"), /Dosyaları listelemek/);
  await page.click("#guide [data-skip]");
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem("ibmpc-kurs-v2")));
  const before = await saved();
  assert.equal(before.step.dir, 1);
  await page.click("#btn-lang");
  await page.waitForSelector("html[lang=en] #guide .g-title");
  assert.deepEqual(await saved(), before);
  assert.match(await page.innerText("#guide"), /DIR \/W/);
  for (const [lang, chapters] of [["en", courseEN.CHAPTERS], ["tr", CHAPTERS]]) {
    if (lang === "tr") {
      await page.goto(base + "/ibm-pc.html?lang=tr");
      await ready();
    }
    const titles = await page.evaluate(() => Array.from(document.querySelectorAll("[data-jump]"), b => {
      window.__pc.tutor.go(Number(b.dataset.jump));
      return document.querySelector("#guide .g-title")?.textContent;
    }).filter(Boolean));
    assert.deepEqual(titles, chapters.flatMap(c => c.missions.map(m => m.title)));
    assert.equal(titles.length, 32);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.evaluate(() => document.querySelector("#btn-inside").click());
    for (const [n, item] of TOUR.entries()) {
      if (n) await page.evaluate(() => document.querySelector('[data-tour-go="1"]').click());
      assert.equal(await page.getAttribute("#tour a", "href"), "./parca.html?d=ibmpc&part=" + item.part);
    }
    await page.evaluate(() => document.querySelector("#btn-inside").click());
    console.log(lang, "32 lesson routes, 13 hardware links");
  }
  await page.evaluate(() => window.__pc.setMonitor(true));
  for (const part of ["psu", "ram", "cpu", "rom", "cga", "fdc", "driveA", "speaker"]) {
    const change = out => page.evaluate(([p, v]) => window.__pc.setPartOut(p, v), [part, out]);
    await change(true);
    await power(true);
    const state = await page.evaluate(() => {
      const { machine, state } = window.__pc;
      return [state.on, machine.on, document.body.classList.contains("nosignal"), machine.diskA];
    });
    assert.deepEqual(state, [part !== "psu", !["psu","ram","cpu","rom"].includes(part),
      ["ram","cpu","rom","cga"].includes(part), ["fdc","driveA"].includes(part) ? null : "sistem"], part);
    await power(false);
    await change(false);
  }
  console.log("8 removal and power checks");
  await power(true);
  await dos();
  await type("DIR");
  await page.waitForFunction(() => window.__pc.machine.screenLines().some(l => /bytes free/i.test(l)));
  await type("ECHO PERSIST5150>TEST5150.TXT");
  await page.waitForFunction(() => /TEST5150\.TXT\s*\nA>/i.test(window.__pc.machine.screenLines().join("\n")));
  await page.evaluate(() => window.__pc.machine.persist());
  await page.reload();
  await ready();
  await power(true);
  await dos();
  await type("TYPE TEST5150.TXT");
  await page.waitForFunction(() => window.__pc.machine.screenLines().some(l => /^PERSIST5150/i.test(l)));
  console.log("FreeDOS boot, DIR, write, reload and read");
  await power(false);
  await page.goto(base + "/parca.html?d=ibmpc&part=cpu&lang=en");
  await page.waitForFunction(() => window.__exploded?.S.sel === "cpu");
  const order = await page.evaluate(() => window.__exploded.ORDER);
  assert.equal(order.length, 21);
  assert.equal(order[0], "chassis");
  assert.equal(order.at(-1), "keyboard");
  for (const [a,b] of [["board","cpu"],["slots","cga"],["slots","fdc"],["driveA","ribbon"],["driveB","ribbon"],["fdc","ribbon"],["psu","leads"],["cover","monitor"]]) {
    assert.ok(order.includes(a) && order.indexOf(a) < order.indexOf(b));
  }
  await page.click("#tabBuild");
  assert.equal(await page.locator("#choosePart").inputValue(),"cpu");
  await page.selectOption("#choosePart",order[1]);
  await page.waitForFunction(() => [...window.__exploded.P.values()].filter(p => p.obj.visible).length === 2);
  assert.equal(await page.evaluate(()=>window.__exploded.S.step),1);
  await page.setViewportSize({width:1280,height:860});
  await page.selectOption("#choosePart",order[2]);
  await page.waitForFunction(() => [...window.__exploded.P.values()].filter(p => p.obj.visible).length === 3);
  await page.selectOption("#choosePart",order[1]);
  await page.waitForFunction(() => [...window.__exploded.P.values()].filter(p => p.obj.visible).length === 2);
  assert.deepEqual(errors, []);
  console.log("Q deep link and assembly order");
} finally {
  await browser.close();
}
