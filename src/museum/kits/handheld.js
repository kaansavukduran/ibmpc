// Pocket and tablet operating systems: monochrome pen PDAs, early smartphones and modern touch screens.
// One home screen + app model, themed per era. Every app draws itself; taps, drags and keys are routed here.
import { tone } from "./sound.js";
import { roundRect } from "./bios.js";
import { wrap } from "./desktop.js";
import { lang } from "../i18n.js";
const LOC = () => (lang === "en" ? "en-US" : "tr-TR");

export const H_NAMES = {
  phone: "Telefon", notes: "Notlar", calc: "Hesap", contacts: "Rehber", calendar: "Takvim", photos: "Fotoğraflar",
  settings: "Ayarlar", clock: "Saat", sketch: "Çizim", snake: "Yılan", messages: "Mesajlar", browser: "Web", mail: "E-posta",
  market: "Uygulama mağazası", camera: "Kamera", music: "Müzik",
};
const ICON_COL = { phone: "#34c759", notes: "#ffcc00", calc: "#555", contacts: "#8e8e93", calendar: "#ff3b30", photos: "#ff9500", settings: "#8e8e93", clock: "#111", sketch: "#5856d6", snake: "#2e7d32", messages: "#30d158", browser: "#0a84ff", mail: "#1e88e5", market: "#7cb342", camera: "#444", music: "#ff2d55" };

const CONTACTS = [["Ayşe Yılmaz", "0532 111 22 33"], ["Mehmet Kaya", "0505 444 55 66"], ["Müze Danışma", "0212 000 00 00"], ["Zeynep Demir", "0544 777 88 99"]];

/**
 * cfg: { lw, lh, mono, bg, fg, accent, font, fs, lock: "slide" | "button" | null, status: true, dock: [...],
 *        apps: [...], home: "grid" | "list", cols, iconSize, keyboard: "screen" | "hw", boot: (g, w, h, p) => {}, bootMs,
 *        wall: css, names, stylus, title, extraApps }
 */
