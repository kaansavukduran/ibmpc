// Window-manager looks for each era. All drawn from scratch with simple shapes: no logos or copied bitmaps.
import { roundRect } from "./bios.js";

const base = {
  font: "Arial, Helvetica, sans-serif", fs: 12, iconFg: "#fff", iconBg: null,
  bar: "taskbar", barH: 28, start: "Başlat",
  win: { titleH: 20, r: 0, title: ["#000080"], titleIn: ["#808080"], titleFg: "#fff", titleFgIn: "#c0c0c0", align: "left", btn: "win95", border: "#c0c0c0", bw: 3, body: "#fff", bevel: true },
  face: "#c0c0c0", menuBg: "#c0c0c0", menuFg: "#000", menuSel: "#000080", menuSelFg: "#fff",
  wallpapers: ["#008080", "#3a6ea5", "#5a5a5a", "#6b4e9b"],
  iconSide: "left",
};

export const THEMES = {
  mac1: { ...base, mono: true, font: "Geneva, Arial, sans-serif", fs: 12, iconFg: "#000", iconBg: "#fff", bar: "menubar", barH: 20, start: "≡", iconSide: "right",
    win: { titleH: 19, r: 0, title: ["#fff"], titleIn: ["#fff"], titleFg: "#000", titleFgIn: "#000", align: "center", btn: "macbox", border: "#000", bw: 1, body: "#fff", stripes: true, shadow: true },
    face: "#fff", menuBg: "#fff", menuFg: "#000", menuSel: "#000", menuSelFg: "#fff", wallpapers: ["pattern50", "#fff", "pattern25"] },
  alto: { ...base, mono: true, font: "'Times New Roman', Georgia, serif", fs: 13, iconFg: "#000", iconBg: "#fff", bar: "menubar", barH: 20, start: "Smalltalk", iconSide: "right",
    win: { titleH: 18, r: 0, title: ["#000"], titleIn: ["#fff"], titleFg: "#fff", titleFgIn: "#000", align: "left", btn: "macbox", border: "#000", bw: 1, body: "#fff", stripes: false, shadow: false },
    face: "#fff", menuBg: "#fff", menuFg: "#000", menuSel: "#000", menuSelFg: "#fff", wallpapers: ["pattern25", "#fff", "pattern50"] },
  amiga: { ...base, font: "Topaz, 'Courier New', monospace", fs: 12, iconFg: "#fff", bar: "amiga", barH: 12, start: "Workbench", iconSide: "left",
    win: { titleH: 12, r: 0, title: ["#ffffff"], titleIn: ["#0055aa"], titleFg: "#0055aa", titleFgIn: "#fff", align: "left", btn: "amiga", border: "#ffffff", bw: 2, body: "#0055aa", stripes: false },
    face: "#0055aa", menuBg: "#fff", menuFg: "#0055aa", menuSel: "#0055aa", menuSelFg: "#fff", wallpapers: ["#0055aa", "#000022", "#555555"], bodyFg: "#fff" },
  gem: { ...base, font: "Arial, sans-serif", fs: 12, iconFg: "#000", iconBg: "#fff", bar: "menubar", barH: 18, start: "Masa", iconSide: "right",
    win: { titleH: 18, r: 0, title: ["pattern"], titleIn: ["#fff"], titleFg: "#000", titleFgIn: "#000", align: "center", btn: "gem", border: "#000", bw: 1, body: "#fff" },
    face: "#fff", menuBg: "#fff", menuFg: "#000", menuSel: "#000", menuSelFg: "#fff", wallpapers: ["#00a000", "#808080", "#ffffff"] },
  win1: { ...base, font: "'Courier New', monospace", fs: 12, bar: "iconbar", barH: 46, iconSide: "bottom", tiled: true,
    win: { titleH: 18, r: 0, title: ["#0000aa"], titleIn: ["#ffffff"], titleFg: "#fff", titleFgIn: "#0000aa", align: "center", btn: "win1", border: "#0000aa", bw: 2, body: "#fff" },
    face: "#fff", menuBg: "#fff", menuFg: "#000", menuSel: "#0000aa", menuSelFg: "#fff", wallpapers: ["#55ffff", "#ffffff", "#aaaaaa"] },
  win3: { ...base, bar: "none", fs: 12, iconFg: "#000", iconBg: null, iconSide: "progman",
    win: { titleH: 19, r: 0, title: ["#000080"], titleIn: ["#ffffff"], titleFg: "#fff", titleFgIn: "#000", align: "center", btn: "win3", border: "#c0c0c0", bw: 4, body: "#fff", bevel: true },
    wallpapers: ["#c0c0c0", "#008080", "#000080"] },
  win95: { ...base },
  xp: { ...base, fs: 12, font: "Tahoma, Arial, sans-serif", barH: 30, start: "başlat",
    win: { titleH: 26, r: 7, title: ["#0a5fd8", "#3b8cf6", "#0848b8"], titleIn: ["#7a9ee6", "#9bb8f0", "#7a9ee6"], titleFg: "#fff", titleFgIn: "#e0e8f8", align: "left", btn: "xp", border: "#0848b8", bw: 4, body: "#ece9d8" },
    face: "#ece9d8", menuBg: "#fff", menuSel: "#316ac5", wallpapers: ["meadow", "#3a6ea5", "#004e98", "#5a7d3a"] },
  aqua: { ...base, font: "'Lucida Grande', Arial, sans-serif", fs: 13, iconFg: "#fff", bar: "dock", barH: 22, start: "◆", iconSide: "right",
    win: { titleH: 22, r: 6, title: ["#f2f2f2", "#c9c9c9"], titleIn: ["#f5f5f5", "#e6e6e6"], titleFg: "#222", titleFgIn: "#999", align: "center", btn: "traffic", border: "#9a9a9a", bw: 1, body: "#fff", stripes: "pin", shadow: true },
    face: "#ececec", menuBg: "rgba(250,250,250,0.96)", menuFg: "#000", menuSel: "#3875d7", menuSelFg: "#fff", wallpapers: ["aqua", "#3a6ea5", "#7a7a7a"] },
  win10: { ...base, font: "'Segoe UI', Arial, sans-serif", fs: 13, barH: 40, start: "⊞",
    win: { titleH: 30, r: 0, title: ["#ffffff"], titleIn: ["#ffffff"], titleFg: "#000", titleFgIn: "#999", align: "left", btn: "flat", border: "#1e78d7", bw: 1, body: "#fff", shadow: true },
    face: "#f0f0f0", menuBg: "rgba(30,30,30,0.96)", menuFg: "#fff", menuSel: "#3a3a3a", menuSelFg: "#fff", taskbar: "rgba(16,16,16,0.95)", wallpapers: ["w10", "#0063b1", "#2d2d30"] },
  win11: { ...base, font: "'Segoe UI', Arial, sans-serif", fs: 13, barH: 44, start: "⊞", centered: true,
    win: { titleH: 32, r: 8, title: ["#f3f3f3"], titleIn: ["#f9f9f9"], titleFg: "#000", titleFgIn: "#999", align: "left", btn: "flat", border: "#c8c8c8", bw: 1, body: "#fff", shadow: true },
    face: "#f3f3f3", menuBg: "rgba(243,243,243,0.97)", menuFg: "#000", menuSel: "#e0e6f0", menuSelFg: "#000", taskbar: "rgba(238,240,245,0.92)", wallpapers: ["w11", "#0b5cad", "#20242c"] },
  macos: { ...base, font: "-apple-system, 'Helvetica Neue', Arial, sans-serif", fs: 13, iconFg: "#fff", bar: "dock", barH: 24, start: "◆", iconSide: "right",
    win: { titleH: 28, r: 10, title: ["#ececec"], titleIn: ["#f6f6f6"], titleFg: "#333", titleFgIn: "#aaa", align: "center", btn: "traffic", border: "#c4c4c4", bw: 1, body: "#fff", shadow: true },
    face: "#ececec", menuBg: "rgba(236,236,236,0.96)", menuFg: "#000", menuSel: "#2f7cf6", menuSelFg: "#fff", wallpapers: ["bigsur", "#1f3d6e", "#3b3b3b"] },
  steam: { ...base, font: "Arial, sans-serif", fs: 14, barH: 40, start: "STEAM",
    win: { titleH: 30, r: 4, title: ["#23262e"], titleIn: ["#2a2d35"], titleFg: "#fff", titleFgIn: "#888", align: "left", btn: "flat", border: "#3d4450", bw: 1, body: "#1b2838", shadow: true },
    face: "#2a2d35", menuBg: "rgba(20,24,32,0.97)", menuFg: "#fff", menuSel: "#1a9fff", menuSelFg: "#fff", taskbar: "rgba(14,16,22,0.96)", wallpapers: ["#1b2838", "#0e141b", "#2a3f5a"] },
  kde: { ...base, font: "'Noto Sans', Arial, sans-serif", fs: 13, barH: 36, start: "☰",
    win: { titleH: 28, r: 4, title: ["#dfe2e6"], titleIn: ["#eff0f1"], titleFg: "#232627", titleFgIn: "#999", align: "center", btn: "flat", border: "#b0b4b8", bw: 1, body: "#fcfcfc", shadow: true },
    face: "#eff0f1", menuBg: "rgba(35,38,41,0.96)", menuFg: "#eee", menuSel: "#3daee9", menuSelFg: "#fff", taskbar: "rgba(35,38,41,0.95)", wallpapers: ["#1d99f3", "#2c3e50", "#4d4d4d"] },
};

