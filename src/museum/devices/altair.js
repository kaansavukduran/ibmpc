// MITS Altair 8800 (1975): front panel lamps and switches driving a real Intel 8080 emulation.
import { THREE, M, mat, box, cyl, group, paint, tag } from "../kit3d.js";
import { mainboard, chipRow } from "../kits/retro3d.js";
import { dip } from "../kit3d.js";
import { I8080 } from "../kits/i8080.js";
import { tone } from "../kits/sound.js";
import { dis8080, gloss, hx } from "../kits/dis8080.js";
import { assemble } from "../kits/asm8080.js";
import { lang } from "../i18n.js";
const TT = (tr, en) => (lang === "en" ? en : tr);

// Example programs for the assembler. Comments are shown in the user's language.
const EXAMPLES = [
  { tr: "Toplama: 5 + 7", en: "Add: 5 + 7", src: (T) => `        ORG 0
        LDA 80h     ; ${T("80. adresteki sayıyı A'ya al", "A = byte at address 80")}
        MOV B,A     ; ${T("B'ye sakla", "keep it in B")}
        LDA 81h     ; ${T("ikinci sayı", "second number")}
        ADD B       ; A = A + B
        STA 82h     ; ${T("sonucu 82'ye yaz", "write the result to 82")}
        HLT
        ORG 80h
        DB 5, 7` },
  { tr: "Çarpma: 6 × 7 (döngü)", en: "Multiply: 6 × 7 (loop)", src: (T) => `        ORG 0
        MVI A,0     ; ${T("toplam = 0", "total = 0")}
        MVI B,6     ; ${T("eklenecek sayı", "number to add")}
        MVI C,7     ; ${T("kaç kez", "how many times")}
dongu:  ADD B       ; ${T("toplama B'yi ekle", "add B to the total")}
        DCR C       ; ${T("sayacı 1 azalt", "count down")}
        JNZ dongu   ; ${T("sıfır değilse başa dön", "loop until zero")}
        STA 82h     ; ${T("sonuç: 82. adres", "result at address 82")}
        HLT` },
  { tr: "Anahtarları oku (sonsuz döngü)", en: "Read the switches (endless loop)", src: (T) => `        ORG 0
oku:    IN 0FFh     ; ${T("üstteki 8 anahtarı (A15-A8) oku", "read the top 8 switches (A15-A8)")}
        STA 82h     ; ${T("belleğe yaz", "store it")}
        JMP oku     ; ${T("tekrar: STOP ile dur", "again: press STOP to end")}` },
];

// Programs: the adding example from the operator's manual style, and our own lamp chaser.
const ADD = [0x3a, 0x80, 0x00, 0x47, 0x3a, 0x81, 0x00, 0x80, 0x32, 0x82, 0x00, 0xc3, 0x00, 0x00];
const CHASE = [0x11, 0x01, 0x00, 0x01, 0x00, 0x30, 0x1a, 0x1a, 0x1a, 0x0b, 0x78, 0xb1, 0xc2, 0x06, 0x00,
  0xeb, 0x29, 0x7c, 0xb5, 0xc2, 0x19, 0x00, 0x21, 0x01, 0x00, 0xeb, 0xc3, 0x03, 0x00];

