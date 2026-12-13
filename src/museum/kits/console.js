// Game consoles: boot screen, cartridge title or a system menu (dashboard), original mini-games, saves and load times.
// consoleOS draws everything on a small logical canvas; consoleDevice wraps it with a 3D TV + console + controller.
import { THREE, M, mat, box, cyl, group, label, tag, keyRows, squareChip, board, screenSurface, cable } from "../kit3d.js";
import { crtMonitor } from "./retro3d.js";
import { lcdMonitor } from "./pc3d.js";
import { makeGame, GAME_INFO } from "./games.js";
import { tone as playTone } from "./sound.js";
import { lang } from "../i18n.js";
import { screenEn } from "../screen-en.js";
import { startRom, pickRomFile, fetchRom } from "./romemu.js";
import { emuCpuPanel } from "./emupanel.js";

const KEYMAP = { ArrowLeft: "left", a: "left", ArrowRight: "right", d: "right", ArrowUp: "up", w: "up", ArrowDown: "down", s: "down", " ": "a", z: "a", x: "b", A: "a", B: "b", Enter: "start", Escape: "menu", Tab: "select", Home: "menu", Menü: "menu", Seç: "select" };

/**
 * cfg: { lw, lh, look, games, media: "cart"|"disc"|"card"|"digital", dash: {...}|null, boot(g,W,H,p), bootMs, noScore,
 *        loadMs, save: "memcard"|"internal"|null, font, title }
 */