// ---------- drawing helpers ----------
export function bevel(g, x, y, w, h, up = true, face = "#c0c0c0") {
  g.fillStyle = face; g.fillRect(x, y, w, h);
  g.fillStyle = up ? "#fff" : "#808080"; g.fillRect(x, y, w, 1); g.fillRect(x, y, 1, h);
  g.fillStyle = up ? "#808080" : "#fff"; g.fillRect(x, y + h - 1, w, 1); g.fillRect(x + w - 1, y, 1, h);
  if (up) { g.fillStyle = "#000"; g.fillRect(x, y + h, w + 1, 1); g.fillRect(x + w, y, 1, h + 1); }
}

const PATS = {};
export function fillSpec(g, spec, x, y, w, h) {
  if (spec === "pattern50" || spec === "pattern25" || spec === "pattern") {
    if (!PATS[spec]) {
      const c = document.createElement("canvas"); c.width = 4; c.height = 2;
      const pg = c.getContext("2d"); pg.fillStyle = "#fff"; pg.fillRect(0, 0, 4, 2); pg.fillStyle = "#000";
      const step = spec === "pattern25" ? 4 : 2;
      for (let yy = 0; yy < 2; yy++) for (let xx = (yy % 2) * (step / 2); xx < 4; xx += step) pg.fillRect(xx, yy, 1, 1);
      PATS[spec] = c;
    }
    const pat = g.createPattern(PATS[spec], "repeat");
    g.fillStyle = pat; g.fillRect(x, y, w, h);
    return;
  }
  const grads = {
    meadow: [["#6fa8e8", 0], ["#b9d8f5", 0.55], ["#5fa53a", 0.56], ["#3f7f24", 1]],
    aqua: [["#2a5aa8", 0], ["#5f8fd8", 0.5], ["#1d3f80", 1]],
    w10: [["#001a40", 0], ["#0063b1", 0.6], ["#0a2a5a", 1]],
    w11: [["#9cc3f0", 0], ["#3e7fd0", 0.55], ["#1f4fa0", 1]],
    bigsur: [["#f3a35b", 0], ["#c95b8a", 0.45], ["#3b3f8f", 1]],
  };
  if (grads[spec]) {
    const gr = g.createLinearGradient(x, y, x, y + h);
    grads[spec].forEach(([c, s]) => gr.addColorStop(s, c));
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    if (spec === "w11" || spec === "bigsur" || spec === "w10") {
      g.globalAlpha = 0.25; g.fillStyle = "#fff";
      g.beginPath(); g.ellipse(x + w * 0.5, y + h * 0.95, w * 0.6, h * 0.35, 0, 0, Math.PI * 2); g.fill();
      g.globalAlpha = 1;
    }
    return;
  }
  g.fillStyle = spec; g.fillRect(x, y, w, h);
}