class AltairOS {
  constructor(ctx) {
    this.ctx = ctx;
    this.cpu = new I8080();
    this.sw = 0;
    this.running = false;
    this.addrCnt = new Float32Array(16);
    this.dataCnt = new Float32Array(8);
    this.acc = 0;
    this.lamps = { addr: new Float32Array(16), data: new Float32Array(8), run: 0, wait: 1, hlta: 0 };
    this.cpu.onAccess = (a, v) => {
      if (!this.running) return;
      for (let i = 0; i < 16; i++) if (a & (1 << i)) this.addrCnt[i]++;
      for (let i = 0; i < 8; i++) if (v & (1 << i)) this.dataCnt[i]++;
      this.acc++;
    };
    this.state = { reset: 0, examined: new Set(), examNext: 0, deposits: 0, ran: 0, stops: 0, steps: 0, chase: false, mem: this.cpu.mem, sw: 0, asmLoaded: 0, asmErrors: 0, asmOpen: false };
  }
  boot() {
    const m = this.cpu.mem;
    const lim = { "1k": 1024, "256": 256, "4k": 4096, "64k": 65536 }[this.ctx.swap?.("ram")] ?? 1024;
    this.cpu.limit = lim;
    for (let i = 0; i < 65536; i++) m[i] = i < lim ? (Math.random() * 256) | 0 : 0xff; // empty slots read FF
    this.cpu.reset();
    this.cpu.pc = (Math.random() * 65536) | 0;
    this.running = false;
    this.show();
    this.ctx.setStatus(TT("Açık · ışıklar rastgele: RESET'e bas", "On · random lights: press RESET"));
  }
  off() { this.running = false; this.lamps.addr.fill(0); this.lamps.data.fill(0); this.lamps.run = this.lamps.wait = this.lamps.hlta = 0; }
  show() {
    const a = this.cpu.pc, d = this.cpu.mem[a];
    for (let i = 0; i < 16; i++) this.lamps.addr[i] = (a >> i) & 1;
    for (let i = 0; i < 8; i++) this.lamps.data[i] = (d >> i) & 1;
    this.lamps.run = this.running ? 1 : 0;
    this.lamps.wait = this.running ? 0 : 1;
    this.lamps.hlta = this.cpu.halted ? 1 : 0;
  }
  action(id) {
    if (!this.ctx.on) { if (id.startsWith("sw:")) this.flip(id); return; }
    const c = this.cpu, s = this.state;
    if (id.startsWith("sw:")) return this.flip(id);
    tone(180, 0.02, { vol: 0.03 });
    if (this.running && id !== "stop" && id !== "reset" && id !== "clr") return;
    switch (id) {
      case "stop": if (this.running) { this.running = false; s.stops++; } break;
      case "run": if (!this.running) { this.running = true; c.halted = false; s.ran++; this.ctx.setStatus(TT("Açık · çalışıyor", "On · running")); } break;
      case "step": c.halted = false; c.step(); s.steps++; break;
      case "exam": c.pc = this.sw; s.examined.add(this.sw); break;
      case "examnext": c.pc = (c.pc + 1) & 0xffff; s.examNext++; s.examined.add(c.pc); break;
      case "dep": c.wr(c.pc, this.sw & 255); s.deposits++; break;
      case "depnext": c.pc = (c.pc + 1) & 0xffff; c.wr(c.pc, this.sw & 255); s.deposits++; break;
      case "reset": c.pc = 0; c.halted = false; s.reset++; this.running = false; this.ctx.setStatus(TT("Açık · durdu", "On · stopped")); break;
      case "clr": break;
    }
    if (!this.running) { this.show(); if (id !== "run") this.ctx.setStatus(TT("Açık · durdu", "On · stopped")); }
  }
  flip(id) {
    const i = Number(id.slice(3));
    this.sw ^= 1 << i;
    this.state.sw = this.sw;
    tone(240, 0.015, { vol: 0.02 });
  }
  setSwitches(v) { this.sw = v & 0xffff; this.state.sw = this.sw; }
  load(prog, at = 0) { prog.forEach((b, i) => this.cpu.wr(at + i, b)); }
  tick(dt) {
    const c = this.cpu;
    c.inValue = this.sw >> 8; // sense switches A15-A8
    if (!this.running) { this.show(); return; }
    this.addrCnt.fill(0); this.dataCnt.fill(0); this.acc = 0;
    let budget = Math.min(2e6 * dt, 80000);
    while (budget > 0 && !c.halted) budget -= c.step();
    if (c.halted) { this.running = false; this.show(); this.lamps.hlta = 1; this.ctx.setStatus(TT("Açık · HLT: işlemci durdu", "On · HLT: the CPU halted")); return; }
    const k = Math.max(1, this.acc);
    for (let i = 0; i < 16; i++) this.lamps.addr[i] = this.lamps.addr[i] * 0.5 + (this.addrCnt[i] / k) * 0.5;
    for (let i = 0; i < 8; i++) this.lamps.data[i] = this.lamps.data[i] * 0.5 + (this.dataCnt[i] / k) * 0.5;
    this.lamps.run = 1; this.lamps.wait = 0;
  }
}

// ---------- 3D ----------
const PW = 42, PH = 14; // panel size in cm
const ax = (i) => 17.5 - i * 2.2 - Math.floor(i / 3) * 0.25; // x for bit i (A15 at left)

function panelTexture() {
  return paint(2048, 683, (g, w, h) => {
    const sx = w / PW, sy = h / PH;
    const X = (x) => (x + PW / 2) * sx, Y = (y) => (PH / 2 - y) * sy;
    g.fillStyle = "#1b1e26"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#2c56a8"; g.fillRect(0, 0, w, Y(5.2));
    g.fillStyle = "#e9eef8"; g.font = `italic 800 ${1.5 * sy}px Arial`; g.textBaseline = "middle";
    g.fillText("ALTAIR 8800", X(-20), Y(6.05));
    g.font = `600 ${0.6 * sy}px Arial`;
    g.fillText("COMPUTER", X(-5.6), Y(6.0));
    g.textAlign = "center";
    g.font = `600 ${0.42 * sy}px Arial`;
    const st = ["INTE", "PROT", "MEMR", "INP", "M1", "OUT", "HLTA", "STACK", "WO", "INT"];
    st.forEach((t, i) => g.fillText(t, X(-19 + i * 1.6), Y(4.95)));
    g.fillText("WAIT", X(-20), Y(1.2)); g.fillText("HLDA", X(-18.6), Y(1.2));
    for (let i = 0; i < 8; i++) g.fillText(`D${i}`, X(ax(i)), Y(4.95));
    for (let i = 0; i < 16; i++) g.fillText(`A${i}`, X(ax(i)), Y(1.2));
    // octal grouping lines under the switch row
    g.strokeStyle = "#e9eef8"; g.lineWidth = 3;
    for (let i = 0; i < 16; i += 3) { g.beginPath(); g.moveTo(X(ax(Math.min(15, i + 2)) - 0.9), Y(-2.95)); g.lineTo(X(ax(i) + 0.9), Y(-2.95)); g.stroke(); }
    g.fillText("SENSE SW.", X(ax(11.5)), Y(-3.4)); g.fillText("DATA", X(ax(3.5)), Y(-3.4));
    const ctl = [["STOP", "RUN"], ["SINGLE", "STEP"], ["EXAMINE", "EX. NEXT"], ["DEPOSIT", "DEP. NEXT"], ["RESET", "CLR"], ["PROTECT", "UNPROT."], ["AUX", "AUX"]];
    ctl.forEach(([u, d], i) => { const x = -9 + i * 3.6; g.fillText(u, X(x), Y(-4.35)); g.fillText(d, X(x), Y(-6.85)); });
    g.fillText("OFF", X(-18.5), Y(-4.35)); g.fillText("ON", X(-18.5), Y(-6.85));
  });
}