export function consoleOS(ctx, cfg) {
  const LW = cfg.lw, LH = cfg.lh, SC = ctx.W / LW, g = ctx.g;
  const font = cfg.font || "'Press Start 2P', monospace";
  const fs = cfg.fs || Math.max(6, Math.round(LH / 22));
  const look = cfg.look || {};
  const tone = (...args) => { if (look.sound !== false) playTone(...args); };
  const games = cfg.games || ["raket"];
  // Simulated records live on the selected medium. A title without save
  // hardware cannot retrieve a record from a previous power cycle.
  const savePart = {memcard:"memcard", cartridge:"cart", internal:"storage"}[cfg.save];
  const canSave = () => !!savePart && !ctx.missing(savePart);
  const readScores = () => canSave() ? {...ctx.store.get("rekor", {})} : {};
  const state = { started: false, played: [], best: readScores(), score: 0, over: false, saved: false, saveFailed: false, loaded: null, menu: 0, sel: 0, overlay: false, lastLoad: null, dashOpened: [], emu: null, romsRun: 0 };
  // part lab effects: cfg.fx() -> { load: multiplier for load times, gray: black-and-white picture }
  const loadMs = () => cfg.loadMs * (cfg.fx?.().load || 1);
  let phase = "off", t0 = 0, game = null, gid = null, sel = 0, last = 0, loadEnd = 0, pane = null, host = null, emuBack = "title";
  async function runRom(src) {
    if (!cfg.emu) return;
    if (phase === "off" || phase === "boot") { ctx.toast("Önce konsolu aç."); return; }
    let rom;
    try { rom = src === "demo" ? { name: cfg.emu.demoName || "Müze demo", bytes: await fetchRom(cfg.emu.demo) } : await pickRomFile(cfg.emu.accept); }
    catch { ctx.toast("ROM okunamadı."); return; }
    if (!rom) return;
    try {
      host?.stop();
      host = await startRom(cfg.emu.kind, rom.bytes);
      if (phase !== "emu") emuBack = phase === "game" || phase === "load" ? (cfg.dash ? "dash" : "title") : phase;
      game = null; state.inGame = true; phase = "emu";
      state.emu = rom.name; state.romsRun++;
      ctx.toast(`Gerçek emülasyon: ${rom.name}. Çıkmak için Menü (Esc).`, 4000);
    } catch (e) { host = null; ctx.toast("Bu dosya çalıştırılamadı: geçerli bir " + cfg.emu.accept + " dosyası mı?"); }
  }
  function exitRom() { host?.stop(); host = null; state.emu = null; state.inGame = false; phase = emuBack; }
  if (cfg.emu) {
    const phys = (e, down) => {
      if (phase !== "emu" || !host) return;
      const b = KEYMAP[e.key] || KEYMAP[e.key?.toLowerCase?.()];
      if (!b || b === "menu") return;
      if (down) host.press(b, true); else host.release(b);
    };
    addEventListener("keydown", (e) => phys(e, true), true);
    addEventListener("keyup", (e) => phys(e, false), true);
  }
  const held = {}, pressed = {};
  let touchKey=null;
  const T = (s, x, y, o = {}) => { g.font = `${o.b ? "bold " : ""}${o.size || fs}px ${o.font || font}`; g.fillStyle = o.c || look.fg || "#fff"; g.textAlign = o.a || "left"; g.textBaseline = "middle"; g.fillText(s, x, y); g.textAlign = "left"; };
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const media = () => cfg.media === "digital" ? !ctx.missing("storage") :
    (!cfg.media || !ctx.missing(cfg.media)) && (!cfg.install || !ctx.missing("storage"));
  const items = () => [...games.map((id) => ({ id, name: GAME_INFO[id].name, game: true })), ...(cfg.dash?.apps || [])];

  function start(id) {
    if (!media() || !games.includes(id)) return;
    game=null;
    state.inGame=false;
    state.saved=false;
    state.saveFailed=false;
    gid = id; state.loaded = id;
    if (cfg.loadMs) { const ms = loadMs(); phase = "load"; loadEnd = performance.now() + ms; state.lastLoad = Math.round(ms); }
    else begin();
  }
  function begin() {
    game = makeGame(gid, LW, LH, look); phase = "game"; state.inGame = true; state.over = false; state.score = 0;
    if (!state.played.includes(gid)) state.played.push(gid);
  }
  function gameOver() {
    state.over = true;
    if(cfg.noScore || game.score <= (state.best[gid] || 0)) return;
    if(savePart && !canSave()) {
      state.saveFailed=true;
      ctx.toast(lang==="en"?"Save medium missing. Record not saved.":"Kayıt ortamı takılı değil. Rekor kaydedilemedi.");
      return;
    }
    state.best[gid]=game.score;
    if(savePart) {
      ctx.store.set("rekor", {...state.best});
      state.saved=true;
    }
  }
  function toMenu() { touchKey=null; state.inGame = false; game = null; pane = null; phase = cfg.dash ? "dash" : "title"; }

  function drawDash(now) {
    const d = cfg.dash;
    const gr = g.createLinearGradient(0, 0, LW, LH); (d.bg || ["#0b1a3a", "#1f4aa8"]).forEach((c, i, a) => gr.addColorStop(i / (a.length - 1), c)); g.fillStyle = gr; g.fillRect(0, 0, LW, LH);
    if (d.waves) { g.strokeStyle = "rgba(255,255,255,0.18)"; g.lineWidth = 2; for (let k = 0; k < 3; k++) { g.beginPath(); for (let x = 0; x <= LW; x += 8) g.lineTo(x, LH * 0.62 + Math.sin(x / 70 + now / 1400 + k) * LH * 0.04 + k * 6); g.stroke(); } g.lineWidth = 1; }
    const tm = new Date(); T(`${String(tm.getHours()).padStart(2, "0")}:${String(tm.getMinutes()).padStart(2, "0")}`, LW - 14, fs * 1.4, { a: "right", c: d.ink || "#fff", font: d.font });
    T(d.user || "dunya", 14, fs * 1.4, { c: d.ink || "#fff", font: d.font });
    const list = items();
    if (pane) return drawPane(pane);
    const tw = LW * (d.tile || 0.16), gap = tw * 0.12, y = LH * 0.36;
    const x0 = LW * 0.08 - Math.max(0, sel - 3) * (tw + gap);
    list.forEach((it, i) => {
      const x = x0 + i * (tw + gap), on = i === sel, w = on ? tw * 1.12 : tw;
      const cx = x - (w - tw) / 2, cy = y - (w - tw) / 2;
      g.fillStyle = it.game ? `hsl(${(i * 67 + (d.hue || 200)) % 360},55%,${on ? 52 : 38}%)` : "rgba(255,255,255,0.18)";
      if (d.round) { g.beginPath(); g.roundRect(cx, cy, w, w, w * 0.12); g.fill(); } else g.fillRect(cx, cy, w, w);
      if (on) { g.strokeStyle = d.accent || "#fff"; g.lineWidth = 3; if (d.round) { g.beginPath(); g.roundRect(cx - 3, cy - 3, w + 6, w + 6, w * 0.14); g.stroke(); } else g.strokeRect(cx - 3, cy - 3, w + 6, w + 6); g.lineWidth = 1; }
      T(it.game ? it.name.slice(0, 1) : it.icon || "⚙", cx + w / 2, cy + w / 2, { a: "center", size: w * 0.4, c: "#fff", b: true, font: d.font });
    });
    const cur = list[sel];
    T(cur.name, LW * 0.08, y + tw * 1.45, { size: fs * 1.4, b: true, c: d.ink || "#fff", font: d.font });
    T(cur.game ? GAME_INFO[cur.id].how + (state.best[cur.id] ? `  ·  Rekor: ${state.best[cur.id]}` : "") : cur.desc || "", LW * 0.08, y + tw * 1.45 + fs * 1.8, { size: fs * 0.85, c: d.ink2 || "rgba(255,255,255,0.8)", font: d.font });
    T(d.hint || "◀ ▶ seç · A / Enter aç", LW * 0.08, LH - fs * 1.6, { size: fs * 0.8, c: d.ink2 || "rgba(255,255,255,0.7)", font: d.font });
  }
  function drawPane(it) {
    const d = cfg.dash;
    R(LW * 0.06, LH * 0.14, LW * 0.88, LH * 0.74, "rgba(0,0,0,0.55)");
    T(it.name, LW * 0.09, LH * 0.21, { size: fs * 1.3, b: true, c: "#fff", font: d.font });
    const lines = it.id === "saves" ? (Object.keys(state.best).length ? Object.entries(state.best).map(([k, v]) => `${GAME_INFO[k].name}: rekor ${v}`) : ["Henüz kayıt yok. Bir oyunda rekor yap."]) : it.lines || [];
    (cfg.save === "memcard" && it.id === "saves" ? [ctx.missing("memcard") ? "Hafıza kartı: takılı değil" : "Hafıza kartı: 1. yuvada", ""].concat(lines) : lines).forEach((l, i) => T(l, LW * 0.09, LH * 0.3 + i * fs * 1.6, { size: fs * 0.9, c: "#fff", font: d.font }));
    T("B / Esc: geri", LW * 0.09, LH * 0.84, { size: fs * 0.8, c: "rgba(255,255,255,0.7)", font: d.font });
  }
  function drawTitle(now) {
    R(0, 0, LW, LH, look.bg || "#000");
    if (!media()) { T(cfg.noMediaText || "Kartuş takılı değil", LW / 2, LH / 2, { a: "center", c: look.fg }); return; }
    const id = games[sel % games.length];
    T(GAME_INFO[id].name.toLocaleUpperCase("tr"), LW / 2, LH * 0.3, { a: "center", size: fs * 1.6, c: look.a, b: true });
    if (Math.floor(now / 500) % 2) T("START'a bas", LW / 2, LH * 0.55, { a: "center", c: look.fg });
    const hs = Math.max(5, fs * 0.6);
    g.font = `${hs}px ${font}`;
    const words = (lang === "en" ? screenEn(GAME_INFO[id].how) : GAME_INFO[id].how).split(" "), lines = [""];
    words.forEach((w) => { const t = lines[lines.length - 1] ? lines[lines.length - 1] + " " + w : w; if (g.measureText(t).width > LW * 0.9 && lines[lines.length - 1]) lines.push(w); else lines[lines.length - 1] = t; });
    lines.forEach((l, i) => T(l, LW / 2, LH * 0.66 + i * hs * 1.4, { a: "center", size: hs, c: look.fg }));
    if (games.length > 1) T("SELECT: oyun değiştir", LW / 2, LH * 0.84, { a: "center", size: Math.max(5, fs * 0.6), c: look.b });
    if (state.best[id]) T(`REKOR ${state.best[id]}`, LW / 2, LH * 0.94, { a: "center", size: Math.max(5, fs * 0.7), c: look.fg });
  }

  const api = {
    state,
    emuHost: () => (phase === "emu" ? host : null),
    cpuKind: cfg.emu?.kind === "gb" ? "sm83" : "6502",
    boot() {
      touchKey=null;
      phase="boot"; t0=performance.now(); game=null; sel=0; pane=null;
      for(const keys of [held,pressed]) for(const k in keys) delete keys[k];
      Object.assign(state,{started:false,inGame:false,sel:0,best:readScores(),saved:false,saveFailed:false,over:false,score:0});
    },
    off() { host?.stop(); host = null; state.emu = null; phase = "off"; game = null; },
    frame(now) {
      g.setTransform(SC, 0, 0, SC, 0, 0);
      const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
      if (phase === "off") { R(0, 0, LW, LH, "#000"); return true; }
      if (phase === "boot") {
        const p = Math.max(0, Math.min(1, (now - t0) / (cfg.bootMs || 2000)));
        if (cfg.boot) cfg.boot(g, LW, LH, p, now); else R(0, 0, LW, LH, "#000");
        if (p >= 1) {
          state.started = true;
          if (cfg.direct) { if (media()) { gid = games[0]; begin(); } else phase = "title"; }
          else if (cfg.dash) phase = "dash";
          else phase = "title";
        }
        return true;
      }
      if (phase === "emu") { g.setTransform(1, 0, 0, 1, 0, 0); host.draw(g, ctx.W, ctx.H, now); return true; }
      if (phase === "title") drawTitle(now);
      else if (phase === "dash") drawDash(now);
      else if (phase === "load") {
        R(0, 0, LW, LH, cfg.dash?.loadBg || "#000");
        const p = 1 - (loadEnd - now) / loadMs();
        T(cfg.loadText || "Yükleniyor...", LW / 2, LH / 2, { a: "center", c: "#fff", font: cfg.dash?.font });
        R(LW * 0.3, LH * 0.6, LW * 0.4 * Math.min(1, p), 4, "#fff");
        if (now >= loadEnd) begin();
      } else if (phase === "game") {
        const I = {}; for (const k in held) I[k] = held[k] > now;
        if(touchKey) I[touchKey]=true;
        if (!state.over) { game.update(dt, I, pressed); state.score = game.score; if (game.over) gameOver(); }
        for (const k in pressed) delete pressed[k];
        game.draw(g);
        g.shadowBlur = 0;
        if (!cfg.noScore) T(`${game.score}`, LW / 2, fs * 1.2, { a: "center", c: look.fg, b: true });
        if (state.over) {
          R(LW * 0.15, LH * 0.35, LW * 0.7, LH * 0.3, "rgba(0,0,0,0.75)");
          T("OYUN BİTTİ", LW / 2, LH * 0.44, { a: "center", c: look.a || "#fff", b: true });
          T(cfg.noScore ? "START: yeniden" : `Skor ${game.score} · START: yeniden`, LW / 2, LH * 0.56, { a: "center", size: Math.max(5, fs * 0.7), c: "#fff" });
        }
      }
      if (state.overlay && cfg.overlayDraw) cfg.overlayDraw(g, LW, LH);
      return true;
    },
    key(k) {
      if (k.key === "RomYukle" || k.key === "RomDemo") { runRom(k.key === "RomDemo" ? "demo" : "file"); return true; }
      const b = KEYMAP[k.key] || KEYMAP[k.key?.toLowerCase?.()];
      if (!b || phase === "off" || phase === "boot") return !!b;
      const now = performance.now();
      if (phase === "emu") { if (b === "menu") exitRom(); else if (!k.physical) host?.press(b); return true; }
      if (phase === "game") {
        if (b === "menu") { toMenu(); tone(440, 0.04); return true; }
        if (b === "start" && state.over) { begin(); return true; }
        held[b] = now + 200; pressed[b] = true; return true;
      }
      if (phase === "title") {
        if (b === "select") { sel = (sel + 1) % games.length; tone(880, 0.03); }
        if ((b === "start" || b === "a") && media()) { start(games[sel % games.length]); tone(660, 0.06); }
        return true;
      }
      if (phase === "dash") {
        const list = items();
        if (pane) { if (b === "b" || b === "menu") pane = null; return true; }
        if (b === "right" || b === "down") sel = Math.min(list.length - 1, sel + 1);
        if (b === "left" || b === "up") sel = Math.max(0, sel - 1);
        state.sel = sel;
        if (b === "left" || b === "right" || b === "up" || b === "down") tone(1200, 0.015, { vol: 0.02 });
        if (b === "a" || b === "start") {
          const it = list[sel];
          if (it.game) { if (!media()) { ctx.toast(ctx.missing("storage") ? (lang==="en"?"Storage missing":"Depolama yok") : cfg.noMediaText || "Disk takılı değil."); return true; } start(it.id); }
          else if (it.run) { if (!state.dashOpened.includes(it.id)) state.dashOpened.push(it.id); it.run(api); }
          else { pane = it; if (!state.dashOpened.includes(it.id)) state.dashOpened.push(it.id); }
          tone(990, 0.04, { vol: 0.03 });
        }
        return true;
      }
      return true;
    },
    pointer(type, px, py) {
      const x = px / SC, y = py / SC;
      if(type==="up"){touchKey=null;return;}
      if(phase==="game"&&!state.over&&(type==="down"||type==="move"&&touchKey)){
        const b=x<LW/3?(y<LH/3?"up":y>LH*2/3?"down":"left"):x>LW*2/3?(y<LH/3?"up":y>LH*2/3?"down":"right"):"a";
        if(touchKey!==b){pressed[b]=true;held[b]=performance.now()+80;}
        touchKey=b;
        return;
      }
      if (type !== "down") return;
      if (phase === "emu") { const b = x < LW / 3 ? (y < LH / 3 ? "up" : y > LH * 2 / 3 ? "down" : "left") : x > LW * 2 / 3 ? (y < LH / 3 ? "up" : y > LH * 2 / 3 ? "down" : "right") : y > LH * 0.8 ? "start" : "a"; host?.press(b); return; }
      if (phase === "game" && state.over) begin(); else if (phase === "title") api.key({ key: "Enter" });
      else if (phase === "dash") {
        if (pane) { pane = null; return; }
        const d = cfg.dash, tw = LW * (d.tile || 0.16), gap = tw * 0.12, x0 = LW * 0.08 - Math.max(0, sel - 3) * (tw + gap);
        const i = Math.floor((x - x0) / (tw + gap));
        if (y > LH * 0.3 && y < LH * 0.36 + tw * 1.2 && i >= 0 && i < items().length) { if (i === sel) api.key({ key: "Enter" }); else { sel = i; state.sel = i; } }
      }
    },
    action(a) {
      if (a === "overlay") { state.overlay = !state.overlay; ctx.toast(state.overlay ? "Renkli plastik kaplama ekrana yapıştırıldı." : "Kaplama çıkarıldı."); }
      else if (a === "reset" && phase === "emu") host?.reset();
      else if (a === "reset") { if (phase !== "off") { toMenu(); if (cfg.direct && media()) { gid = games[0]; begin(); } } }
      else cfg.onAction?.(a, api);
    },
    start, toMenu, runRom, exitRom,
    get phase() { return phase; }, get game() { return game; },
    play(id) { start(id || games[0]); if (phase === "load") { loadEnd = performance.now(); } },
    finishDemo(id,minimum=3) {
      if(!media() || !games.includes(id))return;
      start(id);
      if(phase==="load")begin();
      api.cheat(Math.max(minimum,(state.best[id]||0)+1));
      api.end();
    },
    cheat(n) { if (game) { game.score = n; state.score = n; } },
    end() { if (game) { game.over = true; state.score = game.score; gameOver(); } },
  };
  const frame0 = api.frame;
  api.frame = (now) => {
    const r = frame0(now);
    if (cfg.fx?.().gray && phase !== "off") {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.filter = "grayscale(1)"; g.drawImage(g.canvas, 0, 0); g.filter = "none";
    }
    return r;
  };
  return api;
}

