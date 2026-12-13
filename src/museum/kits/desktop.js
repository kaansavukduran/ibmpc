// A small window manager that plays every desktop era: BIOS POST and setup, DOS/Unix text mode,
// boot splash, then a desktop with windows, menus and a handful of working apps sharing one file system.
import { pcFont } from "./pcfont.js";
import { ShellSession, TermBuf } from "./terminal.js";
import { VFS } from "../../apps/terminal/src/shell/vfs.ts";
import { THEMES, drawFrame, titleButtons, clientRect, fillSpec, drawIcon, bevel } from "./themes.js";
import { Bios, roundRect } from "./bios.js";
import { tone } from "./sound.js";
import { lang } from "../i18n.js";
import { screenEn } from "../screen-en.js";
const screenEnText = (t) => (lang === "en" ? screenEn(t) : t);

export const APP_NAMES = {
  term: "Terminal", notes: "Not Defteri", files: "Dosyalar", calc: "Hesap Makinesi", paint: "Çizim",
  mines: "Mayın Tarlası", about: "Bu Bilgisayar", settings: "Görünüm", browser: "Tarayıcı", trash: "Çöp",
  ball: "Top", piano: "Müzik", puzzle: "Bulmaca", taskmgr: "Görev Yöneticisi", assistant: "Asistan",
};

const TERM_COLORS = {
  bash: ["#d3d7cf", "#300a24"], sh: ["#c0c0c0", "#000"], fish: ["#d3d7cf", "#1d1f21"], zsh: ["#000", "#fff"],
  cmd: ["#c0c0c0", "#000"], ps5: ["#eeedf0", "#012456"], ps7: ["#cccccc", "#0c0c0c"],
};

/**
 * cfg: {
 *   lw, lh: logical resolution; theme: key of THEMES
 *   post: Bios config (or null), splash: (g, w, h, p) => void, splashMs
 *   text: { shell, motd, msgs[], launch: "win" } text mode before (or instead of) the desktop
 *   shell: terminal kind inside the desktop, termName
 *   apps: [...app ids], icons: [...app ids on the desktop], names: {id: label}
 *   about: [lines], user, host, home, docsDir
 * }
 */