function lamp(x, y, parent) {
  const m = new THREE.MeshStandardMaterial({ color: 0x3a0a08, roughness: 0.3, emissive: 0xff2a10, emissiveIntensity: 0 });
  const l = cyl(0.26, 0.5, m, 14, x, y, 0.25);
  l.rotation.x = Math.PI / 2;
  parent.add(l);
  return m;
}

function toggle(x, y, parent, act, momentary = false) {
  const g = group();
  g.add(cyl(0.45, 0.4, M.steel, 16, 0, 0, 0.2));
  g.children[0].rotation.x = Math.PI / 2;
  const lever = group(cyl(0.14, 1.6, mat(0xd8dde2, 0.25, 0.85), 10, 0, 0.8, 0));
  lever.position.z = 0.4;
  g.add(lever);
  g.position.set(x, y, 0);
  parent.add(g);
  if (momentary) {
    const up = box(1.4, 1.5, 1.6, new THREE.MeshBasicMaterial({ visible: false }), 0, 0.9, 0.8, 0);
    const dn = box(1.4, 1.5, 1.6, new THREE.MeshBasicMaterial({ visible: false }), 0, -0.9, 0.8, 0);
    up.userData.act = act[0]; dn.userData.act = act[1];
    g.add(up, dn);
  } else tag(g, { act });
  lever.rotation.x = momentary ? -0.0 : 0.5;
  return lever;
}