/** A gamepad with clickable buttons. style: "stick" | "pad" | "modern" */
export function controller(style = "pad", color = 0x2b2b2b) {
  const c = group();
  const m = mat(color, 0.5);
  const keyY = style==="pad"?1.13:1.73;
  const btn = (k, x, z, col = 0xbb2a2a, r = 0.55) => { const b = cyl(r, 0.4, mat(col, 0.4), 16, x, keyY, z); tag(b, { key: k }); c.add(b); return b; };
  const dpad = (x, z) => {
    [["ArrowUp", 0, -0.8], ["ArrowDown", 0, 0.8], ["ArrowLeft", -0.8, 0], ["ArrowRight", 0.8, 0]].forEach(([k, dx, dz]) => { const b = box(0.75, 0.4, 0.75, mat(0x151515, 0.5), x + dx, keyY, z + dz, 0.08); tag(b, { key: k }); c.add(b); });
    c.add(box(0.75, 0.38, 0.75, mat(0x151515, 0.5), x, keyY, z, 0.05));
  };
  if (style === "dial") {
    // Knobs and their position marks map to opposite directions in the exercise.
    c.add(box(9,2.6,5,m,0,1.3,0,.28));
    for(const [x,z,r,a,b] of [[-3,0,1.08,"ArrowLeft","ArrowRight"],[0,0,.74,"ArrowUp","ArrowDown"],[3,0,1.08,"ArrowUp","ArrowDown"]]){
      const knob=cyl(r,1.12,M.slot,32,x,3.16,z);
      tag(knob,{key:a});c.add(knob);
      const stripe=box(r,.06,.17,mat(0xf6eede,.4),x+r*.45,3.74,z,.02);
      tag(stripe,{key:b});c.add(stripe);
    }
  } else if (style === "remote") {
    c.add(box(14.5,1.6,3.6,m,0,.8,0,.44));
    dpad(-5.15,0);
    btn("Enter",0,0,0x82858d,.4);
    btn(" ",5.45,0,0x37688a);
    btn("x",3.8,0,0x707580);
  } else if (style === "stick") {
    c.add(box(4.6, 1.6, 4.6, m, 0, 0.8, 0, 0.3));
    const s = cyl(0.35, 3.4, mat(0x111111, 0.5), 12, 0, 3.2, 0); tag(s, { key: "ArrowUp" }); c.add(s);
    const top = cyl(0.6, 0.6, mat(0x111111, 0.5), 12, 0, 4.9, 0); tag(top, { key: "ArrowUp" }); c.add(top);
    btn(" ", -1.6, -1.6, 0xc0392b, 0.6).position.y=1.76;
    [["ArrowLeft", -1.9, 0.6], ["ArrowRight", 1.9, 0.6], ["ArrowDown", 0, 1.9]].forEach(([k, x, z]) => { const b = box(0.6, 0.3, 0.6, mat(0x333333, 0.5), x, 1.7, z, 0.1); tag(b, { key: k }); c.add(b); });
  } else if (["three","four","six","n64"].includes(style)) {
    const shell=style==="n64";
    c.add(box(13,1.6,5.1,m,0,.8,0,1.1));
    dpad(-4.25,0);
    if(shell){
      for(const x of [-4.8,0,4.8])c.add(box(2.6,1.5,5,m,x,.75,3.1,.9));
      c.add(cyl(.65,.55,M.slot,22,0,1.8,2.15));
    }
    const keys=style==="three"?[[2.25,.45],[3.6,0],[4.95,-.45]]:
      style==="four"?[[3.7,1.1],[4.9,0],[2.5,0],[3.7,-1.1]]:
        [[2.3,.72],[3.6,.72],[4.9,.72],[2.3,-.72],[3.6,-.72],[4.9,-.72]];
    keys.forEach(([x,z],i)=>btn([" ","x","Tab","ArrowUp","ArrowLeft","ArrowRight"][i],x,z,[0xaa4141,0x3963a1,0x286454,0xd3a13a][i%4],.46));
    btn("Enter",0,-.6,0x606265,.43);
  } else if (style === "pad") {
    c.add(box(10, 1.0, 4.4, m, 0, 0.5, 0, 0.4));
    dpad(-3, 0.2); btn("x", 2.4, 0.6); btn(" ", 3.8, 0.2);
    const sel = box(0.9, 0.3, 0.35, mat(0x555555, 0.5), -0.6, 0.95, 0.6, 0.12); tag(sel, { key: "Tab" }); c.add(sel);
    const st = box(0.9, 0.3, 0.35, mat(0x555555, 0.5), 0.6, 0.95, 0.6, 0.12); tag(st, { key: "Enter" }); c.add(st);
  } else {
    c.add(box(11, 1.6, 5, m, 0, 0.8, 0, 1.2));
    c.add(box(3, 1.4, 4, m, -4.4, 0.7, 2.2, 1.2)); c.add(box(3, 1.4, 4, m, 4.4, 0.7, 2.2, 1.2));
    dpad(-3.6, -0.4);
    [[" ", 3.6, 0.6, 0x2e7d32], ["x", 4.6, -0.4, 0xc62828], ["Enter", 3.6, -1.4, 0x1565c0]].forEach(([k, x, z, col]) => btn(k, x, z, col, 0.42));
    [-1.4, 1.4].forEach((x) => { c.add(cyl(0.6, 0.5, mat(0x111111, 0.5), 16, x, 1.7, 1.2)); });
    const h = cyl(0.4, 0.3, mat(0x777777, 0.4), 16, 0, 1.7, -0.9); tag(h, { key: "Escape" }); c.add(h);
  }
  return c;
}

