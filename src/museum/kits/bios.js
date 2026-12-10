// BIOS power-on self test and setup screens for PCs, from the 1980s text BIOS to graphical UEFI.
import { tone } from "./sound.js";
import { lang } from "../i18n.js";

/** Boot device options. ok = the operating system is found there. */
export const BOOT_OLD = [
  { label: "A:, C:", ok: true },
  { label: "C:, A:", ok: true },
  { label: "Yalnız A: (disket)", ok: false },
];
export const BOOT_CD = [
  { label: "Disket, Sabit disk, CD-ROM", ok: true },
  { label: "Sabit disk, CD-ROM, Disket", ok: true },
  { label: "CD-ROM, Disket", ok: false },
];
export const BOOT_UEFI = [
  { label: "Windows Boot Manager", ok: true },
  { label: "USB bellek", ok: false },
  { label: "Ağdan önyükleme (PXE)", ok: false },
];

import { pcFont } from "./pcfont.js";
const FONT = (px) => pcFont(px);

/**
 * cfg.post: { style: "text" | "uefi", vendor, cpu, memKB, lines[], setupKey, setupKeyName, boot: BOOT_*, modern }
 * parts: { ram, video, disk, kbd } part names; missing(name) tells if removed.
 */
export class Bios {
  constructor(ctx, cfg) {
    this.ctx = ctx;
    this.cfg = cfg;
    this.boot = cfg.boot || BOOT_OLD;
    const saved = ctx.store.get("bios", {});
    this.set = { boot: 0, fast: false, numlock: true, secure: true, vt: true, ...saved };
    this.sel = 0;
  }
  get items() {
    const it = [
      { k: "date", label: "Tarih / saat", val: () => new Date().toLocaleString(lang === "en" ? "en-US" : "tr-TR") },
      { k: "boot", label: "Önyükleme sırası", val: () => this.boot[this.set.boot].label, cycle: () => (this.set.boot = (this.set.boot + 1) % this.boot.length) },
      { k: "fast", label: "Hızlı açılış (bellek testini atla)", val: () => (this.set.fast ? "Açık" : "Kapalı"), cycle: () => (this.set.fast = !this.set.fast) },
      { k: "numlock", label: "Açılışta Num Lock", val: () => (this.set.numlock ? "Açık" : "Kapalı"), cycle: () => (this.set.numlock = !this.set.numlock) },
    ];
    if (this.cfg.modern) {
      it.push({ k: "secure", label: "Güvenli önyükleme (Secure Boot)", val: () => (this.set.secure ? "Açık" : "Kapalı"), cycle: () => (this.set.secure = !this.set.secure) });
      it.push({ k: "vt", label: "Sanallaştırma desteği", val: () => (this.set.vt ? "Açık" : "Kapalı"), cycle: () => (this.set.vt = !this.set.vt) });
    }
    it.push({ k: "save", label: "Kaydet ve çık (F10)", act: "save" });
    it.push({ k: "quit", label: "Kaydetmeden çık (Esc)", act: "quit" });
    return it;
  }
  /** The config with the part lab's swaps applied: { memKB, cpu, disk: [from, to] } per chosen option. */
  get eff() {
    const c = { ...this.cfg, lines: [...(this.cfg.lines || [])] };
    for (const [part, opts] of Object.entries(this.cfg.swapOpts || {})) {
      const o = opts.find((x) => x.id === this.ctx.swap?.(part));
      if (!o || o === opts[0]) continue;
      if (o.memKB) c.memKB = o.memKB;
      if (o.cpu) c.cpu = o.cpu;
      if (o.disk) c.lines = c.lines.map((l) => (l.includes(o.disk[0]) ? l.replace(o.disk[0], o.disk[1]) : l));
    }
    return c;
  }
  /** Lines of the POST screen at time t (ms since power on). Returns { lines, done, wait } */
  post(t) {
    const c = this.eff, miss = this.ctx.missing;
    const L = [];
    const step = c.style === "uefi" ? 0 : 1;
    L.push(...(c.header || []));
    L.push("");
    if (c.cpu) L.push(c.cpu);
    const fast = this.set.fast;
    const kb = c.memKB || 640;
    // counting more memory takes longer (as on real machines), less memory is quicker
    const memMs = fast ? 0 : 1500 * Math.min(2.2, Math.max(0.5, Math.sqrt(kb / (this.cfg.memKB || kb))));
    const shown = Math.max(0, Math.min(kb, Math.floor((t / Math.max(1, memMs)) * kb)));
    L.push(`Bellek testi : ${fast ? kb : shown}K ${fast || t >= memMs ? "Tamam" : ""}`);
    if (t < memMs) return { lines: L, done: false };
    L.push("");
    for (const l of c.lines || []) L.push(l);
    if (step && c.setupKeyName) L.push("", `Kurulum (SETUP) için ${c.setupKeyName} tuşuna basın`);
    if (c.kbd && miss(c.kbd)) { L.push("", "Klavye hatası ya da klavye takılı değil", "Devam etmek için F1'e basın"); return { lines: L, done: false, stuck: "kbd" }; }
    return { lines: L, done: t > memMs + (fast ? 600 : 1800) };
  }
  bootOk() {
    const c = this.cfg;
    if (c.disk && this.ctx.missing(c.disk)) return false;
    return this.boot[this.set.boot].ok;
  }
  failText() {
    return this.cfg.modern
      ? ["Önyüklenebilir aygıt bulunamadı.", "", "Bir önyükleme aygıtı takın ya da BIOS kurulumundan", "önyükleme sırasını düzeltin. Yeniden denemek için Enter."]
      : ["DISK BOOT FAILURE, INSERT SYSTEM DISK AND PRESS ENTER", "", "(Sistem diski bulunamadı. Önyükleme sırasını kontrol edin.)"];
  }
  /** beep code when a vital part is missing: returns description or null */
  fatal() {
    const c = this.cfg, miss = this.ctx.missing;
    if (c.ram && miss(c.ram)) return { beep: [[0.5, 0.3], [0.5, 0.3], [0.5, 0.3]], why: "Bellek yok: BIOS uzun bip sesleriyle uyarır, ekran gelmez." };
    if (c.video && miss(c.video)) return { beep: [[0.6, 0.2], [0.15, 0.1], [0.15, 0.1]], why: "Ekran kartı yok: 1 uzun 2 kısa bip, ekran gelmez." };
    return null;
  }
  playBeep(seq) {
    let t = 0;
    for (const [d, gap] of seq) { setTimeout(() => tone(880, d, { type: "square", vol: 0.12 }), t * 1000); t += d + gap; }
  }
  draw(g, W, H, phase, t, postInfo) {
    if (this.cfg.style === "uefi") return this.drawUefi(g, W, H, phase, t, postInfo);
    g.fillStyle = phase === "setup" ? "#0000aa" : "#000";
    g.fillRect(0, 0, W, H);
    const fs = Math.floor(H / 26);
    g.font = FONT(fs);
    g.textBaseline = "top";
    if (phase === "setup") return this.drawSetupText(g, W, H, fs);
    g.fillStyle = "#c0c0c0";
    const lines = phase === "fail" ? this.failText() : postInfo.lines;
    lines.forEach((l, i) => g.fillText(l, fs * 0.8, fs * (1 + i)));
    if (this.cfg.badge && phase !== "fail") {
      g.fillStyle = "#3a6ea5";
      g.font = `bold ${fs * 1.5}px Arial`;
      g.fillText(this.cfg.badge, W - fs * 12, fs);
    }
  }
  drawSetupText(g, W, H, fs) {
    const c = this.cfg;
    g.fillStyle = "#00aaaa"; g.fillRect(0, 0, W, fs * 1.6);
    g.fillStyle = "#000"; g.textAlign = "center";
    g.fillText(`${c.vendorSetup || "CMOS KURULUM PROGRAMI"}`, W / 2, fs * 0.3);
    g.textAlign = "left";
    const its = this.items;
    its.forEach((it, i) => {
      const y = fs * (3 + i * 1.6);
      if (i === this.sel) { g.fillStyle = "#aa0000"; g.fillRect(fs, y - 2, W - fs * 2, fs * 1.3); }
      g.fillStyle = i === this.sel ? "#ffff55" : "#ffffff";
      g.fillText(it.label, fs * 1.5, y);
      if (it.val) { g.fillStyle = i === this.sel ? "#ffffff" : "#ffff55"; g.fillText(it.val(), W * 0.55, y); }
    });
    g.fillStyle = "#00aaaa"; g.fillRect(0, H - fs * 3.2, W, fs * 3.2);
    g.fillStyle = "#000";
    g.fillText("↑↓: seç   Enter: değiştir   F10: kaydet ve çık   Esc: çık", fs, H - fs * 2.8);
    g.fillText("Önyükleme sırası: bilgisayar işletim sistemini hangi diskte arayacak?", fs, H - fs * 1.6);
    this.rowGeom = { y0: fs * 3, step: fs * 1.6, h: fs * 1.3 };
  }
  drawUefi(g, W, H, phase, t, postInfo) {
    const fs = Math.floor(H / 30);
    g.textBaseline = "top";
    if (phase !== "setup") {
      g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
      if (phase === "fail") {
        g.fillStyle = "#ddd"; g.font = `${fs}px Arial`;
        this.failText().forEach((l, i) => g.fillText(l, W * 0.15, H * 0.35 + i * fs * 1.5));
        return;
      }
      // maker splash: a plain wordmark, then the boot spinner
      g.fillStyle = "#e8e8e8"; g.font = `600 ${fs * 2.4}px Arial`; g.textAlign = "center";
      g.fillText(this.cfg.badge || "UEFI", W / 2, H * 0.38);
      g.font = `${fs * 0.8}px Arial`; g.fillStyle = "#888";
      if (this.cfg.setupKeyName) g.fillText(`Kurulum için ${this.cfg.setupKeyName}`, W / 2, H * 0.9);
      g.textAlign = "left";
      return;
    }
    // graphical setup
    const grd = g.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, "#101a2c"); grd.addColorStop(1, "#1c2f4f");
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    g.fillStyle = "#e9f0ff"; g.font = `600 ${fs * 1.2}px Arial`;
    g.fillText(`${this.cfg.vendorSetup || "UEFI Kurulumu"}`, fs * 1.5, fs);
    g.font = `${fs * 0.8}px Arial`; g.fillStyle = "#9fb4d8";
    const e = this.eff;
    g.fillText(e.cpu || "", fs * 1.5, fs * 2.6);
    g.fillText(`Bellek: ${(e.memKB / 1048576).toFixed(0)} GB`, fs * 1.5, fs * 3.6);
    const its = this.items;
    its.forEach((it, i) => {
      const y = fs * (6 + i * 2.2);
      g.fillStyle = i === this.sel ? "#2f6fd6" : "rgba(255,255,255,0.06)";
      roundRect(g, fs * 1.5, y - fs * 0.4, W - fs * 3, fs * 1.8, fs * 0.4); g.fill();
      g.fillStyle = "#fff"; g.font = `${fs}px Arial`;
      g.fillText(it.label, fs * 2.2, y);
      if (it.val) { g.textAlign = "right"; g.fillText(it.val(), W - fs * 2.2, y); g.textAlign = "left"; }
    });
    g.fillStyle = "#9fb4d8"; g.font = `${fs * 0.8}px Arial`;
    g.fillText("Fare ya da ↑↓ ile seç, Enter/tık ile değiştir, F10 kaydet ve çık", fs * 1.5, H - fs * 1.8);
    this.rowGeom = { y0: fs * 5.6, step: fs * 2.2, h: fs * 1.8 };
  }
  /** returns "save" | "quit" | null */
  setupKey(k) {
    const its = this.items;
    if (k.key === "ArrowUp") this.sel = (this.sel + its.length - 1) % its.length;
    else if (k.key === "ArrowDown") this.sel = (this.sel + 1) % its.length;
    else if (k.key === "F10") return this.finish("save");
    else if (k.key === "Escape") return this.finish("quit");
    else if (k.key === "Enter" || k.key === " " || k.key === "+" || k.key === "-" || k.key === "PageUp" || k.key === "PageDown") return this.activate(its[this.sel]);
    return null;
  }
  activate(it) {
    if (it.act) return this.finish(it.act);
    if (it.cycle) { it.cycle(); this.changed = true; tone(1200, 0.03, { vol: 0.05 }); }
    return null;
  }
  finish(a) {
    if (a === "save") this.ctx.store.set("bios", this.set);
    else this.set = { boot: 0, fast: false, numlock: true, secure: true, vt: true, ...this.ctx.store.get("bios", {}) };
    return a;
  }
  setupPointer(x, y) {
    const rg = this.rowGeom;
    if (!rg) return null;
    const i = Math.floor((y - rg.y0 + rg.step * 0.2) / rg.step);
    const its = this.items;
    if (i < 0 || i >= its.length) return null;
    if (this.sel === i || its[i].act) { this.sel = i; return this.activate(its[i]); }
    this.sel = i;
    return null;
  }
}

export function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