function build() {
  const root = new THREE.Group();
  const parts = {};
  const cover = mat(0x4a6890, 0.45, 0.35);
  const al = group();
  al.position.set(0, 0, 4);
  // bottom chassis
  al.add(box(43, 1, 45, mat(0x6d7378, 0.45, 0.5), 0, 0.5, 0, 0.3));
  al.add(box(43, 15.9, 0.6, mat(0x6d7378, 0.45, 0.5), 0, 8.95, -22.2, 0.2)); // from the chassis floor up to the lid's underside
  for (const f of [-1, 1]) for (const z of [-1, 1]) al.add(box(2, 1, 2, M.rubber, f * 18, -0.4, z * 18, 0.3));
  // front panel
  const panel = group();
  panel.add(box(PW + 1, PH + 3, 0.6, mat(0x15171c, 0.5), 0, 0, -0.3, 0.2));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshStandardMaterial({ map: panelTexture(), roughness: 0.55 }));
  face.position.z = 0.01;
  panel.add(face);
  panel.position.set(0, 9.5, 22.5);
  al.add(panel);
  // lamps
  const L = { addr: [], data: [], st: [] };
  for (let i = 0; i < 16; i++) L.addr[i] = lamp(ax(i), 2.0, panel);
  for (let i = 0; i < 8; i++) L.data[i] = lamp(ax(i), 4.2, panel);
  for (let i = 0; i < 10; i++) L.st[i] = lamp(-19 + i * 1.6, 4.2, panel);
  L.wait = lamp(-20, 2.0, panel); L.hlda = lamp(-18.6, 2.0, panel);
  // switches
  const levers = [];
  for (let i = 0; i < 16; i++) levers[i] = toggle(ax(i), -1.5, panel, `sw:${i}`);
  const CTL = [["stop", "run"], ["step", "step"], ["exam", "examnext"], ["dep", "depnext"], ["reset", "clr"], ["prot", "unprot"], ["aux", "aux"]];
  const ctlLevers = CTL.map((a, i) => toggle(-9 + i * 3.6, -5.6, panel, a, true));
  const power = toggle(-18.5, -5.6, panel, "power");
  tag(power.parent, { action: "power" });
  // the lid (cover) lifts at the back
  const lid = group();
  const lidBox = box(43.4, 0.6, 43.6, cover, 0, 0, -0.2, 0.3); // ends just behind the front panel
  lid.add(lidBox, box(0.6, 16, 43.6, cover, 21.7, -8, -0.2, 0.2), box(0.6, 16, 43.6, cover, -21.7, -8, -0.2, 0.2));
  lid.position.set(0, 0, 22);
  tag(lidBox, { action: "lid" });
  const lidPivot = group(lid);
  lidPivot.position.set(0, 17.2, -22);
  al.add(lidPivot);
  // inside: backplane with S-100 cards, power supply
  const inner = group();
  inner.add(box(30, 0.3, 12, M.pcb, -2, 1.3, -4, 0.05)); // backplane (the power supply stands to its right)
  const card = (name, label, x) => {
    const c = group(box(0.25, 13, 25, mat(0x2a6b46, 0.55), 0, 6.5, 0, 0.05));
    const chip = dip(40, label); chip.rotation.z = Math.PI / 2; chip.position.set(0.3, 7, 2); c.add(chip);
    c.add(box(0.3, 0.6, 22, M.gold, 0, 0.3, 0, 0.02));
    c.position.set(x, 2.45, -4); // the gold fingers rest on top of its bus slot
    tag(c, { part: name }); parts[name] = c; inner.add(c);
  };
  card("cpu", "8080", -15 + 6 * 1.6);
  card("ram", "1K RAM", -15 + 8 * 1.6);
  card("fp", "PANEL", -15 + 10 * 1.6);
  const psu = group(box(8, 9, 8, mat(0x555a60, 0.5, 0.6), 0, 4.5, 0, 0.3), cyl(2.2, 7, mat(0x2a4a8a, 0.4), 20, 0, 4.5, 6));
  psu.children[1].rotation.x = Math.PI / 2;
  psu.position.set(17.3, 1, -8);
  tag(psu, { part: "psu" }); parts.psu = psu;
  inner.add(psu);
  const slots = group(...Array.from({ length: 18 }, (_, i) => box(0.5, 1, 12, mat(0x222222, 0.6), -15 + i * 1.6, 1.95, -4, 0.05)));
  tag(slots, { part: "bus" }); parts.bus = slots;
  inner.add(slots);
  al.add(inner);
  root.add(al);

  const swRest = (on) => (on ? -0.5 : 0.5);
  return {
    root, parts, power: power.parent,
    // the U-shaped cover is lifted straight up until its sides clear the front panel (they sit right behind it), then
    // tipped back to show the inside: tipping it in place would push its sides through the panel
    lid: (p) => { const c = (x) => Math.max(0, Math.min(1, x)); lidPivot.position.y = 17.2 + c(p / 0.5) * 18; lidPivot.rotation.x = -c((p - 0.5) / 0.5) * 1.4; },
    // the bus slots come out only after the cards standing in them
    outFirst: { bus: ["cpu", "ram", "fp"] },
    tick: (dt, now, P) => {
      const os = dev._os;
      if (!os) return;
      for (let i = 0; i < 16; i++) levers[i].rotation.x += (swRest((os.sw >> i) & 1) - levers[i].rotation.x) * 0.4;
      power.rotation.x += ((P.on ? 0.5 : -0.5) - power.rotation.x) * 0.4;
      const on = P.on && P.booted;
      const set = (m, v) => { m.emissiveIntensity = on ? v * 2.4 : 0; };
      if (on) os.tick(dt);
      for (let i = 0; i < 16; i++) set(L.addr[i], os.lamps.addr[i]);
      for (let i = 0; i < 8; i++) set(L.data[i], os.lamps.data[i]);
      set(L.wait, os.lamps.wait);
      set(L.hlda, 0);
      [0, 0, os.lamps.run, 0, os.lamps.run, 0, os.lamps.hlta, 0, os.lamps.run, 0].forEach((v, i) => set(L.st[i], v));
      ctlLevers.forEach((l) => (l.rotation.x *= 0.7));
    },
    pressCtl: (i, dir) => { ctlLevers[i].rotation.x = dir * 0.6; },
  };
}