const PART_TEXT = {
  cpu: { name: "İşlemci", like: "Beyin.", out: "İşlemci yok: konsol açılmaz.", effect: "dead" },
  gpu: { name: "Grafik yongası", like: "Ressam.", out: "Grafik yongası yok: ekran boş kalır.", effect: "noScreen" },
  ram: { name: "Bellek", like: "Masa.", out: "Bellek yok: konsol açılmaz.", effect: "dead" },
  cart: { name: "Oyun kartuşu", like: "Takılan kitap.", out: "Kartuş yok: oyun yüklenemez." },
  disc: { name: "Oyun diski", like: "Okunan plak.", out: "Disk yok: menü açılır ama oyun başlamaz." },
  memcard: { name: "Hafıza kartı", like: "Kayıt defteri.", out: "Hafıza kartı yok: rekorlar kaydedilemez." },
  storage: { name: "Depolama (disk/SSD)", like: "Çekmece." },
  psu: { name: "Güç kaynağı", like: "Enerji santrali.", out: "Güç kaynağı yok: konsol hiç açılmaz.", effect: "dead" },
  fan: { name: "Fan ve soğutucu", like: "Klima." },
};

/**
 * spec: { screen: {lw, lh, scale, size}, os: consoleOS cfg, body: { w, h, d, color, top, media, parts:[{id,label,x,z,s,kind}] },
 *         tv: "crt"|"flat", pad: "stick"|"pad"|"modern", padColor, tour, tourOrder, lessons, simNote, build, views }
 */