export function handheldOS(ctx, cfg) {
  const PAD = cfg.pad || null, LW = cfg.lw, LH = cfg.lh - (PAD ? PAD.h : 0), SC = ctx.W / LW, g = ctx.g;
  const names = { ...H_NAMES, ...(cfg.names || {}) };
  const mono = !!cfg.mono;
  const FG = cfg.fg || (mono ? "#1d2a1d" : "#fff"), BG = cfg.bg || (mono ? "#9fb08f" : "#000");
  const font = cfg.font || "-apple-system, 'Helvetica Neue', Arial, sans-serif";
  const fs = cfg.fs || Math.round(LW / 22);
  const state = { started: false, unlocked: false, opened: [], saved: false, called: null, drew: false, calc: null, typed: "", home: 0, score: 0, wall: false, msgs: 0 };
  let padDown = false, phase = "off", t0 = 0, app = null, appName = null, drag = null, kbShift = false, lockX = 0;
  let wall = ctx.store.get("wall", 0);
  const top = cfg.status === false ? 0 : Math.round(fs * 1.6);
  const kbH = cfg.keyboard === "screen" ? Math.round(LH * (LW > LH ? 0.42 : 0.33)) : 0;

  const C = mono ? { panel: BG, ink: FG, sel: FG, selFg: BG, soft: BG, line: FG } : { panel: "#1c1c1e", ink: "#fff", sel: cfg.accent || "#0a84ff", selFg: "#fff", soft: "#2c2c2e", line: "#3a3a3c" };
  if (cfg.light) Object.assign(C, { panel: "#f2f2f7", ink: "#000", soft: "#fff", line: "#d1d1d6" });

  // ---------- helpers ----------
  const T = (s, x, y, o = {}) => { g.font = `${o.b ? "600 " : ""}${o.size || fs}px ${font}`; g.fillStyle = o.c || C.ink; g.textAlign = o.a || "left"; g.textBaseline = o.base || "middle"; g.fillText(s, x, y); g.textAlign = "left"; };
  const R = (x, y, w, h, c, r = 0) => { g.fillStyle = c; if (r) { roundRect(g, x, y, w, h, r); g.fill(); } else g.fillRect(x, y, w, h); };
  const appArea = () => ({ x: 0, y: top, w: LW, h: LH - top - (app?.kb ? kbH : 0) });
  function header(title, back = true) {
    const h = Math.round(fs * 2.2);
    R(0, top, LW, h, mono ? BG : C.panel);
    if (mono) R(0, top + h - 1, LW, 1, FG);
    T(title, LW / 2, top + h / 2, { b: true, a: "center" });
    if (back) T(mono ? "◀" : "‹ Geri", 8, top + h / 2, { c: mono ? FG : C.sel });
    return h;
  }
  const hitBack = (x, y) => y < top + fs * 2.2 && y > top && x < LW * 0.3;

  // ---------- on-screen keyboard ----------
  const KROWS = [["q", "w", "e", "r", "t", "y", "u", "ı", "o", "p"], ["a", "s", "d", "f", "g", "h", "j", "k", "l"], ["⇧", "z", "x", "c", "v", "b", "n", "m", "⌫"], ["123", " ", "↵"]];
  function drawKb() {
    const y0 = LH - kbH;
    R(0, y0, LW, kbH, mono ? BG : cfg.light ? "#d1d3d9" : "#2b2b2d");
    if (mono) R(0, y0, LW, 1, FG);
    const kh = (kbH - 10) / 4;
    KROWS.forEach((row, r) => {
      const units = row.map((k) => (k === " " ? 5 : k.length > 1 ? 1.5 : 1));
      const total = 10;
      let x = (LW - (units.reduce((a, b) => a + b, 0) / total) * LW) / 2;
      row.forEach((k, i) => {
        const w = (units[i] / total) * LW;
        R(x + 2, y0 + 5 + r * kh + 2, w - 4, kh - 4, mono ? BG : cfg.light ? "#fff" : "#5a5a5e", mono ? 0 : 5);
        if (mono) { g.strokeStyle = FG; g.strokeRect(x + 2.5, y0 + 5 + r * kh + 2.5, w - 5, kh - 5); }
        T(k === " " ? "boşluk" : kbShift && k.length === 1 ? k.toLocaleUpperCase("tr") : k, x + w / 2, y0 + 5 + r * kh + kh / 2, { a: "center", c: mono ? FG : cfg.light ? "#000" : "#fff", size: Math.min(fs, kh * 0.5) });
        x += w;
      });
    });
  }
  function kbHit(x, y) {
    const y0 = LH - kbH, kh = (kbH - 10) / 4, r = Math.floor((y - y0 - 5) / kh), row = KROWS[r];
    if (!row) return null;
    const units = row.map((k) => (k === " " ? 5 : k.length > 1 ? 1.5 : 1));
    let xx = (LW - (units.reduce((a, b) => a + b, 0) / 10) * LW) / 2;
    for (let i = 0; i < row.length; i++) { const w = (units[i] / 10) * LW; if (x >= xx && x < xx + w) return row[i]; xx += w; }
    return null;
  }
  function kbPress(k) {
    tone(1800, 0.01, { vol: 0.02 });
    if (k === "⇧") { kbShift = !kbShift; return; }
    if (k === "123") return;
    const key = k === "⌫" ? "Backspace" : k === "↵" ? "Enter" : kbShift ? k.toLocaleUpperCase("tr") : k;
    kbShift = false;
    app?.key?.({ key });
  }

  // ---------- apps ----------
  const textApp = (title, storeKey) => () => {
    let text = ctx.store.get(storeKey, "");
    return {
      kb: true,
      draw() {
        const h = header(names[title] || title);
        T("Kaydet", LW - 8, top + h / 2, { a: "right", c: mono ? FG : C.sel });
        const a = appArea();
        R(0, top + h, LW, a.h - h, mono ? BG : cfg.light ? "#fff" : "#1c1c1e");
        if (!mono && !cfg.light) { R(0, top + h, LW, a.h - h, "#fdf6c3"); }
        g.font = `${fs}px ${font}`;
        const ink = mono ? FG : "#222";
        const lines = wrap(g, text + (Math.floor(performance.now() / 500) % 2 ? "|" : " "), LW - 20);
        const vis = Math.floor((a.h - h - 10) / (fs * 1.3));
        lines.slice(-vis).forEach((l, i) => T(l, 10, top + h + 8 + i * fs * 1.3 + fs * 0.6, { c: ink }));
      },
      tap(x, y) {
        if (y < top + fs * 2.2 && x > LW * 0.7) { ctx.store.set(storeKey, text); state.saved = true; ctx.toast("Kaydedildi"); tone(1320, 0.05, { vol: 0.04 }); }
      },
      key(k) {
        if (k.key === "Backspace") text = text.slice(0, -1);
        else if (k.key === "Enter") text += "\n";
        else if (k.key.length === 1) { text += k.key; state.typed += k.key; }
        else return false;
        return true;
      },
    };
  };
  const APPS = {
    notes: textApp("notes", "not"),
    mail: textApp("mail", "eposta"),
    sketch: () => {
      const cv = document.createElement("canvas"); cv.width = LW; cv.height = LH;
      const pg = cv.getContext("2d");
      let last = null;
      return {
        draw() {
          const h = header(names.sketch);
          T("Sil", LW - 8, top + h / 2, { a: "right", c: mono ? FG : C.sel });
          R(0, top + h, LW, LH - top - h, mono ? BG : "#fff");
          g.drawImage(cv, 0, 0, LW, LH);
        },
        tap(x, y) { if (y < top + fs * 2.2 && x > LW * 0.7) pg.clearRect(0, 0, LW, LH); last = [x, y]; },
        move(x, y) {
          if (!last || y < top + fs * 2.4) return;
          pg.strokeStyle = mono ? FG : cfg.inkColor || "#1d1d1f"; pg.lineWidth = cfg.stylus ? 1.8 : 3; pg.lineCap = "round";
          pg.beginPath(); pg.moveTo(...last); pg.lineTo(x, y); pg.stroke(); last = [x, y]; state.drew = true;
        },
        up() { last = null; },
      };
    },
    calc: () => {
      let disp = "0", acc = null, op = null, fresh = true;
      const keys = ["7", "8", "9", "÷", "4", "5", "6", "×", "1", "2", "3", "−", "0", ".", "=", "+", "C"];
      const press = (k) => {
        if (/[0-9.]/.test(k)) { disp = fresh ? k : disp + k; fresh = false; return; }
        if (k === "C") { disp = "0"; acc = null; op = null; fresh = true; return; }
        const v = parseFloat(disp);
        if (op && acc != null && !fresh) { const r = op === "+" ? acc + v : op === "−" ? acc - v : op === "×" ? acc * v : acc / v; disp = Number.isFinite(r) ? String(parseFloat(r.toPrecision(10))) : "Hata"; }
        acc = parseFloat(disp); op = k === "=" ? null : k; fresh = true;
        if (k === "=") state.calc = disp;
      };
      const grid = () => { const y0 = top + LH * 0.3, cw = LW / 4, chh = (LH - y0 - 4) / 5; return { y0, cw, chh }; };
      return {
        draw() {
          R(0, top, LW, LH - top, mono ? BG : "#000");
          T(disp.slice(-12), LW - 12, top + LH * 0.18, { a: "right", size: fs * 2.4, c: mono ? FG : "#fff" });
          const { y0, cw, chh } = grid();
          keys.forEach((k, i) => {
            const x = (i % 4) * cw, y = y0 + Math.floor(i / 4) * chh;
            if (mono) { g.strokeStyle = FG; g.strokeRect(x + 3.5, y + 3.5, cw - 7, chh - 7); }
            else R(x + 4, y + 4, cw - 8, chh - 8, i % 4 === 3 ? "#ff9f0a" : k === "C" ? "#a5a5a5" : "#333", Math.min(cw, chh) / 2 - 4);
            T(k, x + cw / 2, y + chh / 2, { a: "center", size: fs * 1.4, c: mono ? FG : k === "C" ? "#000" : "#fff" });
          });
        },
        tap(x, y) { const { y0, cw, chh } = grid(); if (y < y0) return; const i = Math.floor(x / cw) + Math.floor((y - y0) / chh) * 4; if (keys[i]) { press(keys[i]); tone(1500, 0.01, { vol: 0.02 }); } },
        key(k) { const m = { "*": "×", "/": "÷", "-": "−", Enter: "=", Escape: "C" }[k.key] || k.key; if (keys.includes(m)) { press(m); return true; } return false; },
        press,
      };
    },
    phone: () => {
      let num = "", calling = 0;
      const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];
      const grid = () => { const y0 = top + LH * 0.25, cw = LW / 3, chh = (LH - y0 - LH * 0.13) / 4; return { y0, cw, chh }; };
      return {
        draw() {
          R(0, top, LW, LH - top, mono ? BG : "#000");
          if (calling) {
            const s = Math.floor((performance.now() - calling) / 1000);
            T(num || "Numara", LW / 2, top + LH * 0.2, { a: "center", size: fs * 1.6, c: mono ? FG : "#fff" });
            T(s < 3 ? "aranıyor..." : `bağlandı 0:${String(s - 3).padStart(2, "0")}`, LW / 2, top + LH * 0.28, { a: "center", c: mono ? FG : "#aaa" });
            R(LW / 2 - LW * 0.13, LH * 0.78, LW * 0.26, LW * 0.26 * (mono ? 0.5 : 1), mono ? FG : "#ff3b30", mono ? 0 : LW * 0.13);
            T("Kapat", LW / 2, LH * 0.78 + LW * 0.13 * (mono ? 0.5 : 1), { a: "center", c: mono ? BG : "#fff" });
            if (s === 3 && !state.connected) { state.connected = true; }
            return;
          }
          T(num || " ", LW / 2, top + LH * 0.14, { a: "center", size: fs * 1.8, c: mono ? FG : "#fff" });
          const { y0, cw, chh } = grid();
          keys.forEach((k, i) => {
            const x = (i % 3) * cw, y = y0 + Math.floor(i / 3) * chh;
            if (mono) { g.strokeStyle = FG; g.strokeRect(x + 4.5, y + 4.5, cw - 9, chh - 9); }
            else { g.fillStyle = "#333"; g.beginPath(); g.arc(x + cw / 2, y + chh / 2, Math.min(cw, chh) * 0.42, 0, 7); g.fill(); }
            T(k, x + cw / 2, y + chh / 2, { a: "center", size: fs * 1.5, c: mono ? FG : "#fff" });
          });
          R(LW / 2 - LW * 0.16, LH - LH * 0.12, LW * 0.32, LH * 0.09, mono ? FG : "#34c759", mono ? 0 : LH * 0.045);
          T("Ara", LW / 2, LH - LH * 0.075, { a: "center", c: mono ? BG : "#fff", b: true });
        },
        tap(x, y) {
          if (calling) { if (y > LH * 0.7) { calling = 0; tone(480, 0.2); state.hungUp = true; } return; }
          if (y > LH - LH * 0.13) { if (num) { calling = performance.now(); state.called = num; [440, 480].forEach((f) => tone(f, 1.2, { vol: 0.03 })); } return; }
          const { y0, cw, chh } = grid();
          if (y < y0) { num = num.slice(0, -1); return; }
          const i = Math.floor(x / cw) + Math.floor((y - y0) / chh) * 3;
          if (keys[i]) { num += keys[i]; tone(697 + i * 40, 0.08, { vol: 0.04 }); }
        },
        key(k) { if (/^[0-9*#]$/.test(k.key)) { num += k.key; return true; } if (k.key === "Backspace") { num = num.slice(0, -1); return true; } if (k.key === "Enter") { this.tap(LW / 2, LH - 4); return true; } return false; },
        dial(n) { num = n; calling = performance.now(); state.called = n; },
      };
    },
    contacts: () => ({
      draw() {
        const h = header(names.contacts);
        R(0, top + h, LW, LH - top - h, mono ? BG : C.panel);
        CONTACTS.forEach(([n, p], i) => {
          const y = top + h + i * fs * 3;
          T(n, 12, y + fs * 1.0, { b: true });
          T(p, 12, y + fs * 2.1, { c: mono ? FG : "#8e8e93", size: fs * 0.85 });
          R(12, y + fs * 3 - 1, LW - 24, 1, C.line);
        });
        T("Bir kişiye dokun: aranır", LW / 2, LH - fs, { a: "center", c: mono ? FG : "#8e8e93", size: fs * 0.8 });
      },
      tap(x, y) {
        const i = Math.floor((y - top - fs * 2.2) / (fs * 3));
        if (CONTACTS[i] && APPS.phone) { open("phone"); app.dial(CONTACTS[i][1]); }
      },
    }),
    calendar: () => ({
      draw() {
        const h = header(names.calendar);
        R(0, top + h, LW, LH - top - h, mono ? BG : C.panel);
        const d = new Date(), y = d.getFullYear(), m = d.getMonth();
        T(d.toLocaleDateString(LOC(), { month: "long", year: "numeric" }), LW / 2, top + h + fs * 1.2, { a: "center", b: true });
        const first = (new Date(y, m, 1).getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate(), cw = LW / 7, y0 = top + h + fs * 3;
        (lang === "en" ? ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"] : ["Pt", "Sa", "Ça", "Pe", "Cu", "Ct", "Pz"]).forEach((n, i) => T(n, i * cw + cw / 2, y0, { a: "center", size: fs * 0.8, c: mono ? FG : "#8e8e93" }));
        for (let k = 1; k <= days; k++) {
          const i = first + k - 1, x = (i % 7) * cw, yy = y0 + fs * 1.6 + Math.floor(i / 7) * fs * 2;
          if (k === d.getDate()) { g.fillStyle = mono ? FG : "#ff3b30"; g.beginPath(); g.arc(x + cw / 2, yy, fs * 0.85, 0, 7); g.fill(); }
          T(String(k), x + cw / 2, yy, { a: "center", c: k === d.getDate() ? (mono ? BG : "#fff") : C.ink });
        }
        state.calendar = true;
      },
    }),
    clock: () => ({
      draw() {
        R(0, top, LW, LH - top, mono ? BG : "#000");
        const d = new Date(), cx = LW / 2, cy = top + (LH - top) * 0.42, r = Math.min(LW, LH) * 0.32;
        g.strokeStyle = mono ? FG : "#fff"; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke();
        for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.beginPath(); g.moveTo(cx + Math.sin(a) * r * 0.88, cy - Math.cos(a) * r * 0.88); g.lineTo(cx + Math.sin(a) * r, cy - Math.cos(a) * r); g.stroke(); }
        const hand = (a, l, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(a) * l, cy - Math.cos(a) * l); g.stroke(); };
        hand(((d.getHours() % 12) + d.getMinutes() / 60) / 12 * Math.PI * 2, r * 0.5, 4, mono ? FG : "#fff");
        hand(d.getMinutes() / 60 * Math.PI * 2, r * 0.75, 3, mono ? FG : "#fff");
        hand(d.getSeconds() / 60 * Math.PI * 2, r * 0.85, 1, mono ? FG : "#ff9f0a");
        T(d.toLocaleTimeString(LOC()), cx, top + (LH - top) * 0.82, { a: "center", size: fs * 1.6, c: mono ? FG : "#fff" });
      },
    }),
    photos: () => {
      const pics = [["#ff9a8b", "#ff6a88"], ["#a1c4fd", "#c2e9fb"], ["#84fab0", "#8fd3f4"], ["#fbc2eb", "#a6c1ee"], ["#fddb92", "#d1fdff"], ["#f6d365", "#fda085"], ["#89f7fe", "#66a6ff"], ["#e0c3fc", "#8ec5fc"], ["#43e97b", "#38f9d7"]];
      let big = -1;
      return {
        draw() {
          const h = header(names.photos, true);
          R(0, top + h, LW, LH - top - h, "#000");
          const cols = LW > 500 ? 4 : 3, s = LW / cols;
          const paint = (i, x, y, w, hh) => { const gr = g.createLinearGradient(x, y, x + w, y + hh); gr.addColorStop(0, pics[i][0]); gr.addColorStop(1, pics[i][1]); g.fillStyle = gr; g.fillRect(x, y, w, hh); g.fillStyle = "rgba(255,255,255,0.5)"; g.beginPath(); g.arc(x + w * 0.7, y + hh * 0.3, Math.min(w, hh) * 0.12, 0, 7); g.fill(); g.fillStyle = "rgba(0,0,0,0.25)"; g.beginPath(); g.moveTo(x, y + hh); g.lineTo(x + w * 0.35, y + hh * 0.55); g.lineTo(x + w * 0.6, y + hh * 0.8); g.lineTo(x + w * 0.8, y + hh * 0.6); g.lineTo(x + w, y + hh); g.fill(); };
          if (big >= 0) { paint(big, 0, top + h, LW, LH - top - h); return; }
          pics.forEach((_, i) => paint(i, (i % cols) * s + 1, top + h + Math.floor(i / cols) * s + 1, s - 2, s - 2));
        },
        tap(x, y) { if (big >= 0) { big = -1; return; } const cols = LW > 500 ? 4 : 3, s = LW / cols, i = Math.floor(x / s) + Math.floor((y - top - fs * 2.2) / s) * cols; if (i >= 0 && i < pics.length) { big = i; state.photo = true; } },
        pinch() {},
      };
    },
    settings: () => ({
      draw() {
        const h = header(names.settings);
        R(0, top + h, LW, LH - top - h, mono ? BG : C.panel);
        T("Duvar kâğıdı (dokun):", 12, top + h + fs * 1.4, { b: true });
        (cfg.walls || ["#1f3b73"]).forEach((w, i) => {
          const s = (LW - 24 - 3 * 8) / 4, x = 12 + i * (s + 8), y = top + h + fs * 2.6;
          wallFill(w, x, y, s, s * 1.6);
          if (i === wall) { g.strokeStyle = C.sel; g.lineWidth = 3; g.strokeRect(x, y, s, s * 1.6); g.lineWidth = 1; }
        });
        (cfg.settingsInfo || []).forEach((l, i) => T(l, 12, top + h + fs * 2.6 + (LW - 48) / 4 * 1.6 + fs * (1.6 + i * 1.4), { size: fs * 0.85, c: mono ? FG : "#8e8e93" }));
      },
      tap(x, y) {
        const h = fs * 2.2, s = (LW - 48) / 4, y0 = top + h + fs * 2.6;
        if (y < y0 || y > y0 + s * 1.6) return;
        const i = Math.floor((x - 12) / (s + 8));
        if ((cfg.walls || [])[i] != null) { wall = i; ctx.store.set("wall", i); state.wall = true; }
      },
    }),
    snake: () => {
      const N = 16;
      let sn, dir, food, dead, acc = 0, last = performance.now();
      const reset = () => { sn = [[5, 8], [4, 8], [3, 8]]; dir = [1, 0]; food = [11, 8]; dead = false; state.score = Math.max(state.score, 0); };
      reset();
      return {
        draw() {
          const now = performance.now(); acc += now - last; last = now;
          const box = Math.min(LW - 20, LH - top - fs * 6), cs = box / N, x0 = (LW - box) / 2, y0 = top + fs * 2.5;
          R(0, top, LW, LH - top, mono ? BG : "#0b2a12");
          T(dead ? "Oyun bitti: dokun, yeniden başla" : `Puan: ${sn.length - 3}`, LW / 2, top + fs * 1.2, { a: "center", c: mono ? FG : "#bdf5c4" });
          g.strokeStyle = mono ? FG : "#3f9a50"; g.strokeRect(x0 - 0.5, y0 - 0.5, box + 1, box + 1);
          while (acc > 160 && !dead) {
            acc -= 160;
            // "Do it for me": steer toward the food until two are eaten, through the same turn() as the pad
            if (this.auto && sn.length - 3 < this.auto) {
              const [hx0, hy0] = sn[0], free = (d) => { const x = hx0 + d[0], y = hy0 + d[1]; return x >= 0 && y >= 0 && x < N && y < N && !sn.some((p) => p[0] === x && p[1] === y); };
              const want = [[Math.sign(food[0] - hx0), 0], [0, Math.sign(food[1] - hy0)]].filter((d) => d[0] || d[1]);
              const d = [...want, dir, [1, 0], [0, 1], [-1, 0], [0, -1]].find((x) => free(x) && (x[0] !== -dir[0] || x[1] !== -dir[1]));
              if (d) this.turn(d);
            }
            const h = [sn[0][0] + dir[0], sn[0][1] + dir[1]];
            if (h[0] < 0 || h[1] < 0 || h[0] >= N || h[1] >= N || sn.some((p) => p[0] === h[0] && p[1] === h[1])) { dead = true; tone(120, 0.3, { type: "square", vol: 0.05 }); break; }
            sn.unshift(h);
            if (h[0] === food[0] && h[1] === food[1]) { state.score = Math.max(state.score, sn.length - 3); tone(880, 0.05, { type: "square", vol: 0.04 }); do { food = [Math.floor(Math.random() * N), Math.floor(Math.random() * N)]; } while (sn.some((p) => p[0] === food[0] && p[1] === food[1])); }
            else sn.pop();
          }
          if (dead) acc = 0;
          g.fillStyle = mono ? FG : "#ffd54f"; g.fillRect(x0 + food[0] * cs + 2, y0 + food[1] * cs + 2, cs - 4, cs - 4);
          g.fillStyle = mono ? FG : "#7cf08e"; sn.forEach((p) => g.fillRect(x0 + p[0] * cs + 1, y0 + p[1] * cs + 1, cs - 2, cs - 2));
          // direction pad
          const py = y0 + box + fs * 0.6, pw = LW / 4;
          ["◀", "▲", "▼", "▶"].forEach((a, i) => { if (mono) { g.strokeStyle = FG; g.strokeRect(i * pw + 4.5, py + 0.5, pw - 9, fs * 2.4); } else R(i * pw + 4, py, pw - 8, fs * 2.4, "#1f5c2b", 8); T(a, i * pw + pw / 2, py + fs * 1.2, { a: "center", c: mono ? FG : "#fff" }); });
          this.padY = py;
        },
        turn(d) { if (d[0] !== -dir[0] || d[1] !== -dir[1]) dir = d; },
        tap(x, y) {
          if (dead) { reset(); return; }
          if (this.padY && y > this.padY) { this.turn([[-1, 0], [0, -1], [0, 1], [1, 0]][Math.min(3, Math.floor(x / (LW / 4)))]); }
        },
        key(k) { const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], "4": [-1, 0], "6": [1, 0], "2": [0, -1], "8": [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] }[k.key]; if (m) { this.turn(m); return true; } if (dead && (k.key === "Enter" || k.key === "5")) { reset(); return true; } return false; },
      };
    },
    messages: () => {
      const log = ctx.store.get("mesajlar", []);
      let text = "";
      return {
        kb: true,
        draw() {
          const h = header(cfg.msgTo || "Kendime not");
          const a = appArea();
          R(0, top + h, LW, a.h - h, mono ? BG : cfg.light ? "#fff" : "#000");
          let y = top + h + 10;
          g.font = `${fs}px ${font}`;
          log.slice(-6).forEach((m) => {
            const lines = wrap(g, m, LW * 0.62);
            const bw = Math.max(...lines.map((l) => g.measureText(l).width)) + 20, bh = lines.length * fs * 1.25 + 10;
            R(LW - bw - 10, y, bw, bh, mono ? BG : C.sel, mono ? 0 : 14);
            if (mono) { g.strokeStyle = FG; g.strokeRect(LW - bw - 9.5, y + 0.5, bw - 1, bh - 1); }
            lines.forEach((l, i) => T(l, LW - bw, y + 5 + fs * 0.62 + i * fs * 1.25, { c: mono ? FG : "#fff" }));
            y += bh + 8;
          });
          R(8, a.y + a.h - fs * 2.6, LW - 16, fs * 2.2, mono ? BG : cfg.light ? "#eee" : "#1c1c1e", mono ? 0 : fs);
          if (mono) { g.strokeStyle = FG; g.strokeRect(8.5, a.y + a.h - fs * 2.6 + 0.5, LW - 17, fs * 2.2); }
          T((text || "Mesaj yaz...") + (Math.floor(performance.now() / 500) % 2 ? "|" : ""), 18, a.y + a.h - fs * 1.5, { c: text ? C.ink : "#8e8e93" });
        },
        key(k) {
          if (k.key === "Enter") { if (text.trim()) { log.push(text.trim()); ctx.store.set("mesajlar", log.slice(-30)); text = ""; state.msgs++; tone(1200, 0.06, { vol: 0.04 }); } return true; }
          if (k.key === "Backspace") { text = text.slice(0, -1); return true; }
          if (k.key.length === 1) { text += k.key; state.typed += k.key; return true; }
          return false;
        },
      };
    },
    browser: () => ({
      draw() {
        const h = header(names.browser);
        R(0, top + h, LW, LH - top - h, mono ? BG : "#fff");
        const ink = mono ? FG : "#222";
        g.font = `${fs}px ${font}`;
        let y = top + h + fs * 1.4;
        T(cfg.webTitle || "Müze sayfası", 10, y, { b: true, c: mono ? FG : "#1a4d8f", size: fs * 1.2 }); y += fs * 2;
        wrap(g, cfg.webText || "Bu cihaz gerçek internete bağlı değil. Bu sayfa, dönemin mobil web deneyimini anlatan bir örnektir.", LW - 20).forEach((l) => { T(l, 10, y, { c: ink }); y += fs * 1.35; });
        state.web = true;
      },
    }),
    music: () => {
      const notes = [262, 294, 330, 392, 440, 523];
      return {
        draw() {
          const h = header(names.music);
          R(0, top + h, LW, LH - top - h, mono ? BG : "#111");
          const cw = LW / notes.length;
          notes.forEach((_, i) => { R(i * cw + 3, top + h + 20, cw - 6, LH - top - h - 40, mono ? BG : `hsl(${i * 50},70%,55%)`, mono ? 0 : 10); if (mono) { g.strokeStyle = FG; g.strokeRect(i * cw + 3.5, top + h + 20.5, cw - 7, LH - top - h - 41); } });
        },
        tap(x) { const i = Math.floor(x / (LW / notes.length)); tone(notes[i], 0.4, { type: "triangle", vol: 0.06 }); state.played = (state.played || 0) + 1; },
      };
    },
    camera: () => {
      let shotAt=-Infinity;
      return {
        draw() {
          R(0, top, LW, LH - top, "#000");
          const now = performance.now(), age = now - shotAt;
          const t = (age < 1400 ? shotAt : now) / 1000;
          const gr = g.createLinearGradient(0, top, 0, LH); gr.addColorStop(0, "#6b8fb8"); gr.addColorStop(1, "#3a4d36");
          g.fillStyle = gr; g.fillRect(0, top + LH * 0.08, LW, LH * 0.72);
          g.fillStyle = "rgba(255,255,255,0.6)"; g.beginPath(); g.arc(LW * 0.5 + Math.sin(t) * 10, LH * 0.35, LW * 0.12, 0, 7); g.fill();
          g.strokeStyle = "#fff"; g.lineWidth = 4; g.beginPath(); g.arc(LW / 2, LH * 0.9, LW * 0.08, 0, 7); g.stroke(); g.lineWidth = 1;
          if(age < 180) R(0,top,LW,LH-top,"rgba(255,255,255,"+(1-age/180)+")");
          T("Görüntü canlandırmadır: kamera açılmaz.", LW / 2, top + LH * 0.04, { a: "center", size: fs * 0.75, c: "#ccc" });
        },
        tap(x, y) { if (y > LH * 0.82) { shotAt = performance.now(); state.shot = true; tone(2000, 0.03); ctx.toast("Fotoğraf çekildi (temsilî)"); } },
      };
    },
    market: () => ({
      draw() {
        const h = header(names.market);
        R(0, top + h, LW, LH - top - h, mono ? BG : C.panel);
        (cfg.marketItems || ["Hava durumu", "Fener", "Not tutucu"]).forEach((n, i) => {
          const y = top + h + 10 + i * fs * 3.2;
          R(12, y, fs * 2.4, fs * 2.4, `hsl(${i * 90},60%,50%)`, 8);
          T(n, fs * 3.4, y + fs * 0.8, { b: true });
          T(state.installed?.includes(n) ? "Yüklendi ✓" : "Ücretsiz · Yükle", fs * 3.4, y + fs * 1.9, { size: fs * 0.8, c: C.sel });
        });
      },
      tap(x, y) { const i = Math.floor((y - top - fs * 2.2 - 10) / (fs * 3.2)); const it = (cfg.marketItems || ["Hava durumu", "Fener", "Not tutucu"])[i]; if (it) { state.installed = [...(state.installed || []), it]; tone(990, 0.08, { vol: 0.04 }); } },
    }),
  };
  if (cfg.extraApps) Object.assign(APPS, cfg.extraApps({ ctx, state, T, R, header, top, LW, LH, fs, mono, FG, BG, C, font }));
  const appList = () => (cfg.apps || Object.keys(APPS)).filter((a) => APPS[a]);

  // ---------- home ----------
  function wallFill(w, x, y, ww, hh) {
    if (Array.isArray(w)) { const gr = g.createLinearGradient(x, y, x + ww * 0.4, y + hh); w.forEach((c, i) => gr.addColorStop(i / (w.length - 1), c)); g.fillStyle = gr; }
    else g.fillStyle = w;
    g.fillRect(x, y, ww, hh);
  }
  function iconRects() {
    const list = appList();
    if (cfg.home === "list") return list.map((a, i) => ({ a, x: 0, y: top + fs * 2.6 + i * fs * 2.2, w: LW, h: fs * 2.2 }));
    const cols = cfg.cols || 4, s = cfg.iconSize || Math.round(LW / (cols + 1.2)), gx = (LW - cols * s) / (cols + 1), gy = s * 0.55;
    const dock = cfg.dock || [];
    const main = list.filter((a) => !dock.includes(a));
    const r = main.map((a, i) => ({ a, x: gx + (i % cols) * (s + gx), y: top + gy * 0.8 + Math.floor(i / cols) * (s + gy), w: s, h: s }));
    dock.forEach((a, i) => r.push({ a, x: gx + i * (s + gx), y: LH - s - gy * 0.7, w: s, h: s, dock: true }));
    return r;
  }
  function drawHome() {
    if (mono) R(0, 0, LW, LH, BG); else wallFill((cfg.walls || ["#1f3b73"])[wall] || "#1f3b73", 0, 0, LW, LH);
    if (cfg.home === "list") {
      T(cfg.title || "Uygulamalar", 10, top + fs * 1.3, { b: true });
      R(0, top + fs * 2.4, LW, 1, FG);
      iconRects().forEach(({ a, y, h }) => T("▸ " + names[a], 14, y + h / 2));
      return;
    }
    const rects = iconRects();
    if (rects.some((r) => r.dock) && !mono) { const d = rects.find((r) => r.dock); R(6, d.y - d.h * 0.18, LW - 12, d.h * 1.36, "rgba(255,255,255,0.25)", cfg.round ? d.h * 0.35 : 4); }
    rects.forEach(({ a, x, y, w, dock }) => {
      drawAppIcon(a, x, y, w);
      if (!dock || cfg.dockLabels) T(names[a], x + w / 2, y + w + fs * 0.75, { a: "center", size: Math.round(fs * 0.72), c: mono ? FG : "#fff" });
    });
  }
  function drawAppIcon(a, x, y, s) {
    if (mono) {
      g.strokeStyle = FG; g.lineWidth = 1.5; g.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
      T(names[a].slice(0, 1), x + s / 2, y + s / 2, { a: "center", b: true, size: s * 0.45, c: FG });
      g.lineWidth = 1;
      return;
    }
    const col = ICON_COL[a] || "#666";
    if (cfg.round) R(x, y, s, s, col, s * 0.22); else { R(x, y, s, s, col, 4); }
    const gl = g.createLinearGradient(x, y, x, y + s); gl.addColorStop(0, cfg.gloss ? "rgba(255,255,255,0.45)" : "rgba(255,255,255,0.12)"); gl.addColorStop(0.5, "rgba(255,255,255,0.05)"); gl.addColorStop(1, "rgba(0,0,0,0.05)");
    g.fillStyle = gl; if (cfg.round) { roundRect(g, x, y, s, s, s * 0.22); g.fill(); } else g.fillRect(x, y, s, s);
    const glyph = { phone: "✆", notes: "✎", calc: "±", contacts: "☺", calendar: String(new Date().getDate()), photos: "✿", settings: "⚙", clock: "◷", sketch: "✐", snake: "◉", messages: "✉", browser: "◎", mail: "@", market: "▼", camera: "◙", music: "♪" }[a] || "•";
    T(glyph, x + s / 2, y + s / 2 + 1, { a: "center", size: s * 0.5, c: "#fff", b: true });
  }
  function drawStatus() {
    if (!top) return;
    R(0, 0, LW, top, mono ? BG : cfg.statusBg || "rgba(0,0,0,0.35)");
    if (mono) R(0, top - 1, LW, 1, FG);
    const d = new Date(), tm = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
    T(cfg.carrier ?? "MÜZE", 6, top / 2, { size: fs * 0.75, c: mono ? FG : "#fff" });
    T(tm, LW / 2, top / 2, { a: "center", size: fs * 0.8, b: true, c: mono ? FG : "#fff" });
    g.strokeStyle = mono ? FG : "#fff"; g.strokeRect(LW - 30.5, top / 2 - 5.5, 22, 11); g.fillStyle = mono ? FG : "#fff"; g.fillRect(LW - 29, top / 2 - 4, 16, 8);
    if (cfg.island) R(LW / 2 - LW * 0.15, 4, LW * 0.3, top * 1.25, "#000", top * 0.62);
  }
  function drawLock(now) {
    if (mono) R(0, 0, LW, LH, BG); else wallFill((cfg.walls || ["#1f3b73"])[wall] || "#000", 0, 0, LW, LH);
    if (!mono) R(0, 0, LW, LH, "rgba(0,0,0,0.25)");
    const d = new Date();
    T(`${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`, LW / 2, LH * 0.2, { a: "center", size: fs * 4, c: mono ? FG : "#fff" });
    T(d.toLocaleDateString(LOC(), { weekday: "long", day: "numeric", month: "long" }), LW / 2, LH * 0.28, { a: "center", c: mono ? FG : "#fff" });
    if (cfg.lock === "slide") {
      const bx = LW * 0.1, bw = LW * 0.8, by = LH * 0.82, bh = fs * 3;
      R(bx, by, bw, bh, "rgba(0,0,0,0.5)", bh / 2);
      const kx = bx + 4 + Math.max(0, Math.min(bw - bh, lockX));
      const sh = (now / 8) % (bw * 1.6) - bw * 0.3;
      const gr = g.createLinearGradient(bx + sh - 60, 0, bx + sh + 60, 0); gr.addColorStop(0, "#777"); gr.addColorStop(0.5, "#fff"); gr.addColorStop(1, "#777");
      T("kaydırarak kilidi aç", bx + bw / 2 + bh / 2, by + bh / 2, { a: "center", c: gr });
      R(kx, by + 4, bh - 8, bh - 8, "#ddd", (bh - 8) / 2.5);
      T("➜", kx + (bh - 8) / 2, by + bh / 2, { a: "center", c: "#666", b: true });
    } else {
      T(cfg.lockHint || "Açmak için yukarı kaydır ya da dokun", LW / 2, LH * 0.9, { a: "center", c: mono ? FG : "#fff", size: fs * 0.85 });
      if (!mono) R(LW / 2 - LW * 0.17, LH - fs * 0.9, LW * 0.34, 5, "#fff", 3);
    }
  }

  // ---------- open/close ----------
  function open(a) {
    if (!APPS[a]) return;
    app = APPS[a](); appName = a; app.os = api;
    if (!state.opened.includes(a)) state.opened.push(a);
    tone(1100, 0.02, { vol: 0.02 });
  }
  function home() { app = null; appName = null; state.home++; }
  function unlock() { phase = "home"; state.unlocked = true; tone(1300, 0.04, { vol: 0.03 }); }

  // ---------- input ----------
  function pointer(type, px, py) {
    const x = px / SC, y = py / SC;
    if (PAD && (y >= LH || padDown) && phase !== "off") {
      if (type === "down") padDown = true;
      if (type === "up") padDown = false;
      PAD.pointer(type, x, y - LH, api);
      return;
    }
    if (phase === "lock") {
      if (cfg.lock === "slide") {
        if (type === "down") drag = { x, y, lx: lockX };
        else if (type === "move" && drag) { lockX = Math.max(0, drag.lx + x - drag.x); if (lockX > LW * 0.62) { lockX = 0; drag = null; unlock(); } }
        else if (type === "up") { drag = null; lockX = 0; }
      } else if (type === "up") unlock();
      else if (type === "down") drag = { x, y };
      return;
    }
    if (phase !== "home") return;
    if (type === "down") {
      drag = { x, y, t: performance.now() };
      if (app) {
        if (app.kb && kbH && y > LH - kbH) { const k = kbHit(x, y); if (k) kbPress(k); drag = null; return; }
        if (hitBack(x, y) && !["calc", "phone", "clock", "camera", "snake"].includes(appName)) { home(); drag = null; return; }
        app.tap?.(x, y);
      } else {
        const r = iconRects().find((q) => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h + (cfg.home === "list" ? 0 : fs));
        if (r) open(r.a);
      }
    } else if (type === "move" && drag) app?.move?.(x, y);
    else if (type === "up") {
      app?.up?.();
      // edge swipe up from the bottom = home gesture (modern phones)
      if (drag && cfg.gesture && drag.y > LH - fs * 2.5 && drag.y - y > LH * 0.15) home();
      drag = null;
    }
  }
  function key(k) {
    if (phase === "lock") { if (k.key === "Enter" || k.key === " ") unlock(); return true; }
    if (phase !== "home") return true;
    if (k.key === "Escape" || k.key === "Home") { home(); return true; }
    if (app?.key) return app.key(k) !== false;
    return false;
  }

  const api = {
    state,
    boot() { phase = "boot"; t0 = performance.now(); app = null; state.started = false; cfg.onBoot?.(api); },
    off() { phase = "off"; app = null; },
    frame(now) {
      if (PAD) { g.setTransform(SC, 0, 0, SC, 0, LH * SC); PAD.draw(g, LW, PAD.h, api, phase); }
      g.setTransform(SC, 0, 0, SC, 0, 0);
      if (phase === "off") { R(0, 0, LW, LH, "#000"); return true; }
      if (phase === "boot") {
        const p = Math.min(1, (now - t0) / (cfg.bootMs || 2000));
        if (cfg.boot) cfg.boot(g, LW, LH, p); else { R(0, 0, LW, LH, mono ? BG : "#000"); T(cfg.title || "", LW / 2, LH / 2, { a: "center", b: true, size: fs * 1.5, c: mono ? FG : "#fff" }); }
        if (p >= 1) { state.started = true; phase = cfg.lock ? "lock" : "home"; if (!cfg.lock) state.unlocked = true; }
        return true;
      }
      if (phase === "lock") { drawLock(now); drawStatus(); return true; }
      if (app) { R(0, 0, LW, LH, mono ? BG : "#000"); app.draw(); if (app.kb && kbH) drawKb(); }
      else drawHome();
      drawStatus();
      if (cfg.gesture && !mono) R(LW / 2 - LW * 0.17, LH - 8, LW * 0.34, 4, app && !cfg.light ? "#fff" : "#fff", 2);
      if (cfg.overlay) cfg.overlay(g, LW, LH, api);
      return true;
    },
    key, pointer,
    action(a) {
      if (a === "home") { if (phase === "lock") unlock(); else home(); }
      if (a === "power") return;
      cfg.onAction?.(a, api);
    },
    open, home, unlock,
    // lesson helper: Snake steers itself until n pieces of food are eaten
    autoSnake(n = 2) { if (appName !== "snake") open("snake"); app.auto = n; },
    // lesson helper: draws a short wave through the sketch app's own pen events
    scribble() {
      if (appName !== "sketch") open("sketch");
      const y0 = LH * 0.55;
      app.tap(LW * 0.2, y0);
      for (let i = 1; i <= 12; i++) app.move(LW * 0.2 + i * LW * 0.05, y0 + Math.sin(i / 2) * LH * 0.08);
      app.up();
    },
    get app() { return app; }, get appName() { return appName; }, get phase() { return phase; },
    get T() { return T; }, get R() { return R; }, get fs() { return fs; }, get top() { return top; }, LW, LH, FG, BG, mono,
    typeText(t) { for (const ch of t) app?.key?.({ key: ch }); },
  };
  return api;
}