// ---------- CPU window: live 8080 registers, memory and disassembly ----------
const cpuPanel = {
  label: "CPU penceresi", labelEn: "CPU window",
  mount(el, os, { lang, close }) {
    const en = lang === "en", T = (tr, e) => (en ? e : tr);
    el.innerHTML = `<header><b>Intel 8080 · ${T("işlemcinin içi", "inside the CPU")}</b><button class="x" data-close aria-label="${T("Kapat", "Close")}">×</button></header>
      <p class="cw-off dim">${T("Cihaz kapalı: önce aç.", "The machine is off: switch it on first.")}</p>
      <div class="cw-regs"></div>
      <div class="cw-next"></div>
      <ol class="cw-dis"></ol>
      <p class="cw-h">${T("Bellek (16'lık)", "Memory (hex)")}</p>
      <div class="cw-mem"></div>
      <div class="cw-ctl">
        <button data-a="step" class="primary">${T("Tek komut", "Step")}</button>
        <button data-a="run">${T("Çalıştır", "Run")}</button>
        <button data-a="stop">${T("Durdur", "Stop")}</button>
        <button data-a="reset">RESET</button>
      </div>
      <details class="cw-asm"${os.state.asmOpen ? " open" : ""}><summary>${T("Kendi programın: assembly", "Your own program: assembly")}</summary>
        <div class="cw-row"><select aria-label="${T("Örnek", "Example")}">${EXAMPLES.map((x, i) => `<option value="${i}">${T(x.tr, x.en)}</option>`).join("")}</select>
          <button data-ex>${T("Örneği koy", "Use example")}</button></div>
        <textarea spellcheck="false" wrap="off" rows="9" aria-label="${T("Assembly kodu", "Assembly code")}"></textarea>
        <div class="cw-row"><button data-asm class="primary">${T("Derle ve yükle", "Assemble and load")}</button><span class="cw-msg dim"></span></div>
      </details>
      <p class="dim cw-note">${T("Değişen yazmaçlar camgöbeği yanar. Bayraklar: S işaret, Z sıfır, AC yarım elde, P eşlik, CY elde.",
        "Changed registers light up cyan. Flags: S sign, Z zero, AC aux carry, P parity, CY carry.")}</p>`;
    el.addEventListener("click", (e) => {
      if (e.target.closest("[data-close]")) return close();
      if (e.target.closest("[data-ex]")) { el.querySelector("textarea").value = EXAMPLES[+el.querySelector("select").value].src(T); return; }
      if (e.target.closest("[data-asm]")) { os.assemble(el.querySelector("textarea").value); cpuPanel.update(el, os, { lang, on: true }); return; }
      const b = e.target.closest("[data-a]");
      if (b) { os.action(b.dataset.a); cpuPanel.update(el, os, { lang, on: true }); }
    });
    el._en = en;
    el.querySelector("textarea").value = EXAMPLES[1].src(T);
    el.querySelector("select").value = "1";
    el.querySelector("details").addEventListener("toggle", (e) => { os.state.asmOpen = e.target.open; });
    os._cw = { el, T };
  },
  snap: (c) => ({ A: c.a, B: c.b, C: c.c, D: c.d, E: c.e, H: c.h, L: c.l, PC: c.pc, SP: c.sp, S: c.fs, Z: c.fz, AC: c.fac, P: c.fp, CY: c.fcy }),
  update(el, os, { on }) {
    const c = os.cpu, en = el._en;
    el.classList.toggle("is-off", !on);
    if (!on) return;
    const v = cpuPanel.snap(c);
    if (el._shown && Object.keys(v).some((k) => v[k] !== el._shown[k])) el._snap = el._shown;
    const old = el._snap || v;
    const cell = (k, w) => `<span class="${!os.running && old[k] !== v[k] ? "chg" : ""}"><i>${k}</i>${w ? hx(v[k], w) : v[k]}</span>`;
    el.querySelector(".cw-regs").innerHTML =
      `<div>${["A", "B", "C", "D", "E", "H", "L"].map((k) => cell(k, 2)).join("")}</div>` +
      `<div>${cell("PC", 4)}${cell("SP", 4)}</div>` +
      `<div class="fl">${["S", "Z", "AC", "P", "CY"].map((k) => cell(k, 0)).join("")}</div>`;
    const cur = dis8080(c.mem, c.pc);
    const bytes = (a, n) => Array.from({ length: n }, (_, i) => hx(c.mem[(a + i) & 0xffff], 2)).join(" ");
    el.querySelector(".cw-next").innerHTML = os.running
      ? `<b>${en ? "Running" : "Çalışıyor"}</b> · ${en ? "about 500,000 instructions a second" : "saniyede yaklaşık 500.000 komut"}`
      : c.halted ? `<b>HLT</b> · ${en ? "the CPU has stopped" : "işlemci durdu"}`
      : `${en ? "Next" : "Sıradaki"}: <code>${hx(c.pc, 4)}  ${bytes(c.pc, cur.len)}</code> <b>${cur.text}</b><br><span class="dim">${gloss(cur.text, en)}</span>`;
    let a = c.pc, rows = "";
    for (let i = 0; i < 6; i++) {
      const d = dis8080(c.mem, a);
      rows += `<li class="${i === 0 ? "pc" : ""}"><code>${hx(a, 4)}</code> <code class="dim">${bytes(a, d.len).padEnd(8)}</code> ${d.text}</li>`;
      a = (a + d.len) & 0xffff;
    }
    el.querySelector(".cw-dis").innerHTML = rows;
    const base = Math.max(0, (c.pc & 0xfff0) - 16) & 0xffff;
    const show = [base, base + 16, base + 32];
    if (!show.includes(0x80)) show.push(0x80); // the data area of the lesson programs
    el.querySelector(".cw-mem").innerHTML = show.map((r) => `<div><code class="dim">${hx(r & 0xffff, 4)}</code> ${
      Array.from({ length: 16 }, (_, i) => { const ad = (r + i) & 0xffff; const inCur = ad >= c.pc && ad < c.pc + cur.len;
        return `<code class="${ad === c.pc ? "pc" : inCur ? "op" : ""}">${hx(c.mem[ad], 2)}</code>`; }).join("")}</div>`).join("");
    el._shown = v;
  },
};

const CTL_INDEX = { stop: [0, 1], run: [0, -1], step: [1, 1], exam: [2, 1], examnext: [2, -1], dep: [3, 1], depnext: [3, -1], reset: [4, 1], clr: [4, -1] };