export function consoleDevice(spec) {
  const sc = spec.screen.scale || 1;
  const W = Math.round(spec.screen.lw * sc), H = Math.round(spec.screen.lh * sc);
  const order = spec.tourOrder || spec.body?.parts.map((p) => p.id) || [];
  return {
    consoleProfile:{media:spec.os.media,install:!!spec.os.install,save:spec.os.save||"volatile",rom:!!spec.os.emu,
      games:spec.os.games||["raket"],hand:!!spec.body?.layout||spec.build===buildHandConsole,body:spec.body},
    screen: { w: W, h: H, size: spec.screen.size, aspect: spec.screen.lw / spec.screen.lh },
    build({ scr }) { return spec.build ? spec.build(scr, spec) : buildConsole(scr, spec); },
    createOS(ctx) {
      // part lab: the chosen options' load multipliers and black-and-white picture
      const fx = spec.swaps ? () => {
        let load = 1, gray = false;
        for (const [p, opts] of Object.entries(spec.swaps)) { const o = opts.find((x) => x.id === ctx.swap?.(p)); if (o?.load) load *= o.load; if (o?.gray) gray = true; }
        return { load, gray };
      } : null;
      return consoleOS(ctx, { ...spec.os, lw: spec.screen.lw, lh: spec.screen.lh, fx });
    },
    simNote: spec.simNote,
    simNoteEn: spec.simNoteEn,
    panel: spec.cpuPanel ? emuCpuPanel : undefined,
    views: spec.views || { genel: { pos: [40, 42, 70], target: [0, 14, 0] }, ekran: { pos: [0, 24, 40], target: [0, 22, -10] } },
    minDistance: spec.minDistance ?? 12,
    spotBase: spec.spotBase || [30, 14],
    runsOpen: spec.runsOpen,
    special: (spec.special || [["◀", "ArrowLeft"], ["▲", "ArrowUp"], ["▼", "ArrowDown"], ["▶", "ArrowRight"], ["A", " "], ["Start", "Enter"], ["Menü", "Escape"]])
      .concat(spec.os.emu ? [...((spec.special || []).some((x) => x[1] === "x") ? [] : [["B", "x"]]), ["Demo ROM", "RomDemo"], ["ROM yükle…", "RomYukle"]] : []),
    tour: [...order, ...Object.keys(spec.swaps || {}).filter((p) => !order.includes(p))]
      .map((p) => ({ part: p, ...PART_TEXT[p], ...(spec.tour?.[p] || {}), ...(spec.swaps?.[p] ? { swap: spec.swaps[p] } : {}) })),
    firstSteps: spec.firstSteps || [
      { t: spec.powerHint || "Konsolun güç düğmesine ya da <b>Aç</b>'a bas.", target: "power", check: (S) => S.on },
      { t: spec.bootHint || "Açılışı izle.", target: "screen", check: (S) => S.started },
    ],
    lessons: consoleLessons(spec),
  };
}

export function consoleLessons(spec) {
  const o = spec.os;
  const g0 = (o.games || ["raket"])[0];
  const L = [{ title: "İlk oyun", steps: [
    o.direct ? { t: "Oyun hemen başladı: bu konsolda menü yok.", check: (S) => S.played.length > 0 } :
      o.dash ? { t: "Menüde ◀ ▶ ile bir oyun seç, <b>A</b> (boşluk) ya da Enter ile başlat.", check: (S) => S.played.length > 0, doIt: (os) => os.play(g0) } :
        { t: "Başlık ekranında <b>START</b>'a (Enter) bas.", check: (S) => S.played.length > 0, doIt: (os) => os.play(g0) },
    { t: `${GAME_INFO[g0].how} ${o.noScore ? "Biraz oyna." : "3 puan topla."}`, check: (S) => (o.noScore ? S.played.length > 0 : S.score >= 3), doIt: (os) => os.cheat(3) },
    { t: o.dash ? "<b>Menü</b> (Esc) ile ana menüye dön." : "<b>Menü</b> (Esc) ya da konsoldaki Reset ile başa dön.", check: (S) => S.played.length > 0 && !S.inGame, doIt: (os) => os.toMenu() },
  ] }];
  if ((o.games || []).length > 1) L.push({ title: "Başka bir oyun", steps: [
    { t: o.dash ? "Menüden ikinci bir oyunu aç." : "Başlık ekranında <b>SELECT</b> (Tab) ile oyunu değiştir, START'a bas.", check: (S) => S.played.length > 1, doIt: (os) => os.play(o.games[1]) },
  ] });
  if (o.emu) L.push({ title: "Gerçek emülasyon", steps: [
    { t: `Şimdiye kadar oynadıkların görsel simülasyondu. Şimdi gerçek ${o.emu.system} kodu çalıştıralım: alttaki <b>Demo ROM</b> düğmesine bas. Bu, müze için yazılmış küçük bir ${o.emu.system} programı; gerçek işlemci komutları emülatörde tek tek çalışır.`, check: (S) => S.romsRun > 0, doIt: (os) => os.runRom("demo") },
    { t: "Yön tuşlarıyla topu gezdir, <b>A</b> (boşluk) ile arka plan rengini değiştir, <b>B</b> (x) ile eski rengine döndür.", ack: "Denedim" },
    { t: `Kendi ${o.emu.accept} dosyan varsa <b>ROM yükle…</b> ile açabilirsin. Dosya bilgisayarından dışarı gönderilmez; yalnızca sahip olduğun ya da serbestçe dağıtılan (homebrew) ROM'ları kullan.`, ack: "Anladım" },
    { t: "<b>Menü</b> (Esc) ile emülasyondan çık.", check: (S) => S.romsRun > 0 && !S.emu, doIt: (os) => os.exitRom() },
  ] });
  return L.concat(spec.lessons || []);
}