export function desktopOS(ctx, cfg) {
  const LW = cfg.lw, LH = cfg.lh, SC = ctx.W / LW;
  const T = THEMES[cfg.theme];
  const g = ctx.g;
  const names = { ...APP_NAMES, ...(cfg.names || {}) };
  const bios = cfg.post ? new Bios(ctx, cfg.post) : null;
  const user = cfg.user || "dunya";
  const state = {
    posted: false, setupSeen: false, setupSaved: false, bootFail: null, fatal: null, desktop: false, textMode: false,
    opened: [], moved: false, closed: false, minimized: false, saved: false, cmds: [], drew: false, calc: null, mines: null,
    wall: false, menu: false, shutdown: false, launched: false, started: false,
  };
  let phase = "off", t0 = 0, splashAt = 0;
  let wins = [], nextId = 1, menu = null, drag = null, sel = null, mouse = null, lastTap = { t: 0, k: null };
  let wall = ctx.store.get("wall", 0);
  let fs = null, term = null, textTerm = null;
  const home = cfg.home || (cfg.shell === "cmd" || cfg.shell?.startsWith("ps") ? `/Users/${user}` : cfg.shell === "zsh" ? `/Users/${user}` : `/home/${user}`);
  const docsDir = cfg.docsDir || `${home}/Belgeler`;

  // ---------- file system shared by Terminal, Files and Notes ----------
  function ensureFs() {
    if (fs) return fs;
    if (cfg.shell) {
      term = new ShellSession(cfg.shell, { user, cols: termCols(), rows: termRows(), host: cfg.host, onCmd: onCmd, init: cfg.fsInit, cwd: cfg.termCwd,
        buf: new TermBuf(termCols(), termRows(), { fg: TERM_COLORS[cfg.shell][0], bg: TERM_COLORS[cfg.shell][1] }), motd: cfg.termMotd });
      fs = term.sh.fs;
      persistShell(term, "disk-term");
    } else {
      fs = new VFS();
      fs.asRoot = true;
      fs.mkdir(home, true);
    }
    try { fs.mkdir(docsDir, true); } catch { /* exists */ }
    if (cfg.fsInit && !term) { const r0 = fs.asRoot; fs.asRoot = true; try { cfg.fsInit(fs); } finally { fs.asRoot = r0; } }
    const docs = ctx.store.get("docs", {});
    const wasRoot = fs.asRoot; fs.asRoot = true;
    for (const [p, txt] of Object.entries(docs)) { try { fs.mkdir(p.slice(0, p.lastIndexOf("/")), true); fs.writeFile(p, txt); } catch { /* skip */ } }
    if (!Object.keys(docs).length && cfg.sampleDoc) { try { fs.writeFile(`${docsDir}/beni-oku.txt`, cfg.sampleDoc); } catch { /* skip */ } }
    fs.asRoot = wasRoot;
    return fs;
  }
  function onCmd({ line }) { if (line) state.cmds.push(line); savers.forEach((f) => f(true)); ctx.redraw(); }

  // ---------- S4: files made in a shell survive a reload ----------
  // What differs from the starting disk (made by fsInit on every boot) is stored; deleting one of the starting files
  // is therefore not remembered. Each shell session (text prompt, desktop terminal) has its own disk.
  const savers = new Set();
  function listFs(fs) {
    const dirs = new Set(), files = new Map();
    const walk = (n, path) => { for (const [name, c] of n.children) { const p = `${path}/${name}`;
      if (c.type === "dir") { dirs.add(p); walk(c, p); } else if (c.type === "file") files.set(p, c.content ?? ""); } };
    walk(fs.root, "");
    return { dirs, files };
  }
  function persistShell(sess, key) {
    const fs = sess.fs, base = listFs(fs);
    const saved = ctx.store.get(key, null);
    if (saved) {
      const put = (fn) => { try { fn(); } catch { const r = fs.asRoot; fs.asRoot = true; try { fn(); } catch { /* skip */ } finally { fs.asRoot = r; } } };
      for (const d of saved.dirs || []) put(() => fs.mkdir(d, true));
      for (const [p, c] of Object.entries(saved.files || {})) put(() => { fs.mkdir(p.slice(0, p.lastIndexOf("/")) || "/", true); fs.writeFile(p, c); });
    }
    let timer = 0;
    const saveNow = () => {
      clearTimeout(timer);
      const now = listFs(fs);
      const json = { dirs: [...now.dirs].filter((d) => !base.dirs.has(d)), files: {} };
      for (const [p, c] of now.files) if (base.files.get(p) !== c) json.files[p] = c;
      if (JSON.stringify(json).length < 300000) ctx.store.set(key, json);
    };
    const save = (soon) => { clearTimeout(timer); if (soon) timer = setTimeout(saveNow, 600); else saveNow(); };
    savers.add(save);
    return save;
  }
  addEventListener("pagehide", () => savers.forEach((f) => f()));
  const termFs = () => cfg.termFs || Math.max(11, Math.round(LH / 40));
  const termCols = () => Math.min(80, Math.floor((LW * 0.82) / (termFs() * 0.6)));
  const termRows = () => Math.min(24, Math.floor((LH * 0.6) / (termFs() * 1.25)));

  // ---------- desktop geometry ----------
  const top = () => (["menubar", "dock", "amiga"].includes(T.bar) ? T.barH : 0);
  const bottom = () => (T.bar === "taskbar" ? T.barH : T.bar === "dock" ? 64 : T.bar === "iconbar" ? T.barH : 0);
  const area = () => ({ x: 0, y: top(), w: LW, h: LH - top() - bottom() });
  const iconList = () => (cfg.icons || ["files", "notes", "term"]).filter((a) => a !== "term" || cfg.shell);
  function iconPos(i) {
    const a = area(), step = Math.max(56, Math.round(LH / 9));
    if (T.iconSide === "right") return { x: LW - 74, y: a.y + 12 + i * step };
    if (T.iconSide === "bottom") return { x: 10 + i * 70, y: LH - T.barH + 4 };
    return { x: 8, y: a.y + 10 + i * step };
  }

  // ---------- apps ----------
  const APPS = {
    term: () => {
      ensureFs();
      const f = termFs();
      const [fg, bg] = TERM_COLORS[cfg.shell] || TERM_COLORS.bash;
      return {
        title: cfg.termName || names.term, w: term.buf.cols * f * 0.6 + 12, h: term.buf.rows * f * 1.25 + 10,
        draw(g2, w, h) {
          g2.fillStyle = bg; g2.fillRect(0, 0, w, h);
          term.buf.dfg = fg;
          term.buf.draw(g2, 6, 4, f * 0.6, f * 1.25, `${f}px "DejaVu Sans Mono", Consolas, "Courier New", monospace`);
        },
        key(k) { return term.key(k); },
      };
    },
    notes: (path) => {
      ensureFs();
      let text = "", file = path || null;
      if (file) { try { text = fs.readFile(file); } catch { text = ""; } }
      const app = {
        get title() { return `${names.notes}${file ? " - " + file.split("/").pop() : ""}`; },
        w: Math.min(LW * 0.6, 460), h: Math.min(LH * 0.55, 300),
        draw(g2, w, h) {
          toolbar(g2, w, ["Kaydet", "Yeni"]);
          g2.fillStyle = T.mono ? "#fff" : "#fff"; g2.fillRect(0, 22, w, h - 22);
          g2.fillStyle = "#000"; g2.font = `${T.fs}px ${T.font}`; g2.textBaseline = "top";
          const lh = T.fs + 4;
          const lines = wrap(g2, text, w - 12);
          const startL = Math.max(0, lines.length - Math.floor((h - 28) / lh));
          lines.slice(startL).forEach((l, i) => g2.fillText(l, 6, 26 + i * lh));
          if (Math.floor(performance.now() / 500) % 2 === 0) {
            const last = lines[lines.length - 1] || "";
            g2.fillRect(6 + g2.measureText(last).width + 1, 26 + (lines.length - 1 - startL) * lh, 1.5, lh - 2);
          }
        },
        pointer(type, x, y) {
          if (type !== "down" || y > 22) return;
          const b = toolbarHit(x, ["Kaydet", "Yeni"]);
          if (b === "Kaydet") save();
          if (b === "Yeni") { text = ""; file = null; }
        },
        key(k) {
          if (k.ctrl && (k.key === "s" || k.key === "S")) { save(); return true; }
          if (k.key === "Enter") text += "\n";
          else if (k.key === "Backspace") text = text.slice(0, -1);
          else if (k.key.length === 1 && !k.ctrl && !k.alt) text += k.key;
          else return false;
          return true;
        },
      };
      function save() {
        if (!file) {
          let n = 1;
          while (fs.exists(`${docsDir}/not${n}.txt`)) n++;
          file = `${docsDir}/not${n}.txt`;
        }
        const wasRoot = fs.asRoot; fs.asRoot = true;
        try { fs.writeFile(file, text); } finally { fs.asRoot = wasRoot; }
        const docs = ctx.store.get("docs", {}); docs[file] = text; ctx.store.set("docs", docs);
        state.saved = true;
        ctx.toast(`Kaydedildi: ${file.replace(home, "~")}`);
        tone(1320, 0.05, { vol: 0.05 });
      }
      app.save = save;
      app.setText = (t) => { text = t; };
      return app;
    },
    files: () => {
      ensureFs();
      let cwd = home, selName = null;
      const app = {
        get title() { return `${names.files} - ${cwd.replace(home, "~") || "/"}`; },
        w: Math.min(LW * 0.55, 420), h: Math.min(LH * 0.55, 300),
        list() { try { return fs.readdir(cwd).filter((n) => !n.name.startsWith(".")).sort((a, b) => (a.type === "dir") === (b.type === "dir") ? a.name.localeCompare(b.name) : a.type === "dir" ? -1 : 1); } catch { return []; } },
        draw(g2, w, h) {
          toolbar(g2, w, ["↑ Üst", "Yeni klasör"]);
          g2.fillStyle = "#fff"; g2.fillRect(0, 22, w, h - 22);
          g2.font = `${T.fs}px ${T.font}`; g2.textBaseline = "middle";
          this.list().forEach((n, i) => {
            const y = 26 + i * 22;
            if (y > h) return;
            if (n.name === selName) { g2.fillStyle = T.menuSel; g2.fillRect(2, y, w - 4, 20); }
            drawIcon(g2, n.type === "dir" ? "files" : "notes", 6, y + 2, 16, T.mono);
            g2.fillStyle = n.name === selName ? T.menuSelFg : "#000";
            g2.fillText(n.name + (n.type === "dir" ? "/" : ""), 28, y + 11);
          });
        },
        pointer(type, x, y) {
          if (type !== "down") return;
          if (y < 22) {
            const b = toolbarHit(x, ["↑ Üst", "Yeni klasör"]);
            if (b === "↑ Üst" && cwd !== "/") cwd = cwd.slice(0, cwd.lastIndexOf("/")) || "/";
            if (b === "Yeni klasör") { let n = 1; while (fs.exists(`${cwd}/Yeni klasör ${n}`)) n++; const w0 = fs.asRoot; fs.asRoot = true; try { fs.mkdir(`${cwd}/Yeni klasör ${n}`); } finally { fs.asRoot = w0; } state.newFolder = true; }
            return;
          }
          const n = this.list()[Math.floor((y - 26) / 22)];
          if (!n) { selName = null; return; }
          if (dbl("f:" + n.name) || selName === n.name && isTouch) {
            const p = (cwd === "/" ? "" : cwd) + "/" + n.name;
            if (n.type === "dir") { cwd = p; selName = null; }
            else open("notes", p);
          } else selName = n.name;
        },
      };
      return app;
    },
    calc: () => {
      let disp = "0", acc = null, op = null, fresh = true;
      const keys = ["7", "8", "9", "/", "4", "5", "6", "*", "1", "2", "3", "-", "0", ".", "=", "+", "C"];
      const press = (k) => {
        if (/[0-9.]/.test(k)) { disp = fresh ? (k === "." ? "0." : k) : disp + k; fresh = false; }
        else if (k === "C") { disp = "0"; acc = null; op = null; fresh = true; }
        else {
          const v = parseFloat(disp);
          if (op && acc != null && !fresh) {
            const r = op === "/" && cfg.fdivBug && acc === 4195835 && v === 3145727 ? 1.333739068902 : op === "+" ? acc + v : op === "-" ? acc - v : op === "*" ? acc * v : v === 0 ? NaN : acc / v;
            disp = Number.isFinite(r) ? String(parseFloat(r.toPrecision(12))) : "Hata";
          }
          acc = parseFloat(disp); op = k === "=" ? null : k; fresh = true;
          if (k === "=") state.calc = disp;
        }
      };
      return {
        title: names.calc, w: 190, h: 230,
        draw(g2, w, h) {
          g2.fillStyle = T.face; g2.fillRect(0, 0, w, h);
          g2.fillStyle = T.mono ? "#fff" : "#e8f3e8"; g2.fillRect(8, 8, w - 16, 30);
          g2.strokeStyle = "#000"; g2.strokeRect(8.5, 8.5, w - 17, 29);
          g2.fillStyle = "#000"; g2.font = `${T.fs + 6}px ${T.font}`; g2.textAlign = "right"; g2.textBaseline = "middle";
          g2.fillText(disp.slice(-14), w - 14, 24);
          keys.forEach((k, i) => {
            const r = this.rect(i, w, h);
            if (T.win.bevel) bevel(g2, r.x, r.y, r.w, r.h, true);
            else { g2.fillStyle = T.mono ? "#fff" : "#f4f4f4"; g2.fillRect(r.x, r.y, r.w, r.h); g2.strokeStyle = "#888"; g2.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1); }
            g2.fillStyle = "#000"; g2.textAlign = "center"; g2.font = `${T.fs + 2}px ${T.font}`;
            g2.fillText(k === "*" ? "×" : k === "/" ? "÷" : k, r.x + r.w / 2, r.y + r.h / 2);
          });
          g2.textAlign = "left";
        },
        rect(i, w, h) { const bw = (w - 16 - 9) / 4, bh = (h - 50 - 12) / 5; return { x: 8 + (i % 4) * (bw + 3), y: 46 + Math.floor(i / 4) * (bh + 3), w: bw, h: bh }; },
        pointer(type, x, y, w, h) {
          if (type !== "down") return;
          keys.forEach((k, i) => { const r = this.rect(i, w, h); if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) press(k); });
        },
        key(k) {
          const m = { Enter: "=", Escape: "C", x: "*", X: "*" }[k.key] || k.key;
          if (keys.includes(m)) { press(m); return true; }
          return false;
        },
        press,
      };
    },
    paint: () => {
      const cv = document.createElement("canvas"); cv.width = 400; cv.height = 300;
      const pg = cv.getContext("2d"); pg.fillStyle = "#fff"; pg.fillRect(0, 0, 400, 300);
      const cols = T.mono ? ["#000", "#fff"] : ["#000", "#e33", "#2a2", "#33e", "#fb0", "#fff"];
      let col = cols[0], last = null;
      return {
        title: names.paint, w: Math.min(LW * 0.6, 420), h: Math.min(LH * 0.6, 320),
        draw(g2, w, h) {
          g2.fillStyle = T.face; g2.fillRect(0, 0, w, 24);
          cols.forEach((c, i) => { g2.fillStyle = c; g2.fillRect(6 + i * 24, 4, 18, 16); g2.strokeStyle = c === col ? "#f0f" : "#000"; g2.lineWidth = c === col ? 2 : 1; g2.strokeRect(6.5 + i * 24, 4.5, 17, 15); });
          g2.lineWidth = 1;
          g2.drawImage(cv, 0, 0, w, h - 24, 0, 24, w, h - 24);
        },
        pointer(type, x, y) {
          if (y < 24) { if (type === "down") { const i = Math.floor((x - 6) / 24); if (cols[i]) col = cols[i]; } return; }
          if (type === "down") last = [x, y - 24];
          else if (type === "move" && last) {
            pg.strokeStyle = col; pg.lineWidth = col === "#fff" ? 10 : 3; pg.lineCap = "round";
            pg.beginPath(); pg.moveTo(...last); pg.lineTo(x, y - 24); pg.stroke();
            last = [x, y - 24]; state.drew = true;
          } else if (type === "up") last = null;
        },
      };
    },
    mines: () => {
      const N = 9, MN = 10;
      let cells, over, won, flagMode = false, first = true;
      const reset = () => { cells = Array.from({ length: N * N }, () => ({ m: false, o: false, f: false, n: 0 })); over = won = false; first = true; };
      reset();
      const plant = (safe) => {
        let k = 0;
        while (k < MN) { const i = Math.floor(Math.random() * N * N); if (i !== safe && !cells[i].m) { cells[i].m = true; k++; } }
        cells.forEach((c, i) => { c.n = nb(i).filter((j) => cells[j].m).length; });
      };
      const nb = (i) => { const x = i % N, y = Math.floor(i / N), r = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if ((dx || dy) && xx >= 0 && yy >= 0 && xx < N && yy < N) r.push(yy * N + xx); } return r; };
      const openCell = (i) => {
        const c = cells[i]; if (c.o || c.f) return;
        c.o = true;
        if (c.m) { over = true; cells.forEach((q) => q.m && (q.o = true)); tone(120, 0.3, { type: "sawtooth", vol: 0.1 }); state.mines = "kaybetti"; return; }
        if (!c.n) nb(i).forEach(openCell);
      };
      return {
        title: names.mines, w: N * 18 + 16, h: N * 18 + 48,
        draw(g2, w, h) {
          g2.fillStyle = T.mono ? "#fff" : "#c0c0c0"; g2.fillRect(0, 0, w, h);
          g2.fillStyle = "#000"; g2.font = `${T.fs}px ${T.font}`; g2.textBaseline = "middle";
          g2.fillText(over ? "Patladı! (yeni oyun: tıkla)" : won ? "Kazandın!" : flagMode ? "▶ Bayrak modu" : "▶ Açma modu", 8, 14);
          for (let i = 0; i < N * N; i++) {
            const x = 8 + (i % N) * 18, y = 30 + Math.floor(i / N) * 18, c = cells[i];
            if (!c.o) { bevel(g2, x, y, 17, 17, true, T.mono ? "#fff" : "#c0c0c0"); if (c.f) { g2.fillStyle = T.mono ? "#000" : "#d00"; g2.fillRect(x + 6, y + 4, 6, 5); g2.fillStyle = "#000"; g2.fillRect(x + 5, y + 4, 1.5, 9); } }
            else {
              g2.fillStyle = c.m ? (T.mono ? "#000" : "#f33") : T.mono ? "#fff" : "#d8d8d8"; g2.fillRect(x, y, 17, 17);
              g2.strokeStyle = "#888"; g2.strokeRect(x + 0.5, y + 0.5, 17, 17);
              if (c.n && !c.m) { g2.fillStyle = T.mono ? "#000" : ["", "#00f", "#080", "#f00", "#008", "#800", "#088", "#000", "#888"][c.n]; g2.textAlign = "center"; g2.fillText(c.n, x + 9, y + 10); g2.textAlign = "left"; }
            }
          }
        },
        pointer(type, x, y) {
          if (type !== "down") return;
          if (y < 26) { if (over || won) reset(); else flagMode = !flagMode; return; }
          if (over || won) { reset(); return; }
          const cx = Math.floor((x - 8) / 18), cy = Math.floor((y - 30) / 18);
          if (cx < 0 || cy < 0 || cx >= N || cy >= N) return;
          const i = cy * N + cx;
          if (flagMode) { cells[i].f = !cells[i].f; return; }
          if (first) { plant(i); first = false; }
          openCell(i);
          if (!over && cells.every((c) => c.m || c.o)) { won = true; state.mines = "kazandı"; tone(880, 0.1); }
        },
      };
    },
    about: () => ({
      title: names.about, w: Math.min(LW * 0.6, 380), h: 30 + (cfg.about || []).length * (T.fs + 6) + 16,
      draw(g2, w, h) {
        g2.fillStyle = T.win.body; g2.fillRect(0, 0, w, h);
        drawIcon(g2, "about", 12, 12, 32, T.mono);
        g2.fillStyle = T.bodyFg || "#000"; g2.font = `${T.fs}px ${T.font}`; g2.textBaseline = "top";
        (cfg.about || []).forEach((l, i) => g2.fillText(l, 56, 12 + i * (T.fs + 6)));
      },
    }),
    settings: () => ({
      title: names.settings, w: 300, h: 140,
      draw(g2, w, h) {
        g2.fillStyle = T.win.body; g2.fillRect(0, 0, w, h);
        g2.fillStyle = T.bodyFg || "#000"; g2.font = `${T.fs}px ${T.font}`; g2.textBaseline = "top";
        g2.fillText("Masaüstü arka planı (tıkla):", 10, 10);
        T.wallpapers.forEach((wp, i) => { fillSpec(g2, wp, 10 + i * 66, 34, 58, 44); g2.strokeStyle = i === wall ? "#f00" : "#000"; g2.lineWidth = i === wall ? 3 : 1; g2.strokeRect(10 + i * 66, 34, 58, 44); g2.lineWidth = 1; });
      },
      pointer(type, x, y) {
        if (type !== "down" || y < 34 || y > 78) return;
        const i = Math.floor((x - 10) / 66);
        if (T.wallpapers[i]) { wall = i; ctx.store.set("wall", i); state.wall = true; }
      },
    }),
    browser: () => ({
      title: names.browser, w: Math.min(LW * 0.7, 640), h: Math.min(LH * 0.65, 420),
      draw(g2, w, h) {
        g2.fillStyle = T.face; g2.fillRect(0, 0, w, 28);
        g2.fillStyle = "#fff"; g2.fillRect(8, 5, w - 16, 18); g2.strokeStyle = "#999"; g2.strokeRect(8.5, 5.5, w - 17, 17);
        g2.fillStyle = "#333"; g2.font = `${T.fs}px ${T.font}`; g2.textBaseline = "middle";
        g2.fillText("muze://ana-sayfa", 14, 14);
        g2.fillStyle = "#fff"; g2.fillRect(0, 28, w, h - 28);
        g2.fillStyle = "#1a4d8f"; g2.font = `bold ${T.fs + 8}px ${T.font}`; g2.textBaseline = "top";
        g2.fillText("Bu bir müze bilgisayarı", 16, 44);
        g2.fillStyle = "#333"; g2.font = `${T.fs}px ${T.font}`;
        wrap(g2, cfg.browserText || "Gerçek internete bağlı değil. Tarayıcı, dönemin web sayfalarının nasıl göründüğünü gösteren bir örnek sayfa açar.", w - 32).forEach((l, i) => g2.fillText(l, 16, 80 + i * (T.fs + 5)));
      },
    }),
  };
  APPS.ball = () => {
    let bx = 60, by = 40, vx = 2.2, vy = 0, rot = 0;
    return {
      title: names.ball || "Top", w: Math.min(LW * 0.5, 320), h: Math.min(LH * 0.45, 180),
      draw(g2, w, h) {
        g2.fillStyle = "#aaa"; g2.fillRect(0, 0, w, h);
        g2.strokeStyle = "#a0a"; g2.lineWidth = 1;
        for (let x = 0; x <= w; x += 20) { g2.beginPath(); g2.moveTo(x, 0); g2.lineTo(x, h); g2.stroke(); }
        for (let y = 0; y <= h; y += 20) { g2.beginPath(); g2.moveTo(0, y); g2.lineTo(w, y); g2.stroke(); }
        const r = Math.min(30, h / 4);
        vy += 0.35; bx += vx; by += vy; rot += vx * 0.03;
        if (bx < r || bx > w - r) { vx = -vx; bx = Math.max(r, Math.min(w - r, bx)); tone(160, 0.04, { type: "square", vol: 0.04 }); }
        if (by > h - r) { by = h - r; vy = -Math.abs(vy) * 0.98 - 0.2; if (vy > -6) vy = -7.5; tone(110, 0.05, { type: "square", vol: 0.05 }); }
        g2.fillStyle = "rgba(0,0,0,0.25)"; g2.beginPath(); g2.ellipse(bx + 10, by + 6, r, r, 0, 0, 7); g2.fill();
        g2.save(); g2.beginPath(); g2.arc(bx, by, r, 0, 7); g2.clip();
        for (let i = -4; i < 4; i++) for (let j = -4; j < 4; j++) { g2.fillStyle = (i + j) % 2 ? "#fff" : "#1d5bd8"; g2.fillRect(bx + i * r / 2.6 + Math.sin(rot) * r / 2.6, by + j * r / 2.6, r / 2.6 + 0.5, r / 2.6 + 0.5); }
        g2.restore();
        state.ball = true;
      },
    };
  };
  APPS.piano = () => {
    const notes = [["Do", 262], ["Re", 294], ["Mi", 330], ["Fa", 349], ["Sol", 392], ["La", 440], ["Si", 494], ["Do", 523]];
    const kk = "asdfghjk";
    let lit = -1;
    const play = (i) => { lit = i; tone(notes[i][1], 0.35, { type: "square", vol: 0.06 }); state.played = (state.played || 0) + 1; setTimeout(() => (lit = -1), 180); };
    return {
      title: names.piano || "Müzik", w: 320, h: 150,
      draw(g2, w, h) {
        g2.fillStyle = T.win.body; g2.fillRect(0, 0, w, h);
        g2.fillStyle = "#000"; g2.font = `${T.fs}px ${T.font}`; g2.textBaseline = "top";
        g2.fillText("Tuşlara tıkla ya da A S D F G H J K", 8, 6);
        notes.forEach(([n], i) => {
          const x = 8 + i * ((w - 16) / 8), kw = (w - 16) / 8 - 2;
          g2.fillStyle = lit === i ? "#888" : "#fff"; g2.fillRect(x, 26, kw, h - 34);
          g2.strokeStyle = "#000"; g2.strokeRect(x + 0.5, 26.5, kw, h - 34);
          g2.fillStyle = "#000"; g2.fillText(n, x + 4, h - 26);
        });
      },
      pointer(type, x, y, w) { if (type === "down" && y > 26) { const i = Math.floor((x - 8) / ((w - 16) / 8)); if (notes[i]) play(i); } },
      key(k) { const i = kk.indexOf(k.key.toLowerCase()); if (i >= 0) { play(i); return true; } return false; },
    };
  };
  APPS.taskmgr = () => {
    const n = cfg.cores || 2, hist = Array.from({ length: n }, () => []);
    let last = 0;
    return {
      title: names.taskmgr, w: Math.min(LW * 0.6, 420), h: 120 + Math.ceil(n / 4) * 70,
      draw(g2, w, h) {
        g2.fillStyle = T.face; g2.fillRect(0, 0, w, h);
        const now = performance.now();
        if (now - last > 400) {
          last = now;
          const load = Math.min(95, 6 + wins.length * 6 + (state.ball ? 25 : 0) + (wins.some((x) => x.app === "mines") ? 8 : 0));
          hist.forEach((hh, i) => { hh.push(Math.max(1, Math.min(99, load * (i === 0 ? 1.1 : 0.8) + (Math.random() - 0.5) * 18))); if (hh.length > 40) hh.shift(); });
          state.taskmgr = true;
        }
        g2.fillStyle = "#000"; g2.font = `${T.fs}px ${T.font}`; g2.textBaseline = "top";
        g2.fillText(`İşlemci kullanımı: ${n} çekirdek (her biri ayrı grafik)`, 8, 6);
        const cols = Math.min(4, n), gw = (w - 16 - (cols - 1) * 6) / cols, gh = 60;
        hist.forEach((hh, i) => {
          const x = 8 + (i % cols) * (gw + 6), y = 26 + Math.floor(i / cols) * (gh + 8);
          g2.fillStyle = "#000"; g2.fillRect(x, y, gw, gh);
          g2.strokeStyle = "#063"; for (let k = 0; k < gw; k += 10) { g2.beginPath(); g2.moveTo(x + k, y); g2.lineTo(x + k, y + gh); g2.stroke(); }
          g2.strokeStyle = "#0f0"; g2.beginPath();
          hh.forEach((v, k) => { const px = x + (k / 39) * gw, py = y + gh - (v / 100) * gh; k ? g2.lineTo(px, py) : g2.moveTo(px, py); });
          g2.stroke();
          g2.fillStyle = "#0f0"; g2.fillText(`Çekirdek ${i + 1}: %${Math.round(hh.at(-1) || 0)}`, x + 3, y + 3);
        });
        g2.fillStyle = "#000"; g2.fillText(`Açık pencere: ${wins.length}. Program açtıkça yük artar.`, 8, h - 20);
      },
    };
  };
  APPS.assistant = () => {
    const log = [["asistan", cfg.assistantHello || "Merhaba! Bu cihazda yerel çalışan küçük bir yardımcıyım. İnternete bağlı değilim; cevaplarım cihazın içinde hesaplanır. Bir şey sor."]];
    let input = "", npu = 0;
    const rules = cfg.assistantRules || [];
    return {
      title: names.assistant, w: Math.min(LW * 0.55, 460), h: Math.min(LH * 0.7, 380),
      draw(g2, w, h) {
        g2.fillStyle = T.win.body; g2.fillRect(0, 0, w, h);
        g2.font = `${T.fs}px ${T.font}`; g2.textBaseline = "top";
        npu *= 0.96;
        g2.fillStyle = "#555"; g2.fillText(`NPU kullanımı: %${Math.round(npu)}`, 10, 8);
        g2.fillStyle = "#ddd"; g2.fillRect(130, 10, w - 140, 8); g2.fillStyle = "#4b6ef5"; g2.fillRect(130, 10, (w - 140) * npu / 100, 8);
        let y = 30;
        const lines = [];
        log.slice(-6).forEach(([who, t]) => wrap(g2, t, w - 40).forEach((l, i) => lines.push([who, l, i === 0])));
        lines.slice(-Math.floor((h - 80) / (T.fs + 5))).forEach(([who, l, first]) => {
          g2.fillStyle = who === "sen" ? "#1a5fd0" : "#222";
          g2.fillText((first ? (who === "sen" ? "Sen: " : "") : "") + l, who === "sen" ? 20 : 10, y);
          y += T.fs + 5;
        });
        g2.fillStyle = "#f2f2f2"; g2.fillRect(8, h - 34, w - 16, 26); g2.strokeStyle = "#aaa"; g2.strokeRect(8.5, h - 33.5, w - 17, 25);
        g2.fillStyle = "#000"; g2.fillText(input + (Math.floor(performance.now() / 500) % 2 ? "|" : ""), 14, h - 27);
      },
      key(k) {
        if (k.key === "Enter" && input.trim()) {
          const q = input.trim(); input = "";
          log.push(["sen", q]);
          const r = rules.find(([re]) => re.test(q.toLocaleLowerCase("tr")));
          log.push(["asistan", r ? r[1] : "Bunu bilmiyorum. Bu müze cihazındaki yardımcı sadece birkaç konuyu bilir: işlemci, NPU, pil, gizlilik. Gerçek yapay zekâ asistanları çok daha fazlasını yapar."]);
          npu = 70 + Math.random() * 25;
          state.asked = (state.asked || 0) + 1;
          return true;
        }
        if (k.key === "Backspace") { input = input.slice(0, -1); return true; }
        if (k.key.length === 1 && !k.ctrl) { input += k.key; return true; }
        return false;
      },
    };
  };
  APPS.puzzle = () => {
    let tiles = [...Array(15).keys()].map((i) => i + 1).concat(0);
    for (let n = 0; n < 200; n++) { const z = tiles.indexOf(0), nb = [z - 1, z + 1, z - 4, z + 4].filter((j) => j >= 0 && j < 16 && (Math.abs((j % 4) - (z % 4)) + Math.abs(Math.floor(j / 4) - Math.floor(z / 4)) === 1)); const j = nb[Math.floor(Math.random() * nb.length)]; [tiles[z], tiles[j]] = [tiles[j], tiles[z]]; }
    return {
      title: names.puzzle || "Bulmaca", w: 132, h: 132,
      draw(g2, w, h) {
        g2.fillStyle = T.mono ? "#fff" : "#ccc"; g2.fillRect(0, 0, w, h);
        tiles.forEach((t, i) => { if (!t) return; const x = 2 + (i % 4) * 32, y = 2 + Math.floor(i / 4) * 32; g2.fillStyle = "#fff"; g2.fillRect(x, y, 30, 30); g2.strokeStyle = "#000"; g2.strokeRect(x + 0.5, y + 0.5, 29, 29); g2.fillStyle = "#000"; g2.font = `bold ${T.fs + 2}px ${T.font}`; g2.textAlign = "center"; g2.textBaseline = "middle"; g2.fillText(t, x + 15, y + 16); g2.textAlign = "left"; });
      },
      pointer(type, x, y) {
        if (type !== "down") return;
        const i = Math.floor((x - 2) / 32) + Math.floor((y - 2) / 32) * 4, z = tiles.indexOf(0);
        if (i >= 0 && i < 16 && Math.abs((i % 4) - (z % 4)) + Math.abs(Math.floor(i / 4) - Math.floor(z / 4)) === 1) { [tiles[z], tiles[i]] = [tiles[i], tiles[z]]; state.puzzle = (state.puzzle || 0) + 1; }
      },
    };
  };
  if (cfg.extraApps) Object.assign(APPS, cfg.extraApps({ ctx, state, T, toolbar, toolbarHit, wrap }));

  function toolbar(g2, w, labels) {
    g2.fillStyle = T.face; g2.fillRect(0, 0, w, 22);
    g2.font = `${T.fs}px ${T.font}`; g2.textBaseline = "middle";
    let x = 4;
    for (const l of labels) {
      const bw = g2.measureText(l).width + 14;
      if (T.win.bevel) bevel(g2, x, 2, bw, 18, true); else { g2.fillStyle = T.mono ? "#fff" : "#f8f8f8"; g2.fillRect(x, 2, bw, 18); g2.strokeStyle = "#888"; g2.strokeRect(x + 0.5, 2.5, bw - 1, 17); }
      g2.fillStyle = "#000"; g2.fillText(l, x + 7, 11.5);
      x += bw + 4;
    }
    g2.fillStyle = "#888"; g2.fillRect(0, 21, w, 1);
  }
  function toolbarHit(x, labels) {
    g.font = `${T.fs}px ${T.font}`;
    let xx = 4;
    for (const l of labels) { const bw = g.measureText(l).width + 14; if (x >= xx && x < xx + bw) return l; xx += bw + 4; }
    return null;
  }

  // ---------- windows ----------
  function open(app, arg) {
    if (!APPS[app]) return null;
    const ex = wins.find((w) => w.app === app && (app === "term" || app === "about" || app === "settings" || app === "calc"));
    if (ex) { ex.min = false; focus(ex); return ex; }
    const inst = APPS[app](arg);
    const a = area();
    const W0 = Math.round(inst.w + T.win.bw * 2), H0 = Math.round(inst.h + T.win.titleH + T.win.bw);
    const n = wins.length;
    const win = { id: nextId++, app, inst, w: Math.min(W0, a.w - 8), h: Math.min(H0, a.h - 8), min: false, max: false,
      x: 0, y: 0, get title() { return inst.title; } };
    win.x = Math.round(Math.min(a.x + 40 + n * 22, a.x + a.w - win.w - 4));
    win.y = Math.round(Math.min(a.y + 20 + n * 22, a.y + a.h - win.h - 4));
    if (T.iconSide === "bottom") { win.x = Math.round((LW - win.w) / 2); }
    wins.push(win);
    tile();
    if (!state.opened.includes(app) && app !== "progman") state.opened.push(app);
    tone(660, 0.02, { vol: 0.03 });
    return win;
  }
  function focus(w) { wins = wins.filter((x) => x !== w).concat(w); }
  function close(w) { wins = wins.filter((x) => x !== w); state.closed = true; tile(); }
  function tile() {
    if (!T.tiled) return;
    const a = area(), vis = wins.filter((w) => !w.min), n = vis.length;
    vis.forEach((w, i) => Object.assign(w, { x: a.x + Math.round((a.w / n) * i), y: a.y, w: Math.round(a.w / n), h: a.h }));
  }
  const activeWin = () => [...wins].reverse().find((w) => !w.min);
  function dbl(k) {
    const now = performance.now();
    const r = lastTap.k === k && now - lastTap.t < 450;
    lastTap = { t: now, k };
    return r;
  }
  let isTouch = false;
  addEventListener("pointerdown", (e) => { isTouch = e.pointerType === "touch"; }, { capture: true });

  // ---------- menus ----------
  function appMenuItems() {
    const items = (cfg.apps || Object.keys(APPS)).filter((a) => a !== "term" || cfg.shell).map((a) => ({ label: a === "term" ? cfg.termName || names.term : names[a] || a, run: () => open(a) }));
    items.push({ sep: true });
    items.push({ label: cfg.shutdownLabel || "Bilgisayarı kapat", run: shutdown });
    return items;
  }
  function openMenu(x, y, items, up = false) {
    const h = items.reduce((s, it) => s + (it.sep ? 7 : T.fs + 10), 6);
    menu = { x: Math.min(x, LW - 200), y: up ? y - h : y, w: 200, items, h };
    state.menu = true;
  }
  function shutdown() {
    menu = null;
    phase = "bye"; t0 = performance.now();
    state.shutdown = true;
    wins = [];
  }

  // ---------- drawing ----------
  function drawDesktop() {
    fillSpec(g, T.wallpapers[wall] || T.wallpapers[0], 0, 0, LW, LH);
    if (T.bar === "iconbar") { g.fillStyle = "#fff"; g.fillRect(0, LH - T.barH, LW, T.barH); g.fillStyle = "#000"; g.fillRect(0, LH - T.barH, LW, 1); }
    if (T.iconSide === "progman") return;
    iconList().forEach((a, i) => {
      const p = iconPos(i);
      drawIcon(g, cfg.iconArt?.[a] || a, p.x + 14, p.y, 32, T.mono);
      g.font = `${T.fs - 1}px ${T.font}`; g.textAlign = "center"; g.textBaseline = "top";
      const label = a === "term" ? cfg.termName || names.term : names[a];
      wrap(g, label, 66).slice(0, 2).forEach((ln, k) => {
        const tw = g.measureText(ln).width + 6, ly = p.y + 35 + k * (T.fs + 1);
        if (sel === a) { g.fillStyle = T.mono ? "#000" : T.menuSel; g.fillRect(p.x + 30 - tw / 2, ly, tw, T.fs + 2); }
        else if (T.iconBg) { g.fillStyle = T.iconBg; g.fillRect(p.x + 30 - tw / 2, ly, tw, T.fs + 2); }
        g.fillStyle = sel === a ? (T.mono ? "#fff" : T.menuSelFg) : T.iconFg;
        if (!T.mono && !T.iconBg && sel !== a) { g.shadowColor = "rgba(0,0,0,0.8)"; g.shadowBlur = 3; }
        g.fillText(ln, p.x + 30, ly + 1);
        g.shadowBlur = 0;
      });
      g.textAlign = "left";
    });
  }
  function drawWindow(w, active) {
    if (w.min) return;
    drawFrame(g, T, w, active);
    const c = clientRect(T, w);
    g.save();
    g.beginPath(); g.rect(c.x, c.y, c.w, c.h); g.clip();
    g.translate(c.x, c.y);
    w.inst.draw(g, c.w, c.h);
    g.restore();
  }
  function clock() { const d = new Date(); return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; }
  function drawBar() {
    g.textBaseline = "middle";
    g.font = `${T.fs}px ${T.font}`;
    if (T.bar === "menubar" || T.bar === "dock") {
      g.fillStyle = T.menuBg; g.fillRect(0, 0, LW, T.barH);
      g.fillStyle = "#000"; g.fillRect(0, T.barH - 1, LW, 1);
      g.fillStyle = T.menuFg;
      g.font = `bold ${T.fs}px ${T.font}`;
      g.fillText(T.start, 12, T.barH / 2 + 1);
      g.font = `${T.fs}px ${T.font}`;
      const aw = activeWin();
      const menus = [aw ? aw.title.split(" - ")[0] : cfg.finder || "Masaüstü", "Dosya", "Düzen", "Görünüm"];
      g.font = `bold ${T.fs}px ${T.font}`;
      let x = 12 + g.measureText(T.start).width + 16;
      menus.forEach((m, i) => { if (i === 0) g.font = `bold ${T.fs}px ${T.font}`; else g.font = `${T.fs}px ${T.font}`; g.fillText(m, x, T.barH / 2 + 1); x += g.measureText(m).width + 18; });
      if (T.bar === "dock") { g.textAlign = "right"; g.fillText(clock(), LW - 12, T.barH / 2 + 1); g.textAlign = "left"; }
    }
    if (T.bar === "amiga") {
      g.fillStyle = "#fff"; g.fillRect(0, 0, LW, T.barH);
      g.fillStyle = "#0055aa"; g.font = `${T.fs - 2}px ${T.font}`;
      g.fillText(cfg.amigaTitle || "Workbench ekranı", 4, T.barH / 2 + 1);
    }
    if (T.bar === "dock") {
      const apps = iconList().concat((cfg.apps || []).filter((a) => !iconList().includes(a) && (a !== "term" || cfg.shell))).slice(0, 9);
      const s = 40, pad = 8, dw = apps.length * (s + pad) + pad, dx = (LW - dw) / 2, dy = LH - 58;
      g.fillStyle = T === THEMES.aqua ? "rgba(255,255,255,0.45)" : "rgba(255,255,255,0.35)";
      roundRect(g, dx, dy, dw, 52, 12); g.fill();
      g.strokeStyle = "rgba(255,255,255,0.6)"; g.stroke();
      apps.forEach((a, i) => {
        drawIcon(g, a, dx + pad + i * (s + pad), dy + 6, s, false);
        if (wins.some((w) => w.app === a)) { g.fillStyle = "#222"; g.beginPath(); g.arc(dx + pad + i * (s + pad) + s / 2, dy + 49, 1.8, 0, 7); g.fill(); }
      });
      dockGeom = { apps, s, pad, dx, dy, dw };
    }
    if (T.bar === "taskbar") {
      const y = LH - T.barH;
      if (T.taskbar) { g.fillStyle = T.taskbar; g.fillRect(0, y, LW, T.barH); }
      else if (T.win.btn === "xp") { const gr = g.createLinearGradient(0, y, 0, LH); gr.addColorStop(0, "#3168d5"); gr.addColorStop(0.1, "#4a8af0"); gr.addColorStop(1, "#1f4fc2"); g.fillStyle = gr; g.fillRect(0, y, LW, T.barH); }
      else { bevel(g, -2, y, LW + 4, T.barH + 2, true); }
      const sb = startRect();
      if (T.win.btn === "xp") {
        const gr = g.createLinearGradient(0, y, 0, LH); gr.addColorStop(0, "#5eac56"); gr.addColorStop(1, "#2f8a2a");
        g.fillStyle = gr; roundRect(g, sb.x, sb.y, sb.w, sb.h, 8); g.fill();
        g.fillStyle = "#fff"; g.font = `italic bold ${T.fs + 3}px ${T.font}`; g.fillText(T.start, sb.x + 16, y + T.barH / 2 + 1);
      } else if (T.taskbar) {
        g.fillStyle = menu ? "rgba(255,255,255,0.2)" : "transparent"; g.fillRect(sb.x, sb.y, sb.w, sb.h);
        g.fillStyle = T === THEMES.win11 ? "#1a73e8" : T === THEMES.steam ? "#1a9fff" : "#fff";
        g.font = `bold ${T.fs + 6}px ${T.font}`; g.textAlign = "center"; g.fillText(T.start, sb.x + sb.w / 2, y + T.barH / 2 + 1); g.textAlign = "left";
      } else {
        bevel(g, sb.x, sb.y, sb.w, sb.h, !menu);
        g.fillStyle = "#000"; g.font = `bold ${T.fs}px ${T.font}`; g.fillText(T.start, sb.x + 8, y + T.barH / 2 + 1);
      }
      // window buttons
      g.font = `${T.fs}px ${T.font}`;
      wins.forEach((w, i) => {
        const r = taskRect(i);
        const act = w === activeWin();
        if (T.taskbar) {
          if (T.centered) { drawIcon(g, w.app, r.x + 6, r.y + 6, r.h - 12, false); g.fillStyle = "#1a73e8"; g.fillRect(r.x + r.w / 2 - (act ? 8 : 3), r.y + r.h - 3, act ? 16 : 6, 2); return; }
          g.fillStyle = act ? "rgba(255,255,255,0.18)" : "rgba(255,255,255,0.06)"; g.fillRect(r.x, r.y, r.w, r.h);
          g.fillStyle = "#fff";
        } else if (T.win.btn === "xp") { g.fillStyle = act ? "#1e4fb8" : "#3c81f3"; roundRect(g, r.x, r.y, r.w, r.h, 3); g.fill(); g.fillStyle = "#fff"; }
        else { bevel(g, r.x, r.y, r.w, r.h, !act); g.fillStyle = "#000"; }
        g.save(); g.beginPath(); g.rect(r.x, r.y, r.w - 4, r.h); g.clip();
        g.fillText(w.title, r.x + 6, r.y + r.h / 2 + 1); g.restore();
      });
      g.font = `${T.fs}px ${T.font}`; g.textAlign = "right";
      g.fillStyle = T.taskbar ? (T === THEMES.win11 ? "#000" : "#fff") : T.win.btn === "xp" ? "#fff" : "#000";
      g.fillText(clock(), LW - 10, y + T.barH / 2 + 1); g.textAlign = "left";
    }
  }
  let dockGeom = null;
  function startRect() {
    const y = LH - T.barH;
    if (T.centered) { const n = wins.length + 1, bw = T.barH; return { x: LW / 2 - (n * bw) / 2, y: y + 2, w: bw, h: T.barH - 4 }; }
    if (T.taskbar) return { x: 0, y, w: 48, h: T.barH };
    return { x: 2, y: y + 3, w: T.win.btn === "xp" ? 96 : 64, h: T.barH - 5 };
  }
  function taskRect(i) {
    const sb = startRect();
    if (T.centered) return { x: sb.x + (i + 1) * sb.w, y: sb.y, w: sb.w, h: sb.h };
    const bw = Math.min(150, (LW - sb.w - 90) / Math.max(1, wins.length));
    return { x: sb.x + sb.w + 6 + i * (bw + 3), y: sb.y + (T.taskbar ? 2 : 0), w: bw, h: sb.h - (T.taskbar ? 4 : 0) };
  }
  function drawMenu() {
    if (!menu) return;
    const { x, y, w, h } = menu;
    g.fillStyle = T.menuBg; g.fillRect(x, y, w, h);
    g.strokeStyle = T.mono ? "#000" : "rgba(0,0,0,0.5)"; g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    if (T.mono) { g.fillStyle = "#000"; g.fillRect(x + 2, y + h, w, 2); g.fillRect(x + w, y + 2, 2, h); }
    let yy = y + 3;
    g.font = `${T.fs}px ${T.font}`; g.textBaseline = "middle";
    menu.items.forEach((it) => {
      if (it.sep) { g.fillStyle = "#999"; g.fillRect(x + 4, yy + 3, w - 8, 1); yy += 7; return; }
      const ih = T.fs + 10;
      if (it === menu.hover) { g.fillStyle = T.menuSel; g.fillRect(x + 2, yy, w - 4, ih); }
      g.fillStyle = it === menu.hover ? T.menuSelFg : T.menuFg;
      g.fillText(it.label, x + 14, yy + ih / 2 + 1);
      it._y = yy; it._h = ih;
      yy += ih;
    });
  }
  function drawCursor() {
    if (!mouse || cfg.noCursor) return;
    const [x, y] = mouse;
    g.fillStyle = "#fff"; g.strokeStyle = "#000"; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 14); g.lineTo(x + 4, y + 10); g.lineTo(x + 7, y + 16); g.lineTo(x + 9, y + 15); g.lineTo(x + 6, y + 9); g.lineTo(x + 11, y + 9); g.closePath();
    g.fill(); g.stroke();
  }
  function drawText(buf) {
    g.fillStyle = "#000"; g.fillRect(0, 0, LW, LH);
    const cw = LW / buf.cols, chh = LH / buf.rows;
    buf.draw(g, 0, 0, cw, chh, pcFont(chh * 1.05), { blink: true });
  }

  // ---------- phases ----------
  let postInfo = null;
  function startPost() {
    phase = "post"; t0 = performance.now(); state.started = false; state.desktop = false; // a reboot (also after saving setup) has not started anything yet
    const f = bios?.fatal();
    if (f) { phase = "dead"; state.fatal = f.why; bios.playBeep(f.beep); ctx.setStatus("Açık · bip kodu"); return; }
    if (!bios) afterPost();
  }
  function afterPost() {
    state.posted = true;
    if (bios && !bios.bootOk()) { phase = "fail"; state.bootFail = true; tone(440, 0.15); return; }
    state.bootFail = false;
    if (cfg.text) { startText(); return; }
    if (cfg.pre) { phase = "pre"; t0 = performance.now(); cfg.pre.start?.(api); return; }
    startSplash();
  }
  function startText() {
    phase = "text"; state.textMode = true;
    const tc = cfg.text;
    const buf = new TermBuf(80, 25, { fg: "#c0c0c0", bg: "#000" });
    const msgs = tc.msgs || [];
    textTerm = null;
    let i = 0;
    const pump = () => {
      if (phase !== "text") return;
      if (i < msgs.length) { buf.write(screenEnText(msgs[i++]) + "\r\n"); ctx.redraw(); setTimeout(pump, tc.msgDelay ?? 120); return; }
      textTerm = new ShellSession(tc.shell, { user: tc.user || user, buf, host: cfg.host, onCmd, init: tc.fsInit || cfg.fsInit, cwd: tc.cwd, intercept: (l) => {
        if (tc.launch && l.toLowerCase() === tc.launch) { state.launched = true; startSplash(); return "away"; }
        return tc.intercept?.(l, buf);
      } });
      persistShell(textTerm, "disk-text");
      state.started = true;
    };
    textBuf = buf;
    pump();
  }
  let textBuf = null;
  function startSplash() {
    phase = "splash"; splashAt = performance.now(); state.textMode = false;
    if (cfg.splashSound) cfg.splashSound();
  }
  function startDesktop() {
    phase = "desktop"; state.desktop = true; state.started = true;
    ensureFs();
    if (T.iconSide === "progman") {
      const pm = open("progman");
      if (pm) { pm.x = 30; pm.y = 30; }
    }
    if (cfg.onDesktop) cfg.onDesktop(api);
  }
  if (T.iconSide === "progman") {
    APPS.progman = () => ({
      title: cfg.progmanTitle || "Program Yöneticisi", w: Math.min(LW - 120, 440), h: 200,
      draw(g2, w, h) {
        g2.fillStyle = "#fff"; g2.fillRect(0, 0, w, h);
        (cfg.apps || []).filter((a) => a !== "term" || cfg.shell).forEach((a, i) => {
          const x = 14 + (i % 6) * 70, y = 10 + Math.floor(i / 6) * 80;
          drawIcon(g2, a, x + 18, y, 32, false);
          g2.font = `${T.fs - 1}px ${T.font}`; g2.textAlign = "center"; g2.textBaseline = "top";
          const lab = a === "term" ? cfg.termName || names.term : names[a];
          wrap(g2, lab, 64).slice(0, 2).forEach((ln, k) => {
            const ly = y + 35 + k * (T.fs + 1);
            if (sel === a) { const tw = g2.measureText(ln).width + 4; g2.fillStyle = "#000080"; g2.fillRect(x + 34 - tw / 2, ly, tw, T.fs + 2); g2.fillStyle = "#fff"; } else g2.fillStyle = "#000";
            g2.fillText(ln, x + 34, ly + 1);
          });
          g2.textAlign = "left";
        });
      },
      pointer(type, x, y) {
        if (type !== "down") return;
        const list = (cfg.apps || []).filter((a) => a !== "term" || cfg.shell);
        const i = Math.floor((x - 14) / 70) + Math.floor((y - 10) / 80) * 6;
        const a = list[i];
        if (!a || (x - 14) % 70 > 68) { sel = null; return; }
        if (dbl("pm:" + a) || (sel === a && isTouch)) open(a); else sel = a;
      },
    });
  }

  // ---------- input ----------
  function pointer(type, px, py) {
    const x = px / SC, y = py / SC;
    if (type === "up" && px < 0) { drag = null; return; }
    mouse = [x, y];
    if (phase === "setup" && type === "down" && bios) { const r = bios.setupPointer(px, py); if (r) leaveSetup(r); return; }
    if (phase === "fail" && type === "down") { retryBoot(); return; }
    if (phase === "text" && type === "down") return;
    if (phase === "pre") { if (type === "down") cfg.pre.pointer?.(x, y, api); return; }
    if (phase !== "desktop") return;
    if (type === "hover" || type === "move") {
      if (menu) menu.hover = menu.items.find((it) => !it.sep && it._y != null && x >= menu.x && x < menu.x + menu.w && y >= it._y && y < it._y + it._h);
      if (drag && type === "move" && !(T.tiled && drag.win)) {
        if (drag.win) {
          drag.win.x = Math.round(drag.ox + x - drag.sx); drag.win.y = Math.round(Math.max(top(), drag.oy + y - drag.sy));
          if (Math.hypot(x - drag.sx, y - drag.sy) > 10) state.moved = true;
        } else if (drag.client) drag.client.inst.pointer?.("move", x - drag.cx, y - drag.cy, drag.cw, drag.ch);
      }
      return;
    }
    if (type === "up") {
      if (drag?.client) drag.client.inst.pointer?.("up", x - drag.cx, y - drag.cy, drag.cw, drag.ch);
      if (menu && menu.hover && menu.armed) { const it = menu.hover; menu = null; it.run(); }
      drag = null;
      return;
    }
    // pointer down
    if (menu) {
      const it = menu.items.find((q) => !q.sep && q._y != null && x >= menu.x && x < menu.x + menu.w && y >= q._y && y < q._y + q._h);
      menu = null;
      if (it) { it.run(); return; }
      if (hitBar(x, y)?.type === "start") return;
    }
    const hb = hitBar(x, y);
    if (hb) {
      if (hb.type === "start") { const sb = T.bar === "taskbar" ? startRect() : { x: 0, y: T.barH }; openMenu(sb.x, T.bar === "taskbar" ? LH - T.barH : T.barH, appMenuItems(), T.bar === "taskbar"); }
      if (hb.type === "task") { const w = wins[hb.i]; if (w === activeWin()) { w.min = true; state.minimized = true; } else { w.min = false; focus(w); } }
      if (hb.type === "dock") { const ex = wins.find((w) => w.app === hb.app); if (ex) { ex.min = false; focus(ex); } else open(hb.app); }
      if (hb.type === "menu") openMenu(hb.x, T.barH, hb.items);
      return;
    }
    for (const w of [...wins].reverse()) {
      if (w.min) continue;
      if (x < w.x || y < w.y || x >= w.x + w.w || y >= w.y + w.h) continue;
      focus(w);
      const lx = x - w.x, ly = y - w.y;
      if (ly < T.win.titleH) {
        const b = titleButtons(T, w).find((b2) => lx >= b2.x - 2 && lx < b2.x + b2.w + 2 && ly >= b2.y - 2 && ly < b2.y + b2.h + 2);
        if (b?.k === "close") { close(w); return; }
        if (b?.k === "min") { w.min = true; state.minimized = true; tile(); return; }
        if (b?.k === "max") { toggleMax(w); return; }
        drag = { win: w, sx: x, sy: y, ox: w.x, oy: w.y };
        return;
      }
      const c = clientRect(T, w);
      drag = { client: w, cx: c.x, cy: c.y, cw: c.w, ch: c.h };
      w.inst.pointer?.("down", x - c.x, y - c.y, c.w, c.h);
      return;
    }
    // desktop icons
    const list = iconList();
    for (let i = 0; i < list.length; i++) {
      const p = iconPos(i);
      if (x >= p.x && x < p.x + 60 && y >= p.y && y < p.y + 50) {
        if (dbl("i:" + list[i]) || (sel === list[i] && isTouch)) { open(list[i]); sel = null; }
        else sel = list[i];
        return;
      }
    }
    sel = null;
  }
  function toggleMax(w) {
    if (w.max) { Object.assign(w, w.prev); w.max = false; return; }
    w.prev = { x: w.x, y: w.y, w: w.w, h: w.h };
    const a = area();
    Object.assign(w, { x: a.x, y: a.y, w: a.w, h: a.h, max: true });
  }
  function hitBar(x, y) {
    if ((T.bar === "menubar" || T.bar === "dock") && y < T.barH) {
      if (x < 34) return { type: "start" };
      return { type: "menu", x, items: [
        { label: names.notes, run: () => open("notes") },
        { label: "Etkin pencereyi kapat", run: () => { const w = activeWin(); if (w) close(w); } },
        { sep: true },
        { label: names.about, run: () => open("about") },
      ] };
    }
    if (T.bar === "amiga" && y < T.barH) return { type: "start" };
    if (T.bar === "dock" && dockGeom && y > dockGeom.dy && x > dockGeom.dx && x < dockGeom.dx + dockGeom.dw) {
      const i = Math.floor((x - dockGeom.dx - dockGeom.pad / 2) / (dockGeom.s + dockGeom.pad));
      if (dockGeom.apps[i]) return { type: "dock", app: dockGeom.apps[i] };
      return { type: "none" };
    }
    if (T.bar === "taskbar" && y >= LH - T.barH) {
      const sb = startRect();
      if (x >= sb.x && x < sb.x + sb.w) return { type: "start" };
      for (let i = 0; i < wins.length; i++) { const r = taskRect(i); if (x >= r.x && x < r.x + r.w) return { type: "task", i }; }
      return { type: "none" };
    }
    if (T.bar === "iconbar" && y >= LH - T.barH) {
      const i = Math.floor((x - 10) / 70);
      if (i >= 0 && i < iconList().length && T.iconSide !== "bottom") return { type: "dock", app: iconList()[i] };
      return null;
    }
    if (T.bar === "none" && y >= LH - 4) return null;
    return null;
  }
  function retryBoot() { startPost(); }
  function leaveSetup(r) {
    if (r === "save") { state.setupSaved = true; ctx.toast("Ayarlar kaydedildi, yeniden başlatılıyor"); }
    startPost();
  }
  function key(k) {
    if (phase === "post") {
      const sk = cfg.post?.setupKey;
      if (sk && (k.key === sk || (k.code === sk))) { phase = "setup"; state.setupSeen = true; bios.sel = 0; return true; }
      if (postInfo?.stuck === "kbd" && k.key === "F1") return true;
      return true;
    }
    if (phase === "setup") { const r = bios.setupKey(k); if (r) leaveSetup(r); return true; }
    if (phase === "fail") { if (k.key === "Enter") retryBoot(); return true; }
    if (phase === "text") { return textTerm ? textTerm.key(k) : true; }
    if (phase === "desktop") {
      if (k.key === "Escape" && menu) { menu = null; return true; }
      if ((k.key === "Meta" || k.key === "OS") && T.bar === "taskbar") { openMenu(startRect().x, LH - T.barH, appMenuItems(), true); return true; }
      const w = activeWin();
      if (w?.inst.key) return w.inst.key(k) !== false;
      return false;
    }
    return true;
  }

  // ---------- frame ----------
  function frame(now) {
    g.setTransform(SC, 0, 0, SC, 0, 0);
    g.textAlign = "left";
    if (phase === "dead" || phase === "off") { g.fillStyle = "#000"; g.fillRect(0, 0, LW, LH); return true; }
    if (phase === "post" || phase === "setup" || phase === "fail") {
      const t = now - t0;
      if (phase === "post") {
        postInfo = bios.post(t);
        if (postInfo.done) { afterPost(); return true; }
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
      bios.draw(g, ctx.W, ctx.H, phase, t, postInfo || { lines: [] });
      return true;
    }
    if (phase === "text") { drawText(textBuf); return true; }
    if (phase === "pre") { cfg.pre.draw(g, LW, LH, now - t0, api); return true; }
    if (phase === "splash") {
      const p = Math.min(1, (now - splashAt) / (cfg.splashMs || 3000));
      if (cfg.splash) cfg.splash(g, LW, LH, p); else { g.fillStyle = "#000"; g.fillRect(0, 0, LW, LH); }
      if (p >= 1) startDesktop();
      return true;
    }
    if (phase === "bye") {
      if (cfg.bye) cfg.bye(g, LW, LH, now - t0);
      else { g.fillStyle = "#000"; g.fillRect(0, 0, LW, LH); g.fillStyle = "#ffa500"; g.font = `${LH / 18}px ${T.font}`; g.textAlign = "center"; g.fillText("Bilgisayarınızı artık güvenle kapatabilirsiniz.", LW / 2, LH / 2); g.textAlign = "left"; }
      return true;
    }
    drawDesktop();
    const act = activeWin();
    wins.forEach((w) => drawWindow(w, w === act));
    drawBar();
    drawMenu();
    drawCursor();
    return true;
  }

  const api = {
    state,
    boot() {
      Object.assign(state, { posted: false, setupSeen: state.setupSeen, bootFail: null, fatal: null, desktop: false, shutdown: false, textMode: false });
      savers.forEach((f) => f()); savers.clear();
      wins = []; menu = null; fs = null; term = null; textTerm = null;
      startPost();
    },
    off() { phase = "off"; wins = []; menu = null; },
    frame,
    key,
    pointer,
    action(a) {
      if (a.startsWith("open:")) open(a.slice(5));
      if (phase === "pre") cfg.pre.action?.(a, api);
      cfg.onAction?.(a, api);
    },
    next() { if (phase === "pre") { startSplash(); } },
    open, close, wins: () => wins, get phase() { return phase; },
    // lesson helpers ("Do it for me"): they go through the same paths as the mouse and keyboard
    showWindow(w) { w.min = false; focus(w); },
    moveTop(dx = 60, dy = 30) { const w = activeWin(); if (!w || (T.tiled)) return; w.x = Math.round(w.x + dx); w.y = Math.round(Math.max(top(), w.y + dy)); state.moved = true; },
    closeTop() { const w = activeWin(); if (w) close(w); },
    // click inside an app the way the mouse does (coordinates are the app's own)
    clickApp(app, x, y) { const w = wins.find((v) => v.app === app) || open(app); if (!w) return; focus(w); w.inst.pointer?.("down", x, y, w.w, w.h); w.inst.pointer?.("up", x, y, w.w, w.h); },
    // Minesweeper: open cells one by one until the game ends (a mine or a win)
    playMines() { const w = wins.find((v) => v.app === "mines") || open("mines"); if (!w) return; const n = Math.round((w.inst.w - 16) / 18); for (let i = 0; i < n * n && !state.mines; i++) api.clickApp("mines", 8 + (i % n) * 18 + 8, 30 + Math.floor(i / n) * 18 + 8); },
    pickWallpaper() { api.clickApp("settings", 10 + (((ctx.store.get("wall", 0) || 0) + 1) % Math.max(1, T.wallpapers.length)) * 66 + 20, 50); },
    scribble() {
      const w = wins.find((x) => x.app === "paint") || open("paint"); if (!w) return;
      focus(w);
      const p = (t, x, y) => w.inst.pointer(t, x, y, w.w, w.h);
      p("down", 40, 80); for (let i = 1; i <= 12; i++) p("move", 40 + i * 12, 80 + Math.round(Math.sin(i / 2) * 30)); p("up", 190, 80);
    },
    playNotes(n = 5) {
      const w = wins.find((x) => x.app === "piano") || open("piano"); if (!w) return;
      focus(w);
      "asdfghjk".slice(0, n).split("").forEach((k, i) => setTimeout(() => w.inst.key({ key: k }), i * 220));
    },
    get term() { return phase === "text" ? textTerm : term; },
    typeLine(text) {
      const t = phase === "text" ? textTerm : term;
      if (!t) return;
      if (phase === "desktop") open("term");
      t.submit(text);
    },
    enterSetup() {
      if (!bios) return;
      if (phase !== "post" && phase !== "setup") api.boot(); // the helper restarts the machine, like pressing the key during POST
      phase = "setup"; state.setupSeen = true;
    },
    // lesson helper: in setup, set the boot order to entry i (0 = factory order) and save with F10
    setupBoot(i) {
      if (!bios) return;
      if (phase !== "setup") api.enterSetup();
      bios.sel = Math.max(0, bios.items.findIndex((x) => x.k === "boot"));
      bios.set.boot = i % bios.boot.length; bios.changed = true;
      key({ key: "F10", ctrl: false, alt: false, shift: false });
    },
    get bios() { return bios; },
  };
  return api;
}

function wrap(g, text, maxW) {
  text = screenEnText(text);
  const out = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const word of para.split(/(\s+)/)) {
      if (g.measureText(line + word).width > maxW && line) { out.push(line); line = word.trimStart(); }
      else line += word;
    }
    out.push(line);
  }
  return out;
}

export { wrap };