function grad(g, cols, x, y, w, h) {
  if (cols.length === 1 || cols[0] === "pattern") return cols[0] === "pattern" ? "pattern" : cols[0];
  const gr = g.createLinearGradient(x, y, x, y + h);
  cols.forEach((c, i) => gr.addColorStop(i / (cols.length - 1), c));
  return gr;
}

/** Buttons of a title bar: returns [{k, x, y, w, h}] in window coordinates. */
export function titleButtons(T, win) {
  const W = T.win, h = W.titleH, s = Math.round(h * 0.7), y = Math.round((h - s) / 2), out = [];
  switch (W.btn) {
    case "macbox": out.push({ k: "close", x: 8, y: y + 1, w: s - 2, h: s - 2 }); break;
    case "gem": out.push({ k: "close", x: 2, y: 2, w: h - 4, h: h - 4 }, { k: "max", x: win.w - h + 2, y: 2, w: h - 4, h: h - 4 }); break;
    case "amiga": out.push({ k: "close", x: 2, y: 1, w: h - 2, h: h - 2 }, { k: "min", x: win.w - (h - 2) * 2 - 4, y: 1, w: h - 2, h: h - 2 }, { k: "max", x: win.w - h, y: 1, w: h - 2, h: h - 2 }); break;
    case "traffic": [0, 1, 2].forEach((i) => out.push({ k: ["close", "min", "max"][i], x: 8 + i * (s + 6), y, w: s, h: s })); break;
    case "win1": out.push({ k: "close", x: win.w - h, y: 1, w: h - 2, h: h - 2 }); break;
    case "win3": out.push({ k: "close", x: 1, y: 1, w: h - 2, h: h - 2 }, { k: "min", x: win.w - (h - 2) * 2 - 3, y: 1, w: h - 2, h: h - 2 }, { k: "max", x: win.w - h, y: 1, w: h - 2, h: h - 2 }); break;
    case "flat": { const bw = Math.round(h * 1.5); ["close", "max", "min"].forEach((k, i) => out.push({ k, x: win.w - bw * (i + 1), y: 0, w: bw, h })); break; }
    default: { // win95 / xp
      const b = h - (W.btn === "xp" ? 6 : 5);
      ["close", "max", "min"].forEach((k, i) => out.push({ k, x: win.w - (b + 2) * (i + 1) - (i ? 2 : 0) - 2, y: Math.round((h - b) / 2), w: b, h: b }));
    }
  }
  return out;
}