/** Living-room scene: TV at the back, console in front, controller on the floor. */
export function buildConsole(scr, spec) {
  const root = new THREE.Group();
  const parts = {};
  const b = spec.body;
  // TV
  let tv;
  if (spec.tv === "flat") { tv = lcdMonitor(scr, { sw: spec.screen.size[0], sh: spec.screen.size[1], color: 0x151515, stand: 0x222222 }); tv.obj.position.set(0, 0, -26); root.add(tv.obj); }
  else { tv = crtMonitor(scr, { w: spec.screen.size[0] + 14, h: spec.screen.size[1] + 14, d: 36, color: spec.tvColor ?? 0x5a3d26, bezel: 0x1a1a1a, sw: spec.screen.size[0], sh: spec.screen.size[1] }); tv.obj.position.set(0, 0, -30); root.add(tv.obj); }
  // console body: a hollow lower tray and a hollow upper shell (exploded-3d: no solid box around the parts)
  const con = group();
  const shell = mat(b.color, b.rough ?? 0.5, b.metal ?? 0.05);
  const topM = mat(b.top ?? b.color, b.rough ?? 0.5, b.metal ?? 0.05);
  const H0 = b.h * 0.45, ft = Math.min(0.5, b.h * 0.08), wt = Math.min(0.6, b.w * 0.04), R = b.r ?? 0.6;
  const walls = (g, m, y0, y1, yOff = 0) => {
    const wh = y1 - y0, yc = (y0 + y1) / 2 + yOff;
    g.add(box(b.w, wh, wt, m, 0, yc, b.d / 2 - wt / 2, Math.min(R, wt * 0.45)));
    g.add(box(b.w, wh, wt, m, 0, yc, -b.d / 2 + wt / 2, Math.min(R, wt * 0.45)));
    g.add(box(wt, wh, b.d - 2 * wt, m, b.w / 2 - wt / 2, yc, 0, Math.min(R, wt * 0.45)));
    g.add(box(wt, wh, b.d - 2 * wt, m, -b.w / 2 + wt / 2, yc, 0, Math.min(R, wt * 0.45)));
  };
  con.add(box(b.w, ft, b.d, shell, 0, ft / 2, 0, Math.min(R, ft * 0.45)));
  walls(con, shell, ft, H0);
  const inner = group();
  const pcb = board(b.w * 0.85, b.d * 0.8, { m: M.pcb }); pcb.position.y = ft; inner.add(pcb);
  const top = ft + 0.16; // the board's upper face
  let slot = null;
  (b.parts || []).forEach((p) => {
    let o, y = top;
    if (p.kind === "box") { o = box(p.s, p.h || p.s * 0.6, p.d || p.s, mat(p.color ?? 0x8a8f96, 0.5, 0.3), 0, 0, 0, 0.1); y = top + (p.h || p.s * 0.6) / 2; }
    else if (p.kind === "disc") {
      // the disc rests on the drive's spindle, above the chips
      o = cyl(p.s, 0.15, mat(0xd8dde3, 0.15, 0.9), 40, 0, 0, 0);
      inner.add(cyl(0.6, 0.7, mat(0x2a2a2a, 0.5, 0.4), 20, p.x, top + 0.35, p.z));
      y = top + 0.7 + 0.075;
    } else if (p.kind === "cart") {
      // the cartridge stands in an edge connector soldered to the board
      o = group(box(p.s, p.h || 6, 1.4, mat(p.color ?? 0x333333, 0.6), 0, (p.h || 6) / 2, 0, 0.2)); const l = label(p.label || "OYUN", p.s * 0.8, 1.2, { fg: "#eee", bg: "#7a2a2a" }); l.position.set(0, (p.h || 6) * 0.65, 0.72); o.add(l);
      inner.add(box(p.s + 0.8, 0.8, 2.0, mat(0x2a2a2a, 0.6), p.x, top + 0.4, p.z, 0.1));
      y = top + 0.8;
      slot = slot || { x: p.x, z: p.z, hw: p.s / 2 + 0.3, hd: 0.9 };
    } else o = squareChip(p.s, p.label || p.id.toUpperCase(), M.chip, 0.25);
    o.position.set(p.x, y, p.z);
    tag(o, { part: p.id }); parts[p.id] = o;
    inner.add(o);
  });
  con.add(inner);
  // upper shell: walls + a top plate (with the cartridge slot cut out). lidIn uses the console's own coordinates.
  const tt = Math.min(0.5, b.h * 0.08), pivotY = b.h * 0.725;
  const lidO = group(), lidIn = group();
  lidIn.position.y = -pivotY; lidO.position.y = pivotY; lidO.add(lidIn);
  walls(lidIn, topM, H0, b.h - tt);
  const plate = (x0, x1, z0, z1) => { if (x1 - x0 > 0.01 && z1 - z0 > 0.01) lidIn.add(box(x1 - x0, tt, z1 - z0, topM, (x0 + x1) / 2, b.h - tt / 2, (z0 + z1) / 2, Math.min(R, tt * 0.45, (x1 - x0) * 0.45, (z1 - z0) * 0.45))); };
  if (slot) {
    const W2 = b.w / 2, D2 = b.d / 2;
    plate(-W2, slot.x - slot.hw, -D2, D2); plate(slot.x + slot.hw, W2, -D2, D2);
    plate(slot.x - slot.hw, slot.x + slot.hw, slot.z + slot.hd, D2); plate(slot.x - slot.hw, slot.x + slot.hw, -D2, slot.z - slot.hd);
  } else plate(-b.w / 2, b.w / 2, -b.d / 2, b.d / 2);
  tag(lidO, { action: "lid" });
  con.add(lidO);
  if (b.stripe) {
    // a band on the outside of the lower tray
    const sh = b.h * 0.12, sy = H0 - sh / 2, sm = mat(b.stripe, 0.5), t = 0.05;
    con.add(box(b.w + 2 * t, sh, t, sm, 0, sy, b.d / 2 + t / 2, 0)); con.add(box(b.w + 2 * t, sh, t, sm, 0, sy, -b.d / 2 - t / 2, 0));
    con.add(box(t, sh, b.d, sm, b.w / 2 + t / 2, sy, 0, 0)); con.add(box(t, sh, b.d, sm, -b.w / 2 - t / 2, sy, 0, 0));
  }
  // switches on the top travel with the upper shell
  const pw = box(b.pw?.[2] ?? 2, 0.8, 1.2, mat(b.pwColor ?? 0x9a2a2a, 0.5), b.pw?.[0] ?? -b.w / 2 + 3, b.h + 0.4, b.pw?.[1] ?? b.d / 2 - 1.5, 0.2);
  tag(pw, { action: "power" });
  lidIn.add(pw);
  if (b.reset) { const rs = box(2, 0.8, 1.2, mat(0x444444, 0.5), -b.w / 2 + 6, b.h + 0.4, b.d / 2 - 1.5, 0.2); tag(rs, { act: "reset" }); lidIn.add(rs); }
  b.extra?.(con, parts, lidIn);
  con.position.set(b.x ?? 0, 0, b.z ?? 2);
  con.rotation.y = b.ry ?? 0;
  root.add(con);
  const pad = controller(spec.pad, spec.padColor);
  pad.position.set(spec.padPos?.[0] ?? 14, 0, spec.padPos?.[1] ?? 18);
  pad.rotation.y = -0.2;
  root.add(pad);
  spec.extra?.(root, parts);
  // cables: the controller into the console (front, or back on the oldest consoles; none when it is wireless) and the
  // console's video lead round the TV into its back
  if (!spec.wireless) root.add(cable({ obj: pad, side: "back", fy: 0.45, lead: 0.4 }, { obj: con, side: spec.padPort || "front", fx: 0.25, fy: 0.3 }, { r: 0.2, via: spec.padPort === "back" ? [[con.position.x - (b.w / 2 + 4), con.position.z + b.d / 2 + 2]] : [] }));
  {
    const tb = new THREE.Box3().setFromObject(tv.obj), cz = con.position.z - b.d / 2;
    // a CRT's tube narrows towards the back, so its jack is on the full-width front shell's side; a flat TV takes it in the back
    const tvEnd = spec.tv === "flat" ? { obj: tv.obj, side: "back", fx: 0.7, fy: 0.45 } : { obj: tv.obj, side: "right", fx: 0.8, fy: 0.12 };
    root.add(cable({ obj: con, side: "back", fx: 0.75, fy: 0.35 }, tvEnd, { r: 0.22, via: [[tb.max.x + 3, Math.min(cz - 3, tb.max.z + 3)]] }));
  }
  return {
    root, parts, screen: tv.screen, power: pw,
    // the upper shell lifts off, then is set down on the table beside the console, out of the parts' way
    lid: (p) => { const a = Math.min(1, p * 2), q = Math.max(0, p * 2 - 1), up = b.h * 1.2; lidO.position.set(-q * b.w * 1.1, pivotY + a * up - q * (up + b.h * 0.45), 0); },
    onPower: () => {},
  };
}