const dev = {
  noScreen: true,
  panel: cpuPanel,
  build: () => { const b = build(); dev._b = b; return b; },
  createOS: (ctx) => {
    const os = new AltairOS(ctx);
    const orig = os.action.bind(os);
    os.action = (id) => { const c = CTL_INDEX[id]; if (c) dev._b?.pressCtl(c[0], c[1]); orig(id); };
    os.assemble = (src) => {
      const cw = os._cw, en = cw?.el._en, T = cw ? cw.T : (tr) => tr;
      if (cw) cw.el.querySelector("textarea").value = src;
      const r = assemble(src, en);
      const out = cw?.el.querySelector(".cw-msg");
      if (r.errors.length) {
        if (out) out.textContent = r.errors.slice(0, 3).map((x) => `${T("satır", "line")} ${x.n}: ${x.e}`).join(" · ");
        os.state.asmErrors++;
        return r;
      }
      os.running = false;
      let lost = 0;
      for (const [a, b] of r.bytes) { if (a < os.cpu.limit) os.cpu.mem[a] = b; else lost++; }
      if (lost && out) { out.textContent = T(`${lost} bayt takılı belleğin dışında kaldı (${os.cpu.limit} bayt RAM): oraya yazılamaz.`, `${lost} bytes fall outside the installed memory (${os.cpu.limit} bytes of RAM): they cannot be written.`); os.state.asmErrors++; return r; }
      os.cpu.pc = r.org; os.cpu.halted = false;
      os.state.asmLoaded++;
      os.show();
      if (out) out.textContent = T(`${r.size} bayt yüklendi, PC = ${hx(r.org, 4)}h. Tek komut ya da Çalıştır.`, `${r.size} bytes loaded, PC = ${hx(r.org, 4)}h. Step or Run.`);
      return r;
    };
    dev._os = os;
    return os;
  },
  runsOpen: false,
  simNote: "Gerçek emülasyon: içeride gerçek bir Intel 8080 işlemcisi taklit edilir. Işıklar, gerçek paneldeki gibi işlemcinin bellek yoluna bağlıdır.",
  views: {
    genel: { pos: [36, 46, 92], target: [0, 9, 10] },
    panel: { pos: [0, 12, 52], target: [0, 9.5, 20] },
    ic: { pos: [0, 52, 32], target: [0, 4, 0] },
  },
  tourDir: [0.25, 1, 0.5],
  spotBase: [-44, 34],
  tour: [
    { part: "cpu", name: "İşlemci kartı: Intel 8080", t: "2 MHz. Saniyede yaklaşık yarım milyon komut. Kart, arkadaki ortak yola (S-100) takılır.", like: "Aşçı.", out: "İşlemci kartı yok: ışıklar yanar ama hiçbir şey çalışmaz.", effect: "dead" },
    { part: "ram", name: "Bellek kartı (1 KB)", t: "Altair yalnızca 256 bayt bellekle satılırdı. Bu kart 1 KB ekler.", like: "Çalışma masası.", out: "Bellek kartı yok: programını yazacak yer yok.", effect: "dead",
      swap: [
        { id: "1k", name: "1 KB kart", t: "Adres 0000-03FF arası bellek. Üstündeki adresler boş: EXAMINE orada FF (11111111) gösterir." },
        { id: "256", name: "256 bayt (1975 temel kit)", t: "Altair'in kutudan çıktığı hâl. Adres 0100 ve sonrası boş: DEPOSIT ile yazdığın bayt kaybolur, ışıklar FF gösterir." },
        { id: "4k", name: "4 KB kart", t: "MITS'in 4K kartı. Altair BASIC'in 4K sürümü tam bu kadar belleğe sığacak şekilde yazılmıştı." },
        { id: "64k", name: "64 KB (dolu S-100 yolu)", t: "8080'in görebildiği en büyük bellek: 65536 adresin hepsi dolu. 16 tane 4K kart demekti: binlerce dolar." },
      ] },
    { part: "fp", name: "Ön panel kartı", t: "Anahtarları ve ışıkları işlemcinin yoluna bağlar. Klavye ve ekran yerine bu var.", like: "Pilot kokpiti.", out: "Panel kartı yok: anahtarlar hiçbir şey yapmaz.", effect: "dead" },
    { part: "bus", name: "S-100 yolu (18 yuva)", t: "Tüm kartların aynı 100 hatta bağlandığı ortak yol. Sonradan yüzlerce firma bu yola kart üretti: ilk 'standart'.", like: "Ortak koridor." },
    { part: "psu", name: "Güç kaynağı", t: "Büyük trafo ve kondansatörler. Elektriği kartların kullandığı 8 ve 16 volta çevirir.", like: "Evin elektrik panosu.", out: "Güç kaynağı yok: hiçbir şey çalışmaz.", effect: "dead" },
  ],
  firstSteps: [
    { t: "Açma anahtarı panelin <b>sol altında</b> (OFF/ON). Ona ya da <b>Aç</b>'a bas.", target: "power", check: (S) => S.on },
    { t: "Işıklar rastgele: bellek açılışta karışık değerlerle doludur. <b>RESET</b> anahtarına bas (sağdan üçüncü, yukarı).", target: "act:reset", check: (S) => S.reset >= 1, doIt: (os) => os.action("reset"),
      why: "RESET işlemcinin adres sayacını 0 yapar. Adres ışıkları (A15-A0) hepsi söner." },
  ],
  lessons: [
    { title: "Belleğe bak: EXAMINE", steps: [
      { t: "Alttaki 16 anahtar bir <b>adres</b> yazar: aşağı = 0, yukarı = 1. Hepsi aşağıyken <b>EXAMINE</b>'e bas.", target: "act:exam", check: (S) => S.examined.has(0), doIt: (os) => { os.setSwitches(0); os.action("exam"); },
        why: "Veri ışıkları (D7-D0) o adresteki baytı ikili sayı olarak gösterir. Yanan ışık 1, sönük ışık 0." },
      { t: "<b>EXAMINE NEXT</b> ile bir sonraki adrese geç. İki kez bas.", target: "act:examnext", check: (S) => S.examNext >= 2, doIt: (os) => { os.action("examnext"); os.action("examnext"); } },
      { t: "Sağdaki ilk anahtarı (<b>A0</b>) yukarı kaldır, adres 1 olur. Sonra <b>EXAMINE</b>.", target: "act:sw:0", check: (S) => S.examined.has(1) && (S.sw & 1) === 1, doIt: (os) => { os.setSwitches(1); os.action("exam"); } },
      { t: "A0'ı geri indir.", target: "act:sw:0", check: (S) => (S.sw & 1) === 0, doIt: (os) => os.setSwitches(0) },
    ] },
    { title: "Bayt yaz: DEPOSIT", steps: [
      { t: "<b>RESET</b>'e bas: adres 0'a dön.", target: "act:reset", check: (S) => S.reset >= 2, doIt: (os) => os.action("reset") },
      { t: "İlk komut <b>3A</b> (LDA: bellekten oku). İkilik: 00111010. A5, A4, A3 ve A1'i yukarı kaldır, sonra <b>DEPOSIT</b>.",
        target: "act:dep", check: (S) => S.mem[0] === 0x3a, doIt: (os) => { os.action("reset"); os.setSwitches(0x3a); os.action("dep"); },
        why: "Her komut bir sayıdır. 8080'de 3A 'şu adresteki baytı A yazmacına al' demek." },
      { t: "Programın kalanını tek tek girmek çok uzun. <b>⚡ Benim yerime yap</b> ile 13 baytı yaz. (İstersen DEPOSIT NEXT ile sen gir.)",
        check: (S) => [0x3a, 0x80, 0x00, 0x47, 0x3a, 0x81, 0x00, 0x80, 0x32, 0x82, 0x00].every((b, i) => S.mem[i] === b),
        doIt: (os) => { os.load(ADD); os.action("reset"); }, why: "Program: 80. adresteki sayıyı al, 81. adresteki ile topla, sonucu 82. adrese yaz, başa dön." },
      { t: "Toplanacak sayılar: adres 80'e <b>5</b>, 81'e <b>7</b> yaz.", check: (S) => S.mem[0x80] === 5 && S.mem[0x81] === 7,
        doIt: (os) => { os.setSwitches(0x80); os.action("exam"); os.setSwitches(5); os.action("dep"); os.setSwitches(7); os.action("depnext"); os.setSwitches(0); os.action("reset"); } },
    ] },
    { title: "Çalıştır ve sonucu oku", steps: [
      { t: "<b>RESET</b>, sonra <b>RUN</b> (STOP/RUN anahtarını aşağı).", target: "act:run", check: (S) => S.ran >= 1, doIt: (os) => { os.action("reset"); os.action("run"); } },
      { t: "Işıklar titreşiyor: işlemci saniyede yüz binlerce kez çalışıyor. <b>STOP</b>'a bas.", target: "act:stop", check: (S) => S.stops >= 1, doIt: (os) => os.action("stop") },
      { t: "Sonucu oku: adres <b>82</b>'yi (10000010) gir ve <b>EXAMINE</b>. Veri ışıkları 00001100 = <b>12</b> göstermeli.",
        target: "act:exam", check: (S) => S.examined.has(0x82) && S.mem[0x82] === 12, doIt: (os) => { os.setSwitches(0x82); os.action("exam"); },
        why: "5 + 7 = 12. İkilik 1100: 8 + 4. Ekran yok, sonucu ışıklardan okursun." },
    ] },
    { title: "CPU penceresi: işlemcinin içi", steps: [
      { t: "Üst çubuktaki <b>CPU penceresi</b> düğmesine bas. Gerçek Altair'de bu pencere yoktu: içeriyi yalnız ışıklardan tahmin ederdin.", check: (S) => S.panelOpen,
        doIt: () => document.getElementById("btn-panel")?.click() },
      { t: "<b>⚡ Benim yerime yap</b>: toplama programını ve 5, 7 sayılarını yükle, adresi 0'a al.",
        check: (S, os) => os.cpu.mem[0] === 0x3a && os.cpu.mem[0x80] === 5 && os.cpu.mem[0x81] === 7 && os.cpu.pc === 0 && !os.running,
        doIt: (os) => { os.action("stop"); os.load(ADD); os.cpu.mem[0x80] = 5; os.cpu.mem[0x81] = 7; os.action("reset"); },
        why: "Pencerede ▶ işaretli satır sıradaki komut: LDA 0080h. Bellek tablosunda yeşil kutu PC'nin (program sayacı) gösterdiği bayt." },
      { t: "Pencerede <b>Tek komut</b>'a bas. LDA çalışır: <b>A</b> yazmacı 05 olur, PC 3 ilerler.", check: (S, os) => os.cpu.a === 5 && os.cpu.pc === 3,
        doIt: (os) => os.action("step"), why: "LDA üç bayttır: komut kodu 3A ve adres 80 00. Adres ters sırayla yazılır (önce düşük bayt): 8080 'little-endian' bir işlemcidir." },
      { t: "<b>Tek komut</b>'a 3 kez daha bas: MOV B,A; LDA 0081h; ADD B. Sonunda A = <b>0C</b> (12).", check: (S, os) => os.cpu.a === 12 && os.cpu.pc === 8,
        doIt: (os) => { while (os.cpu.pc < 8) os.action("step"); },
        why: "Yazmaçlar işlemcinin içindeki minik kutulardır; bellekten çok daha hızlıdır. Toplama yalnız A'da yapılır, o yüzden adı 'akümülatör'." },
      { t: "Bir kez daha: <b>STA 0082h</b> sonucu belleğe yazar. Bellek tablosunda 0080 satırında 05 07 0C'yi gör.", check: (S, os) => os.cpu.mem[0x82] === 12 && os.cpu.pc === 11,
        doIt: (os) => os.action("step"), why: "Hesap işlemcide yapılır, sonuç belleğe geri yazılır. Bugünkü işlemciler de aynı döngüyü yapar: oku, işle, yaz." },
    ], recap: "Işıkların arkasında yazmaçlar, program sayacı ve bayraklar var. Her komut bir sayıdır; işlemci onu okur, çalıştırır, sıradakine geçer." },
    { title: "Kendi programını yaz: assembly", steps: [
      { t: "<b>CPU penceresi</b>'ni aç ve alttaki <b>Kendi programın: assembly</b> bölümünü aç.", check: (S) => S.asmOpen,
        doIt: () => { const b = document.getElementById("devpanel"); if (b?.hidden) document.getElementById("btn-panel")?.click(); const d = b?.querySelector(".cw-asm"); if (d) d.open = true; },
        why: "Ön panelde her baytı anahtarlarla tek tek girmek yerine komutları adlarıyla yazarsın: MVI, ADD, JNZ. Bunları sayılara çeviren programa 'assembler' denir. 1975'te Altair sahipleri bunu çoğu zaman kâğıt üstünde, elle yapardı." },
      { t: "Kutuda çarpma programı hazır: 6'yı 7 kez toplar. <b>Derle ve yükle</b>'ye bas.", check: (S) => S.asmLoaded >= 1,
        doIt: (os) => os.assemble(EXAMPLES[1].src(os._cw?.T || ((tr) => tr))),
        why: "8080'de çarpma komutu yok. Çarpma, toplamanın döngüyle tekrarıdır: DCR C sayacı azaltır, JNZ sıfır olmadıkça geri atlar." },
      { t: "<b>Çalıştır</b>'a bas. Program HLT'de durur; 82. adreste <b>2A</b> (42) olmalı.", check: (S, os) => os.cpu.halted && os.cpu.mem[0x82] === 42,
        doIt: (os) => os.action("run"), why: "2A on altılık (hex) sayıdır: 2 × 16 + 10 = 42. Panelde de görebilirsin: adres 82'yi EXAMINE et." },
      { t: "Şimdi sen değiştir: <code>MVI C,7</code> satırını <code>MVI C,9</code> yap, yeniden derle ve çalıştır. Sonuç <b>36</b> (54) olur.",
        check: (S, os) => os.cpu.halted && os.cpu.mem[0x82] === 54,
        doIt: (os) => { os.assemble(EXAMPLES[1].src(os._cw?.T || ((tr) => tr)).replace("MVI C,7", "MVI C,9")); os.action("run"); },
        why: "6 × 9 = 54 = 36h. Programı değiştirmek artık bir satır yazmak; ön panelde aynı değişiklik için doğru adresi bulup 8 anahtarı kurman gerekirdi." },
    ], recap: "Assembly, makine kodunun okunabilir hâlidir: her satır bir komuttur ve assembler onu bayta çevirir. Döngü, karşılaştırma ve atlama ile işlemci 'akıllı' görünen her şeyi yapar." },
    { title: "Işık yürüten program", steps: [
      { t: "<b>⚡ Benim yerime yap</b>: ışık yürüten programı belleğe yükle.", check: (S) => S.mem[0] === 0x11 && S.mem[0x1c] === 0x00 && S.mem[0x1a] === 0xc3, doIt: (os) => { os.load(CHASE); os.action("reset"); } },
      { t: "<b>RUN</b>'a bas ve adres ışıklarını izle: bir ışık soldan sağa kayar.", target: "act:run", check: (S, os) => os.running, doIt: (os) => os.action("run"), why: "Program aynı adresi çok sık okur; o adresin ışığı parlak yanar. Adresi her seferinde iki katına çıkarır, ışık kayar." },
      { t: "<b>STOP</b>.", target: "act:stop", check: (S, os) => !os.running, doIt: (os) => os.action("stop") },
      { t: "<b>RESET</b>, sonra <b>SINGLE STEP</b>'e 5 kez bas: her basışta tek komut çalışır, adres ışıkları ilerler.", target: "act:step", check: (S) => S.steps >= 5, doIt: (os) => { os.action("reset"); for (let i = 0; i < 5; i++) os.action("step"); } },
    ] },
  ],
};
export default dev;
