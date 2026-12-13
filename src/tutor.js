// The tutor: walks the learner through the course step by step, watches what they type and
// what the screen shows, and explains errors.
import * as courseTR from "./lessons.js";
import { courseEN } from "./lessons-en.js";
import { purpose } from "./museum/purpose.js";
import { lang } from "./shared/lang.ts";

const en = lang === "en";
const { CHAPTERS, COACH, DICTIONARY } = en ? courseEN : courseTR;

const KEY = "ibmpc-kurs-v2";
const $ = (s, el = document) => el.querySelector(s);
const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

export function initTutor({ machine, state, onTarget, onStep, toast, openPanel }) {
  // Retain the original numeric slots for old saves and for rollback.
  const items = [];
  let slot = 0;
  CHAPTERS.forEach((c, ci) => {
    c.missions.forEach((m, mi) => items.push({ type: "mission", c, ci, m, mi, slot: slot++ }));
    if (c.quiz?.length) slot++;
  });
  const missionCount = items.length;
  const saved = JSON.parse(localStorage.getItem(KEY) || "{}");
  // A former question slot resumes at the next lesson.
  const resume = items.findIndex(it => it.slot >= (saved.current || 0));
  const prog = { done: new Set(saved.done || []), step: saved.step || {}, current: resume < 0 ? items.length-1 : resume };
  const skipped = new Set(saved.skipped || []);
  const save = () => localStorage.setItem(KEY, JSON.stringify({ done: [...prog.done], skipped: [...skipped], step: prog.step, quiz: saved.quiz, current: items[prog.current].slot }));
  let current = Math.min(prog.current, items.length - 1);
  let missionStart = Date.now();

  // ----- what the learner typed (commands, one per Enter) -----
  const log = []; // { cmd, t }
  let line = "";
  let lastEnter = 0;
  const track = {
    char(c) { line += c; },
    backspace() { line = line.slice(0, -1); },
    clear() { line = ""; },
    recall() { const last = log[log.length - 1]; if (last) line = last.cmd; },
    enter() { log.push({ cmd: line.trim(), t: Date.now() }); if (log.length > 300) log.shift(); line = ""; lastEnter = Date.now(); },
  };
  const trackText = (text) => { for (const ch of text) ch === "\n" ? track.enter() : track.char(ch); };

  function ctxFor(lines) {
    const since = log.filter((e) => e.t >= missionStart);
    return {
      lines,
      state,
      ran: (re) => since.some((e) => re.test(e.cmd)),
      seen: (re) => lines.some((l) => re.test(l)),
      count: (re) => lines.filter((l) => re.test(l)).length,
      after(cmdRe, outRe) {
        let idx = -1;
        lines.forEach((l, i) => { if (cmdRe.test(l)) idx = i; });
        return idx >= 0 && lines.slice(idx + 1).some((l) => outRe.test(l));
      },
    };
  }

  // ----- rendering -----
  const view = $("#tab-ders");
  const guide = $("#guide");

  function stepIndex(m) { return prog.step[m.id] || 0; }

  function go(i) {
    current = Math.max(0, Math.min(items.length - 1, i));
    prog.current = current;
    missionStart = Date.now();
    save();
    const it = items[current];
    if (it.type === "mission") startStep(it.m);
    else onTarget(null);
    render();
  }

  function startStep(m) {
    const s = m.steps[stepIndex(m)];
    s?.onStart?.(state);
    onStep?.(s);
    onTarget(s?.target || null, true);
  }

  function header() {
    const n = prog.done.size;
    $("#progress-bar").style.width = `${(n / missionCount) * 100}%`;
    $("#progress-text").textContent = `${n} / ${missionCount}`;
  }

  function render() {
    header();
    renderToc();
    const it = items[current];
    const { c, ci, m, mi } = it;
    const idx = stepIndex(m);
    const done = prog.done.has(m.id);
    view.innerHTML = `
      <p class="crumb">${en ? "Chapter " : "Bölüm "}${ci + 1} · ${c.title}${en ? " · Lesson " : " · Ders "}${mi + 1}/${c.missions.length}</p>
      <h2>${m.title}${done ? ` <span class="ok">${en ? "done" : "tamam"}</span>` : ""}</h2>
      <p class="why">${m.intro}</p>
      ${m.real ? `<details class="real"${ci === 0 ? " open" : ""}><summary>${en ? "On the original PC" : "Gerçek 5150'de"}</summary><p>${m.real}</p></details>` : ""}
      <ol class="steps">${m.steps.map((s, i) => {
        const st = done || i < idx ? "done" : i === idx ? "now" : "todo";
        return `<li data-state="${st}"><div>${s.t}</div>${st === "now" ? stepTools(s) : ""}</li>`;
      }).join("")}</ol>
      <div id="coach" class="coach" hidden></div>
      ${done ? recallHtml(m) : ""}
      ${chapterNotes(c)}
      <div class="nav"><button data-go="-1" ${current === 0 ? "disabled" : ""}>${en ? "← Previous" : "← Önceki"}</button>
      <button data-go="1" class="${done ? "primary-next" : ""}" ${current === items.length - 1 ? "disabled" : ""}>${done ? (en ? "Next lesson →" : "Sonraki ders →") : (en ? "Skip →" : "Atla →")}</button></div>`;
    wireTools(view, m);
    renderGuide();
  }

  // U2 (one-path guide): the step's one action. Typing steps type for you; steps on a 3D part get the toolbar
  // button that does the same thing (Kaan, 2026-12-11: "Next is always on, the asked action is suggested").
  const TOOL = { power: "#btn-power", monitorPower: "#btn-monitor", driveA: "#btn-diskA", diskA: "#btn-diskA", driveB: "#btn-diskB", diskB: "#btn-diskB" };
  function stepTools(s) {
    const tool = !s.cmd && TOOL[s.target];
    const label = tool ? (document.querySelector(tool)?.textContent || "").trim() : "";
    return `<div class="tools-row g-act">
      ${s.cmd ? `<button class="cmd big primary" data-type="${esc(s.cmd)}" title="${en ? "Type the command and press Enter" : "Komutu senin yerine yazar ve Enter'a basar"}">⌨ ${en ? "Type for me" : "Benim yerime yaz"}</button>` : ""}
      ${tool ? `<button class="big primary" data-tool="${tool}">${label}</button>` : ""}
      ${s.ack ? `<button class="ack big" data-ack>${s.ack}</button>` : ""}
    </div>`;
  }
  // after Back, wait for the learner to do something before a satisfied step auto-advances
  let hold = false;
  for (const ev of ["pointerdown", "keydown"]) document.addEventListener(ev, (e) => { if (!e.target.closest?.("[data-back]")) hold = false; }, true);

  function chapterNotes(c) {
    if (!c.quiz?.length) return "";
    return `<details class="chapter-notes"><summary>${en ? "Worked examples" : "Açıklamalı örnekler"}</summary>
      ${c.quiz.map(q=>`<p>${esc(q.q)}<br><b>${esc(q.opts[q.a])}</b> · ${esc(q.why)}</p>`).join("")}
      </details>`;
  }
  function recallHtml(m) {
    if (!m.recall) return "";
    return `<div class="recall"><b>${en ? "Summary" : "Özet"}</b><p>${m.recall.a}</p></div>`;
  }

  function wireTools(root, m) {
    root.querySelectorAll("[data-type]").forEach((b) => b.addEventListener("click", () => {
      if (!machine.on) { toast((en ? "Use the red switch to turn the PC on first." : "Önce bilgisayarı aç: kırmızı şalter")); onTarget("power", true); return; }
      const t = b.dataset.type + "\n";
      trackText(t);
      machine.typeText(t, 60);
    }));
    root.querySelectorAll("[data-tool]").forEach((b) => b.addEventListener("click", () => $(b.dataset.tool)?.click()));
    root.querySelectorAll("[data-skip]").forEach((b) => b.addEventListener("click", () => { skipped.add(m.id); stepTo(m, stepIndex(m) + 1); }));
    root.querySelectorAll("[data-back]").forEach((b) => b.addEventListener("click", () => {
      const i = stepIndex(m);
      hold = true; // a step already true must not jump straight forward again
      if (!prog.done.has(m.id) && i > 0) stepTo(m, i - 1);
      else go(current - 1);
    }));
    root.querySelectorAll("[data-redo]").forEach((b) => b.addEventListener("click", () => { skipped.delete(m.id); stepTo(m, 0); }));
    root.querySelectorAll("[data-ack]").forEach((b) => b.addEventListener("click", () => advance(m)));
    root.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => go(current + Number(b.dataset.go))));
  }

  // the one card the learner reads: what to do now, one button, details folded away
  function renderGuide() {
    const it = items[current];
    guide.hidden = false;
    {
      const { m } = it;
      const no = missionNo(m);
      const idx = stepIndex(m);
      const done = prog.done.has(m.id);
      const head = `<div class="g-head"><span class="g-tag">${en ? "Lesson" : "Ders"} ${no} / ${missionCount}</span><span class="g-title">${m.title}</span>
        <button class="g-list" data-panel title="${en ? "All lessons" : "Tüm dersler"}">☰</button></div>`;
      if (!done && idx >= m.steps.length) {
        guide.innerHTML = `${head}<div class="g-text">${en ? "You can replay the steps at any time." : "Dilediğinde bu adımlara geri dönebilirsin."}</div>
          <div class="tools-row"><button class="big" data-redo>${en ? "Restart lesson" : "Dersi baştan al"}</button></div>
          <div class="g-nav"><button data-back>${en ? "‹ Back" : "‹ Geri"}</button><button class="primary-next" data-go="1">${en ? "Next lesson ›" : "Sonraki ders ›"}</button></div>`;
      } else if (done) {
        guide.innerHTML = `${head}<div class="g-text g-done">✓ ${en ? "Lesson complete!" : "Bu dersi bitirdin!"}</div>
          ${recallHtml(m)}
          ${it.mi===it.c.missions.length-1 ? chapterNotes(it.c) : ""}
          <div class="g-nav"><button data-back>${en ? "‹ Back" : "‹ Geri"}</button><button class="big primary-next" data-go="1">${en ? "Next lesson ›" : "Sonraki ders ›"}</button></div>`;
      } else {
        const s = m.steps[idx];
        const dots = m.steps.map((_, i) => `<i class="${i < idx ? "d" : i === idx ? "n" : ""}"></i>`).join("");
        guide.innerHTML = `${head}<div class="g-steps" title="${en ? "Step " : "Adım "}${idx + 1} / ${m.steps.length}">${dots}</div>
          ${m.id==="parts"&&idx===0?`<p class="first-use">${purpose("ibmpc",lang)}</p>`:""}
          <div class="g-text">${s.t}</div>${stepTools(s)}
          <details class="g-why"><summary>${en ? "Why?" : "Neden?"}</summary><p>${m.intro}</p>${m.real ? `<p class="g-real"><b>${en ? "On the original PC" : "Gerçek 5150'de"}:</b> ${m.real}</p>` : ""}</details>
          <div class="g-nav"><button data-back ${current === 0 && idx === 0 ? "disabled" : ""}>${en ? "‹ Back" : "‹ Geri"}</button>${m.id==="parts"&&idx===0?`<a class="learn-parts" href="./parca.html?d=ibmpc&amp;lang=${lang}">${en?"Explore parts":"Parçaları tanı"}</a>`:""}<button data-skip title="${en ? "Skip this step" : "Bu adımı yapmadan geç"}">${en ? "Next ›" : "İleri ›"}</button></div>`;
      }
      const next = $(".desk-steps a:last-child");
      const forward = guide.querySelector('[data-go="1"]');
      if (current === items.length - 1 && next && forward) {
        const link = next.cloneNode(true);
        link.className = "big primary-next";
        link.title=link.textContent;
        link.textContent=en?"Next device →":"Sıradaki cihaz →";
        forward.replaceWith(link);
      }
      wireTools(guide, m);
    }
    guide.querySelectorAll("[data-panel]").forEach((b) => b.addEventListener("click", () => openPanel("icerik")));
  }
  const missionNo = (m) => items.filter((x) => x.type === "mission").findIndex((x) => x.m === m) + 1;

  function renderToc() {
    const toc = $("#tab-icerik");
    let html = "";
    let k = 0;
    CHAPTERS.forEach((c, ci) => {
      html += `<h3>${ci + 1}. ${c.title}</h3><ol>`;
      c.missions.forEach((m) => {
        const i = items.findIndex((x) => x.m === m);
        html += `<li><button data-jump="${i}" aria-current="${i === current}"><span class="mark">${prog.done.has(m.id) ? "✓" : ++k}</span>${m.title}</button></li>`;
        if (prog.done.has(m.id)) k++;
      });
      html += "</ol>" + chapterNotes(c);
    });
    toc.innerHTML = html;
    toc.querySelectorAll("[data-jump]").forEach((b) => b.addEventListener("click", () => { go(Number(b.dataset.jump)); showTab("ders"); }));
  }

  // ----- dictionary -----
  function renderDict() {
    const el = $("#tab-sozluk");
    el.innerHTML = `<p class="why">${en ? "Choose <b>Type</b> to enter an example, then press Enter yourself." : "Her komut, ne yaptığı ve bir örnek. <b>Yaz</b> örneği istemine yazar; Enter'a sen basarsın."}</p>` +
      DICTIONARY.map(([g, rows]) => `<h3>${g}</h3><dl class="dict">${rows.map(([k, d, ex]) =>
        `<dt><code>${esc(k)}</code></dt><dd>${d}${ex ? ` <button class="mini" data-ex="${esc(ex)}">${en ? "Type" : "Yaz"}</button>` : ""}</dd>`).join("")}</dl>`).join("");
    el.querySelectorAll("[data-ex]").forEach((b) => b.addEventListener("click", () => {
      if (!machine.on) { toast((en ? "Turn the PC on first." : "Önce bilgisayarı aç")); return; }
      trackText(b.dataset.ex);
      machine.typeText(b.dataset.ex, 50);
    }));
  }

  function showTab(name) {
    document.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-selected", b.dataset.tab === name));
    for (const t of ["ders", "icerik", "sozluk"]) $(`#tab-${t}`).hidden = t !== name;
  }
  document.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => showTab(b.dataset.tab)));

  // ----- progress -----
  // move inside a lesson without marking it done (Back / Next / redo)
  function stepTo(m, i) {
    prog.step[m.id] = Math.max(0, Math.min(m.steps.length, i));
    missionStart = Date.now();
    if (prog.step[m.id] < m.steps.length) startStep(m); else onTarget(null);
    save();
    render();
  }
  function advance(m) {
    const i = stepIndex(m) + 1;
    prog.step[m.id] = i;
    if (i >= m.steps.length && skipped.has(m.id)) {
      onTarget(null);
    } else if (i >= m.steps.length) {
      prog.done.add(m.id);
      toast(`✓ ${en ? "Lesson complete · " : "Ders tamam: "}${m.title}`);
      onTarget(null);
    } else {
      toast(`✓ ${en ? "Step " : "Adım "}${i}/${m.steps.length}`);
      startStep(m);
    }
    save();
    render();
  }

  // coach: new error lines that appear just after the learner pressed Enter
  let prevErr = new Set();
  function coach(lines) {
    const found = new Set();
    let msg = null;
    lines.forEach((l, row) => {
      for (const [re, text] of COACH) {
        if (re.test(l)) { const k = row + "|" + l; found.add(k); if (!prevErr.has(k) && Date.now() - lastEnter < 5000) msg = [l.trim(), text]; break; }
      }
    });
    prevErr = found;
    if (msg) {
      const html = `<b>${en ? "On screen" : "Ekranda:"}</b> <code>${esc(msg[0])}</code><br>${msg[1]}`;
      const box = $("#coach");
      if (box) { box.innerHTML = html; box.hidden = false; }
      $("#coach-bubble").innerHTML = html;
      $("#coach-bubble").hidden = false;
      clearTimeout(coach.h);
      coach.h = setTimeout(() => { $("#coach-bubble").hidden = true; }, 9000);
    }
  }

  function tick(lines) {
    coach(lines);
    const tb = guide.querySelector("[data-tool]"); // keep the step's button saying what it will do now
    if (tb) { const t = ($(tb.dataset.tool)?.textContent || "").trim(); if (t && tb.textContent !== t) tb.textContent = t; }
    const it = items[current];
    if (hold || it.type !== "mission" || prog.done.has(it.m.id)) return;
    const m = it.m;
    const ctx = ctxFor(lines);
    // several steps may already be satisfied (the learner ran ahead)
    for (let guard = 0; guard < m.steps.length; guard++) {
      if (prog.done.has(m.id)) break;
      const s = m.steps[stepIndex(m)];
      if (!s?.check) break;
      let ok = false;
      try { ok = s.check(ctx); } catch { ok = false; }
      if (!ok) break;
      advance(m);
    }
  }

  $("#btn-reset").addEventListener("click", () => {
    if (!confirm((en ? "Reset all course progress?" : "Tüm ders ilerlemesi silinsin mi?"))) return;
    skipped.clear(); prog.done.clear(); prog.step = {}; saved.quiz = {};
    go(0);
  });
  $("#coach-bubble").addEventListener("click", () => { $("#coach-bubble").hidden = true; });

  renderDict();
  showTab("ders");
  const url = new URL(location.href);
  const requested = items.findIndex(it => it.m?.id === url.searchParams.get("lesson"));
  if (requested >= 0) {
    current = requested;
    url.searchParams.delete("lesson");
    history.replaceState(null, "", url);
  }
  go(current);
  const stepNow = () => { const it = items[current]; return it.type === "mission" && !prog.done.has(it.m.id) ? it.m.steps[stepIndex(it.m)] : null; };
  return { track, trackText, tick, progress: prog, go, stepNow };
}