/**
 * Handheld console standing on a small stand: body with a screen, d-pad and buttons. o: { w, h, d, color, sw, sh, sy, sx,
 *  layout: "portrait" | "wide", grips: color (detachable side controllers), parts: [...], lean, dock: bool }
 */
export function buildHandConsole(scr, spec) {
  const o = spec.body;
  const root = new THREE.Group();
  const parts = {};
  const body = group();
  const shell = mat(o.color, o.rough ?? 0.5, o.metal ?? 0.05);
  body.add(box(o.w, o.h, o.d * 0.5, shell, 0, o.h / 2, o.d * 0.25, o.r ?? 0.8));
  body.add(box(o.sw + (o.bezel ?? 1.2), o.sh + (o.bezel ?? 1.2), 0.08, mat(o.bezelColor ?? 0x222222, 0.3), o.sx ?? 0, o.sy, o.d * 0.5 + 0.02, 0.2));
  const screen = screenSurface(o.sw, o.sh, scr, { kind: "lcd", offColor: o.offColor ?? 0x111111 });
  screen.mesh.position.set(o.sx ?? 0, o.sy, o.d * 0.5 + 0.08);
  body.add(screen.mesh);
  const z = o.d * 0.5 + 0.1;
  const key = (k, obj) => { tag(obj, { key: k }); body.add(obj); return obj; };
  const dp = (x, y, u) => {
    [["ArrowUp", 0, u], ["ArrowDown", 0, -u], ["ArrowLeft", -u, 0], ["ArrowRight", u, 0]].forEach(([k, dx, dy]) => key(k, box(u, u, 0.4, mat(0x1b1b1b, 0.5), x + dx, y + dy, z, 0.08)));
    body.add(box(u, u, 0.38, mat(0x1b1b1b, 0.5), x, y, z, 0.05));
  };
  const btn = (k, x, y, r, col) => { const b = cyl(r, 0.4, mat(col, 0.4), 18, x, y, z); b.rotation.x = Math.PI / 2; key(k, b); };
  const u = o.u ?? 0.8;
  if(o.layout==="landscape" || o.layout==="dual"){
    const dual=o.layout==="dual", y=o.h*(dual ? .25 : .5);
    dp(-o.w*.365,y,u);
    btn(" ",o.w*.395,y+.3,.44,0x434154);
    btn("x",o.w*.32,y-.3,.44,0x434154);
    if(dual){
      btn("Enter",o.w*.32,y+.87,.41,0x434154);
      btn("Tab",o.w*.395,y-.87,.41,0x434154);
      body.add(box(o.w,.36,.3,mat(0x777c88,.4),0,o.h/2,z,.1));
      // Four active touch zones on the lower display.
      body.add(box(6.6,.12+4.8,.1,M.slot,0,y,z,.04));
      for(const [k,x,dy,a] of [["ArrowUp",0,1.18,0],["ArrowDown",0,-1.18,Math.PI],
          ["ArrowLeft",-1.8,0,Math.PI/2],["ArrowRight",1.8,0,-Math.PI/2]]){
        key(k,box(1.64,1.54,.13,mat(0x36657c,.45),x,y+dy,z+.09,.05));
        for(const side of [-1,1]){
          const stroke=box(.48,.095,.06,mat(0xeffaf5,.4),x+side*.16*Math.cos(a),y+dy+side*.16*Math.sin(a),z+.18,.02);
          stroke.rotation.z=a-side*.75;key(k,stroke);
        }
      }
    }else{
      key("Tab",box(.85,.36,.23,M.slot,-.68,.61,z,.08));
      key("Enter",box(.85,.36,.23,M.slot,.68,.61,z,.08));
    }
  } else if (o.layout === "wide") {
    // detachable side controllers
    const gw = o.gw ?? 3.2;
    [-1, 1].forEach((sd) => body.add(box(gw, o.h, o.d * 0.6, mat(sd < 0 ? o.grips?.[0] ?? 0x00a2e8 : o.grips?.[1] ?? 0xff3c28, 0.45), sd * (o.w / 2 + gw / 2), o.h / 2, o.d * 0.25, o.r ?? 0.8)));
    const lx = -(o.w / 2 + gw / 2), rx = o.w / 2 + gw / 2;
    body.add(cyl(0.7, 0.6, mat(0x222222, 0.5), 18, lx, o.h * 0.68, z).rotateX(Math.PI / 2));
    dp(lx, o.h * 0.35, u);
    btn(" ", rx + u, o.h * 0.68, u * 0.5, 0x2a2a2a); btn("x", rx, o.h * 0.68 - u, u * 0.5, 0x2a2a2a); btn("Enter", rx, o.h * 0.68 + u, u * 0.5, 0x2a2a2a);
    body.add(cyl(0.7, 0.6, mat(0x222222, 0.5), 18, rx, o.h * 0.35, z).rotateX(Math.PI / 2));
    key("Escape", box(0.6, 0.6, 0.3, mat(0x555555, 0.4), rx - 0.8, o.h * 0.15, z, 0.2));
    key("Tab", box(0.6, 0.6, 0.3, mat(0x555555, 0.4), lx + 0.8, o.h * 0.15, z, 0.2));
  } else {
    dp(-o.w * 0.25, o.h * 0.3, u);
    btn(" ", o.w * 0.33, o.h * 0.33, u * 0.6, o.ab ?? 0x8a1a4a); btn("x", o.w * 0.16, o.h * 0.27, u * 0.6, o.ab ?? 0x8a1a4a);
    key("Tab", box(1.4, 0.4, 0.3, mat(0x666666, 0.5), -o.w * 0.1, o.h * 0.12, z, 0.15));
    key("Enter", box(1.4, 0.4, 0.3, mat(0x666666, 0.5), o.w * 0.1, o.h * 0.12, z, 0.15));
  }
  // inside, facing the back cover: the board lies against the front shell (z = 0), chips on its back,
  // the rest either beside the board or behind it (exploded-3d rule 1: nothing passes into anything)
  const inner = group(), TB = 0.16;
  const pcb = board(o.w * 0.8, o.h * 0.5, { m: M.pcb }); pcb.rotation.x = -Math.PI / 2; pcb.position.set(0, o.h * 0.5, 0); inner.add(pcb);
  const onBoard = (x, y, hw, hh) => Math.abs(x) - hw < o.w * 0.4 && Math.abs(y - o.h * 0.5) - hh < o.h * 0.25;
  let deep = TB, slots = [];
  (o.parts || []).forEach((p) => {
    let ob, t, hw = p.s / 2, hh;
    if (p.kind === "cart") { hh = (p.h || 5) / 2; t = 0.8; ob = group(box(p.s, p.h || 5, t, mat(p.color ?? 0x666666, 0.6), 0, 0, 0, 0.2)); }
    else if (p.kind === "box") { hh = (p.h || p.s) / 2; t = 0.4; ob = box(p.s, p.h || p.s, t, mat(p.color ?? 0x3a3f4a, 0.6), 0, 0, 0, 0.1); }
    else { hh = p.s / 2; t = 0.12; ob = squareChip(p.s, p.label || p.id.toUpperCase(), M.chip, t); ob.rotation.x = -Math.PI / 2; }
    const z0 = onBoard(p.x, p.y, hw, hh) ? -TB : 0;
    deep = Math.max(deep, -z0 + t);
    ob.position.set(p.x, p.y, p.kind === "chip" || !p.kind ? z0 : z0 - t / 2);
    if (p.kind === "cart" && p.y + hh > o.h - 0.2) slots.push({ x: p.x, hw: hw + 0.15 });
    tag(ob, { part: p.id }); parts[p.id] = ob;
    inner.add(ob);
  });
  body.add(inner);
  // back cover: a tray (plate + rim), hollow; a cartridge that stands out of the top gets a gap in the rim
  const zIn = -deep - 0.04, zOut = Math.min(-o.d * 0.45, zIn - 0.1), z0 = -o.d * 0.2, rimT = Math.min(0.3, o.w * 0.03);
  const backM = mat(o.back ?? o.color, o.rough ?? 0.5, o.metal ?? 0.05);
  const back = group();
  back.add(box(o.w, o.h, zIn - zOut, backM, 0, 0, (zIn + zOut) / 2 - z0, Math.min(o.r ?? 0.8, (zIn - zOut) * 0.45)));
  const rz = zIn / 2 - z0, rh = -zIn, W2 = o.w / 2;
  const rimTop = (x0, x1) => { if (x1 - x0 > 0.01) back.add(box(x1 - x0, rimT, rh, backM, (x0 + x1) / 2, o.h / 2 - rimT / 2, rz, 0.02)); };
  let x = -W2;
  for (const g of slots.sort((a, b) => a.x - b.x)) { rimTop(x, g.x - g.hw); x = g.x + g.hw; }
  rimTop(x, W2);
  back.add(box(o.w, rimT, rh, backM, 0, -o.h / 2 + rimT / 2, rz, 0.02));
  back.add(box(rimT, o.h - 2 * rimT, rh, backM, W2 - rimT / 2, 0, rz, 0.02));
  back.add(box(rimT, o.h - 2 * rimT, rh, backM, -W2 + rimT / 2, 0, rz, 0.02));
  back.position.set(0, o.h / 2, z0);
  tag(back, { action: "lid" });
  body.add(back);
  const pw = box(1.2, 0.4, 0.5, mat(0x444444, 0.5), -o.w / 2 + 1.4, o.h + 0.2, o.d * 0.25, 0.1); // on the front shell's top edge
  tag(pw, { action: "power" });
  body.add(pw);
  body.rotation.x = -(o.lean ?? 0.3);
  body.position.set(0, 1.2, 0);
  root.add(box(Math.min(o.w * 0.8, 12), 1.2, 5, mat(0x3b3b3b, 0.6), 0, 0.6, -1, 0.3));
  root.add(body);
  spec.extra?.(root, parts, body);
  return {
    root, parts, screen, power: pw, body,
    // parts come out through the open back (and a little upwards, clear of the stand)
    outDir: () => ({ dir: new THREE.Vector3(0, 0, -1).applyQuaternion(body.getWorldQuaternion(new THREE.Quaternion())).add(new THREE.Vector3(0, o.outUp ?? 1.5, 0)).normalize(), dist: Math.max(8, o.h) }),
    // the cover comes off backwards, then is set down beside the console (past the side grips)
    lid: (p) => { const a = Math.min(1, p * 2), q = Math.max(0, p * 2 - 1); back.position.set(q * (o.w * 1.1 + (o.layout === "wide" ? 2 * (o.gw ?? 3.2) : 0)), o.h / 2, z0 - a * o.d * 1.5); back.rotation.y = q * 0.3; },
    onPower: () => {},
  };
}

export { THREE, M, mat, box, cyl, group, label, tag, keyRows, squareChip, board, screenSurface };
