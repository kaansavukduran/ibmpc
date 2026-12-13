// Adapter for an open mechanism on the museum desk. Its input is a discrete position.
// Q and the desk use the very same part builders and pose function.
import { THREE, tag } from "../kit3d.js";
import { lang } from "../i18n.js";

export const T = (tr, en) => lang === "en" ? en : tr;
export function mechanism({ model, input, output, min, max, increment, controls, read, onStep, pose, lessons, first, views }) {
  const q = model(lang);
  const state = { position: 0, turns: 0, ...read(0) };
  let manual = false;
  const fault = q.parts.find(p => p.id === output).without;
  const move = n => ({
    choices: controls, t: n.text, check: n.check, why: n.why, target: n.target, offOk: true,
    doIt: os => os.set(n.value),
  });
  return {
    mechanical: true, runsOpen: true, deskW: 120, deskD: 80, minDistance: 8, views,
    simNote: q.note, simNoteEn: q.note,
    build() {
      const root = new THREE.Group(), parts = {}, studyParts = {};
      for (const p of q.parts) {
        const obj = p.build();
        root.add(obj);
        studyParts[p.id]=obj;
        tag(obj, p.id === input ? { act: "turn" } : { part: p.id });
        if (p.id !== "base") parts[p.id] = obj;
      }
      let current = 0;
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const tick = dt => {
        const d = state.position - current;
        if (manual || reduced || Math.abs(d) < 0.0001) current = manual ? drive.value : state.position;
        else current += d * (1 - Math.exp(-5 * Math.max(0, dt)));
        pose(q, current);
      };
      // A drag is continuous, even on devices whose lessons use integer stops.
      const drive = { min, max, value:0,
        get current() { return current; },
        seek(os, value) {
          value = THREE.MathUtils.clamp(value,min,max);
          if (Math.round(value)!==state.position) os.set(value);
          manual=true;
          drive.value=value;
        },
        get manual(){return manual;},
      };
      tick(0);
      return { root, studyParts, parts, tick, drive, outFirst: q.outFirst, outDir: q.outDir };
    },
    createOS(ctx) {
      function set(value) {
        if (ctx.missing(output)) { ctx.toast(fault, 4200); return; }
        if (!Number.isFinite(value)) return;
        manual=false;
        const n = Math.min(max, Math.max(min, Math.round(value)));
        if (n !== state.position) state.turns++;
        Object.assign(state, { position: n }, read(n));
        onStep?.(n);
        ctx.setStatus(state.summary);
        ctx.redraw();
      }
      return { state, set, action(a) { if (a === "turn") set(state.position >= max ? min : state.position + increment); } };
    },
    panel: {
      label: "Mekanizma", labelEn: "Mechanism",
      mount(el, os, { close }) {
        el.innerHTML = `<header><b>${q.title}</b><button class="x" aria-label="${T("Kapat","Close")}">×</button></header>
          <output aria-live="polite"></output>
          <div class="cw-ctl">${controls.map(([label], i) => `<button data-n="${i}">${label}</button>`).join("")}</div>
          <p class="dim cw-note">${q.note}</p>`;
        el.querySelector(".x").onclick = close;
        el.querySelectorAll("[data-n]").forEach(b => {
          b.onclick = () => os.set(controls[Number(b.dataset.n)][1](state.position));
        });
      },
      update(el) {
        const out = el.querySelector("output");
        if (out.textContent !== state.report) out.textContent = state.report;
      },
    },
    tour: q.parts.map(p => ({
      part: p.id, direction:p.explode, name: p.name, t: p.plain, like: p.detail, out: p.id === output ? p.without : null,
    })),
    firstSteps: [move(first)],
    lessons: lessons.map(l => ({ title: l.title, steps: l.steps.map(move), recap: l.recap })),
  };
}