export function clientRect(T, win) {
  const W = T.win;
  return { x: win.x + W.bw, y: win.y + W.titleH, w: win.w - W.bw * 2, h: win.h - W.titleH - W.bw };
}

export function drawFrame(g, T, win, active) {
  const W = T.win, { x, y, w, h } = win;
  g.save();
  if (W.shadow) { g.shadowColor = T.mono ? "transparent" : "rgba(0,0,0,0.35)"; g.shadowBlur = W.r ? 18 : 8; g.shadowOffsetY = 4; }
  if (T.mono && W.shadow) { g.fillStyle = "#000"; g.fillRect(x + 2, y + 2, w, h); }
  g.fillStyle = W.border;
  if (W.r) { roundRect(g, x, y, w, h, W.r); g.fill(); } else g.fillRect(x, y, w, h);
  g.restore();
  if (W.bevel) bevel(g, x, y, w, h, true, W.border);
  // title bar
  const tb = active ? W.title : W.titleIn;
  const fill = grad(g, tb, x, y, w, W.titleH);
  g.save();
  if (W.r) { g.beginPath(); roundRect(g, x + 1, y + 1, w - 2, W.titleH + W.r, W.r); g.clip(); }
  if (fill === "pattern") { fillSpec(g, "#fff", x + 1, y + 1, w - 2, W.titleH - 1); }
  else { g.fillStyle = fill; g.fillRect(x + (W.bevel ? 3 : 1), y + (W.bevel ? 3 : 1), w - (W.bevel ? 6 : 2), W.titleH - (W.bevel ? 3 : 1)); }
  g.restore();
  // stripes (classic Mac) or pinstripes (Aqua)
  if (W.stripes === true && active) {
    g.fillStyle = "#000";
    for (let yy = y + 4; yy < y + W.titleH - 3; yy += 2) g.fillRect(x + 2, yy, w - 4, 1);
  }
  if (fill === "pattern" && active) {
    g.fillStyle = "#000";
    for (let yy = y + 2; yy < y + W.titleH - 1; yy++) for (let xx = x + 2 + (yy % 2); xx < x + w - 2; xx += 2) g.fillRect(xx, yy, 1, 1);
  }
  g.fillStyle = W.body;
  const c = clientRect(T, win);
  g.fillRect(c.x, c.y, c.w, c.h);
  if (W.r && !W.bevel) { g.fillStyle = W.border; g.fillRect(x, y + W.titleH - 1, w, 1); }
  // title text
  g.font = `${W.btn === "xp" ? "bold " : ""}${T.fs}px ${T.font}`;
  g.textBaseline = "middle";
  const ty = y + W.titleH / 2 + 1;
  const btns = titleButtons(T, win);
  let tx;
  if (W.align === "center") { g.textAlign = "center"; tx = x + w / 2; } else { g.textAlign = "left"; tx = x + (W.btn === "win3" || W.btn === "amiga" ? W.titleH + 4 : 8) + (W.btn === "xp" ? 2 : 0); }
  const tw = g.measureText(win.title).width;
  if ((W.stripes === true || fill === "pattern") && active) { g.fillStyle = "#fff"; g.fillRect((W.align === "center" ? tx - tw / 2 : tx) - 6, y + 2, tw + 12, W.titleH - 4); }
  g.fillStyle = active ? W.titleFg : W.titleFgIn;
  g.fillText(win.title, tx, ty);
  g.textAlign = "left";
  for (const b of btns) drawButton(g, T, b, x, y, active);
  if (T.mono) { g.strokeStyle = "#000"; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); g.fillStyle = "#000"; g.fillRect(x, y + W.titleH - 1, w, 1); }
}

