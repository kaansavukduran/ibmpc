// S4 · Serbest terminal: pick a shell from any era, type freely; each shell's files are kept in this browser.
// Shell engines are shared with Terminal Kadıköy (src/apps/terminal/src); their parity tests run in tests/tk.
import { ShellSession, TermBuf } from "./kits/terminal.js";
import { VFS } from "../apps/terminal/src/shell/vfs.ts";

const SHELLS = [
  { k: "tcsh", y: 1981, tr: "tcsh, FreeBSD", en: "tcsh, FreeBSD", host: "muze" },
  { k: "nu", y: 2019, tr: "Nushell, tablolar ve borular", en: "Nushell, tables and pipelines", host: "muze" },
  { k: "sh", y: 1979, tr: "sh, Bourne kabuğu ailesi (bugünkü POSIX sh)", en: "sh, the Bourne shell family (today's POSIX sh)", host: "muze" },
  { k: "cmd", y: 1993, tr: "cmd.exe, Windows NT komut istemi", en: "cmd.exe, Windows NT command prompt", host: "MUZE-PC" },
  { k: "bash", y: 1989, tr: "bash, GNU/Linux", en: "bash, GNU/Linux", host: "muze" },
  { k: "fish", y: 2005, tr: "fish, dostça kabuk", en: "fish, the friendly shell", host: "muze" },
  { k: "ps5", y: 2016, tr: "Windows PowerShell 5.1", en: "Windows PowerShell 5.1", host: "MUZE-PC" },
  { k: "zsh", y: 2019, tr: "zsh, macOS'un varsayılanı", en: "zsh, the macOS default", host: "muze-mac" },
  { k: "ps7", y: 2020, tr: "PowerShell 7 (her platformda)", en: "PowerShell 7 (cross-platform)", host: "MUZE-PC" },
].sort((a, b) => a.y - b.y);

const KEY = (k) => "atolye-fs-" + k;
const MAX = 400_000; // characters; above this the disk is not saved (localStorage is small)

export function freeTerminal(root, { en = false, store } = {}) {
  const T = (tr, e) => (en ? e : tr);
  root.innerHTML = `<div class="l-row" role="group" aria-label="${T("Kabuk seç", "Pick a shell")}">${SHELLS.map((s) => `<button class="l-chip" data-sh="${s.k}" aria-pressed="false">${s.y} · ${en ? s.en : s.tr}</button>`).join("")}</div>
    <canvas class="ft-scr" tabindex="0" role="application" aria-label="${T("Terminal. Tıkla ve yaz; Tab tamamlar, yukarı ok geçmişi getirir. Çıkmak için Esc.", "Terminal. Click and type; Tab completes, up arrow recalls history. Esc to leave.")}"></canvas>
    <form class="ft-bar"><input aria-label="${T("Komut", "Command")}" placeholder="${T("Komut yaz, Enter", "Type a command, Enter")}" autocapitalize="off" autocomplete="off" spellcheck="false"><button>${T("Çalıştır", "Run")}</button></form>
    <p class="l-dim ft-st" role="status"></p>
    <div class="l-row"><button class="l-chip" data-reset>${T("Bu kabuğun diskini sıfırla", "Reset this shell's disk")}</button></div>`;
  const cv = root.querySelector("canvas"), g = cv.getContext("2d");
  const st = root.querySelector(".ft-st");
  const COLS = 80, ROWS = 24, CW = 9, CH = 18, FONT = "15px ui-monospace, Menlo, Consolas, monospace";
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = (COLS * CW + 16) * dpr; cv.height = (ROWS * CH + 12) * dpr;
  cv.style.aspectRatio = `${COLS * CW + 16} / ${ROWS * CH + 12}`;
  g.scale(dpr, dpr);
  let s = null, spec = null, dirty = true;

  const save = () => {
    if (!s) return;
    try {
      const j = JSON.stringify(s.fs.toJSON());
      if (j.length > MAX) { st.textContent = T("Disk çok büyüdü: bu kez kaydedilmedi.", "The disk got too big: not saved this time."); return; }
      localStorage.setItem(KEY(spec.k), j);
    } catch { st.textContent = T("Tarayıcı kaydetmeye izin vermedi.", "The browser did not allow saving."); }
  };
  function open(k) {
    spec = SHELLS.find((x) => x.k === k) || SHELLS[0];
    store?.set("sh", spec.k);
    root.querySelectorAll("[data-sh]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.sh === spec.k));
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY(spec.k)) || "null"); } catch { /* bozuk kayıt: yeni disk */ }
    const motd = T(`${spec.tr} · ${spec.y}\r\nDosyaların bu tarayıcıda kalır. Örnek: ${spec.k.startsWith("ps") ? "New-Item not.txt; Get-ChildItem" : spec.k === "cmd" ? "echo merhaba > not.txt & dir" : "echo merhaba > not.txt; ls"}\r\n\r\n`,
      `${spec.en} · ${spec.y}\r\nYour files stay in this browser. Try: ${spec.k.startsWith("ps") ? "New-Item note.txt; Get-ChildItem" : spec.k === "cmd" ? "echo hello > note.txt & dir" : "echo hello > note.txt; ls"}\r\n\r\n`);
    s = new ShellSession(spec.k, {
      buf: new TermBuf(COLS, ROWS), host: spec.host, motd,
      init: saved ? (fs) => { fs.root = VFS.fromJSON(saved).root; } : undefined,
      onCmd: () => { save(); dirty = true; },
    });
    st.textContent = saved ? T("Kayıtlı disk yüklendi.", "Saved disk loaded.") : T("Yeni disk.", "New disk.");
    dirty = true;
  }
  const key = (e) => {
    if (!s) return;
    if (e.key === "Escape") { cv.blur(); return; }
    if (e.key === "Tab" && e.shiftKey) return;
    if (s.key({ key: e.key, ctrl: e.ctrlKey || e.metaKey, alt: e.altKey, shift: e.shiftKey })) { e.preventDefault(); dirty = true; }
  };
  cv.addEventListener("keydown", key);
  cv.addEventListener("pointerdown", () => cv.focus());
  root.querySelector("form").addEventListener("submit", (e) => {
    e.preventDefault();
    const inp = e.target.querySelector("input");
    if (!s || s.busy) return;
    s.submit(inp.value); inp.value = ""; dirty = true;
  });
  root.querySelectorAll("[data-sh]").forEach((b) => b.addEventListener("click", () => open(b.dataset.sh)));
  root.querySelector("[data-reset]").addEventListener("click", () => {
    localStorage.removeItem(KEY(spec.k)); open(spec.k);
    st.textContent = T("Disk sıfırlandı.", "Disk reset.");
  });
  let blinkAt = 0;
  (function loop(now) {
    if (dirty || now - blinkAt > 265) {
      blinkAt = now; dirty = false;
      g.fillStyle = "#0b0b0b"; g.fillRect(0, 0, COLS * CW + 16, ROWS * CH + 12);
      s?.buf.draw(g, 8, 6, CW, CH, FONT, { cursor: document.activeElement === cv });
    }
    requestAnimationFrame(loop);
  })(0);
  open(store?.get("sh", "bash") || "bash");
  return { open, get session() { return s; } };
}