function drawButton(g, T, b, ox, oy, active) {
  const x = ox + b.x, y = oy + b.y, { w, h } = b;
  const st = T.win.btn;
  g.lineWidth = 1;
  if (st === "macbox") { g.fillStyle = "#fff"; g.fillRect(x - 2, y - 1, w + 4, h + 2); g.strokeStyle = "#000"; g.strokeRect(x + 0.5, y + 0.5, w, h); return; }
  if (st === "traffic") {
    const col = { close: "#fc605b", min: "#fdbc40", max: "#34c84a" }[b.k];
    g.fillStyle = active ? col : "#cfcfcf";
    g.beginPath(); g.arc(x + w / 2, y + h / 2, w / 2, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "rgba(0,0,0,0.2)"; g.stroke();
    return;
  }
  if (st === "flat") {
    g.strokeStyle = active ? "#222" : "#999"; g.lineWidth = 1;
    if (T === THEMES.steam || T.win.body === "#1b2838") g.strokeStyle = "#ccc";
    const cx = x + w / 2, cy = y + h / 2, r = h * 0.17;
    g.beginPath();
    if (b.k === "close") { g.moveTo(cx - r, cy - r); g.lineTo(cx + r, cy + r); g.moveTo(cx + r, cy - r); g.lineTo(cx - r, cy + r); }
    else if (b.k === "max") g.rect(cx - r, cy - r, r * 2, r * 2);
    else { g.moveTo(cx - r, cy); g.lineTo(cx + r, cy); }
    g.stroke();
    return;
  }
  if (st === "xp") {
    g.fillStyle = b.k === "close" ? "#e0553a" : "#3d7ef0";
    roundRect(g, x, y, w, h, 3); g.fill();
    g.strokeStyle = "#fff"; g.lineWidth = 1.5; roundRect(g, x + 0.5, y + 0.5, w - 1, h - 1, 3); g.stroke();
  } else if (st === "amiga" || st === "gem" || st === "win1") {
    g.fillStyle = st === "amiga" ? "#fff" : "#fff"; g.fillRect(x, y, w, h);
    g.strokeStyle = st === "amiga" ? "#0055aa" : "#000"; g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  } else bevel(g, x, y, w, h, true);
  // glyph
  const cx = x + w / 2, cy = y + h / 2, r = Math.max(2, w * 0.22);
  g.strokeStyle = st === "xp" ? "#fff" : st === "amiga" ? "#0055aa" : "#000";
  g.fillStyle = g.strokeStyle;
  g.lineWidth = st === "xp" ? 2 : 1.5;
  g.beginPath();
  if (b.k === "close") {
    if (st === "win3") { g.fillRect(x + 3, cy - 1, w - 6, 3); return; }
    if (st === "amiga" || st === "gem") { g.fillRect(cx - 1.5, cy - 1.5, 3, 3); return; }
    g.moveTo(cx - r, cy - r); g.lineTo(cx + r, cy + r); g.moveTo(cx + r, cy - r); g.lineTo(cx - r, cy + r);
  } else if (b.k === "max") {
    if (st === "win3") { g.moveTo(cx - r, cy + r * 0.5); g.lineTo(cx, cy - r); g.lineTo(cx + r, cy + r * 0.5); g.closePath(); g.fill(); return; }
    g.rect(cx - r, cy - r, r * 2, r * 2);
  } else {
    if (st === "win3") { g.moveTo(cx - r, cy - r * 0.5); g.lineTo(cx, cy + r); g.lineTo(cx + r, cy - r * 0.5); g.closePath(); g.fill(); return; }
    g.moveTo(cx - r, cy + r); g.lineTo(cx + r, cy + r);
  }
  g.stroke();
}

/** Small pictograms for apps (drawn, not copied). */
export function drawIcon(g, name, x, y, s, mono) {
  const c = (col) => (mono ? "#000" : col);
  g.save(); g.translate(x, y); g.scale(s / 32, s / 32);
  g.lineWidth = 2; g.strokeStyle = "#000";
  const R = (fx, fy, w, h, col) => { g.fillStyle = col; g.fillRect(fx, fy, w, h); g.strokeRect(fx + 0.5, fy + 0.5, w, h); };
  switch (name) {
    case "term": R(3, 5, 26, 20, mono ? "#fff" : "#1b1b1b"); g.fillStyle = mono ? "#000" : "#3f3"; g.font = "bold 11px monospace"; g.fillText(">_", 7, 18); break;
    case "notes": R(7, 3, 18, 26, "#fff"); g.fillStyle = c("#3a6ea5"); for (let i = 0; i < 5; i++) g.fillRect(10, 8 + i * 4, 12, 1.5); break;
    case "files": g.fillStyle = c("#f2c14e"); g.beginPath(); g.moveTo(3, 9); g.lineTo(12, 9); g.lineTo(14, 12); g.lineTo(29, 12); g.lineTo(29, 27); g.lineTo(3, 27); g.closePath(); g.fill(); g.stroke(); if (mono) { g.fillStyle = "#fff"; g.fillRect(5, 14, 22, 11); } break;
    case "calc": R(7, 3, 18, 26, c("#d0d0d0")); g.fillStyle = mono ? "#fff" : "#9fd89f"; g.fillRect(9, 5, 14, 6); g.fillStyle = "#000"; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) g.fillRect(9 + i * 5, 14 + j * 5, 3, 3); break;
    case "paint": R(4, 4, 24, 24, "#fff"); g.fillStyle = c("#e33"); g.beginPath(); g.arc(12, 12, 4, 0, 7); g.fill(); g.fillStyle = c("#33e"); g.beginPath(); g.arc(20, 18, 4, 0, 7); g.fill(); g.fillStyle = c("#2a2"); g.fillRect(8, 20, 6, 4); break;
    case "mines": R(4, 4, 24, 24, c("#bdbdbd")); g.fillStyle = "#000"; g.beginPath(); g.arc(16, 17, 6, 0, 7); g.fill(); g.fillRect(15, 7, 2, 4); g.fillStyle = "#fff"; g.fillRect(13, 14, 2, 2); break;
    case "about": R(5, 4, 22, 17, c("#cfd8e3")); g.fillStyle = mono ? "#fff" : "#3a6ea5"; g.fillRect(8, 7, 16, 11); g.fillStyle = c("#999"); g.fillRect(9, 23, 14, 5); g.strokeRect(9.5, 23.5, 14, 5); break;
    case "settings": g.fillStyle = c("#8a8f98"); g.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = i % 2 ? 9 : 13; g.lineTo(16 + Math.cos(a) * r, 16 + Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); g.fillStyle = "#fff"; g.beginPath(); g.arc(16, 16, 4, 0, 7); g.fill(); break;
    case "browser": g.fillStyle = c("#3d8fe0"); g.beginPath(); g.arc(16, 16, 12, 0, 7); g.fill(); g.stroke(); g.strokeStyle = mono ? "#fff" : "#cfe6ff"; g.beginPath(); g.ellipse(16, 16, 5, 12, 0, 0, 7); g.moveTo(4, 16); g.lineTo(28, 16); g.stroke(); break;
    case "trash": R(8, 8, 16, 20, c("#bbb")); g.fillRect(6, 5, 20, 3); g.strokeRect(6.5, 5.5, 20, 3); break;
    case "disk": R(5, 4, 22, 24, c("#555")); g.fillStyle = mono ? "#fff" : "#ddd"; g.fillRect(9, 4, 14, 8); g.fillStyle = "#fff"; g.fillRect(8, 17, 16, 9); break;
    case "game": R(3, 9, 26, 15, c("#444")); g.fillStyle = mono ? "#fff" : "#e44"; g.beginPath(); g.arc(22, 16, 2.5, 0, 7); g.fill(); g.fillStyle = "#fff"; g.fillRect(7, 15, 7, 2); g.fillRect(9.5, 12.5, 2, 7); break;
    case "taskmgr": R(4, 5, 24, 20, "#000"); g.strokeStyle = "#0f0"; g.beginPath(); g.moveTo(6, 20); g.lineTo(11, 14); g.lineTo(15, 17); g.lineTo(20, 9); g.lineTo(26, 12); g.stroke(); break;
    case "assistant": g.fillStyle = c("#4b6ef5"); g.beginPath(); g.arc(16, 16, 12, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.moveTo(16, 8); g.lineTo(18, 14); g.lineTo(24, 16); g.lineTo(18, 18); g.lineTo(16, 24); g.lineTo(14, 18); g.lineTo(8, 16); g.lineTo(14, 14); g.closePath(); g.fill(); break;
    case "ball": g.fillStyle = c("#1d5bd8"); g.beginPath(); g.arc(16, 16, 12, 0, 7); g.fill(); g.stroke(); g.fillStyle = "#fff"; g.fillRect(10, 10, 6, 6); g.fillRect(16, 16, 6, 6); break;
    case "piano": R(3, 8, 26, 16, "#fff"); g.fillStyle = "#000"; for (let i = 0; i < 4; i++) g.fillRect(7 + i * 6, 8, 3, 9); break;
    case "puzzle": R(4, 4, 24, 24, "#fff"); g.fillStyle = "#000"; g.font = "bold 9px Arial"; g.fillText("15", 9, 19); g.beginPath(); g.moveTo(16, 4); g.lineTo(16, 28); g.moveTo(4, 16); g.lineTo(28, 16); g.stroke(); break;
    default: R(6, 6, 20, 20, c("#ccc"));
  }
  g.restore();
}
