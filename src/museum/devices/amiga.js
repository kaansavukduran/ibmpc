// 1985: Amiga 1000. Kickstart from floppy, then the Workbench disk; custom chips, real multitasking.
import { THREE, M, mat, box, cyl, group, label, dip, tag, board, squareChip, cable, liftMoveDrop } from "../kit3d.js";
import { crtMonitor, wedgeCase } from "../kits/retro3d.js";
import { pcDevice } from "../kits/pcdevice.js";
import { tone } from "../kits/sound.js";

const CREAM = 0xe4dece;

function build(scr) {
  const root = new THREE.Group();
  const parts = {};
  const shell = mat(CREAM, 0.6);
  const W = 45, D = 33, H = 10;
  const WH = H - 0.4; // the walls stop under the top (its underside is at H - 0.4)
  const base = group(box(W, 1, D, shell, 0, 0.5, 0, 0.3), box(W, WH, 1, shell, 0, WH / 2, -D / 2 + 0.5, 0.3), box(1, WH, D, shell, -W / 2 + 0.5, WH / 2, 0, 0.3), box(1, WH, D, shell, W / 2 - 0.5, WH / 2, 0, 0.3));
  const front = box(W, WH - 3, 1, shell, 0, (WH + 3) / 2, D / 2 - 0.5, 0.3);
  base.add(front);
  const slot = box(9, 0.5, 0.4, M.slot, 15.1, 4.2, D / 2 + 0.05, 0.1);
  tag(slot, { act: "disk" });
  base.add(slot);
  const pled = cyl(0.3, 0.3, mat(0x330000, 0.3), 12, -16, 6.5, D / 2 + 0.05); pled.rotation.x = Math.PI / 2; base.add(pled);
  const top = box(W, 0.8, D, shell, 0, H, 0, 0.4);
  tag(top, { action: "lid" });
  base.add(top);
  const pw = box(1.2, 2, 0.8, M.black, W / 2 - 3, 5, -D / 2 - 0.2, 0.2);
  tag(pw, { action: "power" });
  base.add(pw);
  // board with the custom chips
  const b = board(40, 26, { m: M.pcb });
  b.position.set(0, 1, -2);
  const put = (name, obj, x, z) => { obj.position.set(x, 0.16, z); tag(obj, { part: name }); parts[name] = obj; b.add(obj); };
  put("cpu", group(dip(64, "MC68000")), -6, -1); // clear of the power supply
  put("chips", group((() => { const c = squareChip(2.6, "Agnus"); c.position.x = -3.5; return c; })(), (() => { const c = dip(48, "Denise"); c.position.x = 1; return c; })(), (() => { const c = dip(48, "Paula"); c.position.set(1, 0, 2.4); return c; })()), 4, -5);
  const ram = group();
  for (let i = 0; i < 16; i++) { const c = dip(16, "41256"); c.rotation.y = Math.PI / 2; c.position.set(-7 + (i % 8) * 1.6, 0, Math.floor(i / 8) * 2.6); ram.add(c); }
  put("ram", ram, -6, 5);
  put("wom", group(box(10, 0.15, 5, M.pcb, 0, 1.6, 0, 0.02), (() => { const r = group(); for (let i = 0; i < 6; i++) { const c = dip(16, "WCS"); c.position.set(-4.5 + i * 1.8, 1.7, 0); c.rotation.y = Math.PI / 2; r.add(c); } return r; })()), 5, 9);
  base.add(b);
  const fd = group(box(10, 3, 14, mat(0x888888, 0.4, 0.6), 0, 1.5, 0, 0.2));
  fd.position.set(15.1, 1.16, 8.5); // on the board, beside the daughterboard, behind its front slot
  tag(fd, { part: "floppy" }); parts.floppy = fd;
  base.add(fd);
  const psu = group(box(9, 6, 10, mat(0x9aa0a5, 0.35, 0.7), 0, 3, 0, 0.2));
  psu.position.set(-15, 1.16, -9); // standing on the board's back corner
  tag(psu, { part: "psu" }); parts.psu = psu;
  base.add(psu);
  root.add(base);
  // monitor on top, keyboard in front
  const mon = crtMonitor(scr, { w: 36, h: 30, d: 34, color: CREAM, sw: 27, sh: 20 });
  mon.obj.position.set(0, H + 0.4, -6);
  root.add(mon.obj);
  const rows = [
    ["Esc", "F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10"],
    [..."1234567890".split(""), "-", "Backspace"],
    ["Tab", ..."QWERTYUIOP".split(""), "Return"],
    ["Ctrl", ..."ASDFGHJKL".split(""), ";"],
    ["Shift", ..."ZXCVBNM".split(""), ",", ".", "Shift"],
    ["Alt", "A", "Space", "A", "Alt"],
  ].map((r) => r.map((k) => [k, { Backspace: 2, Tab: 1.5, Return: 2, Ctrl: 1.6, Shift: 2.2, Space: 8, Alt: 1.4 }[k] || 1]));
  const kb = wedgeCase({ w: 44, d: 15, hb: 3.4, hf: 2.2, color: CREAM, rows, keyOpts: { unit: 2.1, gap: 0.3, h: 0.8, m: mat(0xf0ebdd, 0.6), bg: "#f0ebdd", fg: "#555", font: 16 }, keyZ: 0.5 });
  kb.keys.traverse((o) => { const k = o.userData.key; if (k == null) return; o.userData.key = { Esc: "Escape", Backspace: "Backspace", Return: "Enter", Space: " ", Tab: "Tab" }[k] ?? (/^F\d+$/.test(k) ? k : k.length === 1 ? k.toLowerCase() : "x" + k); });
  kb.obj.position.set(0, 0, 30);
  tag(kb.obj, { part: "kbd" }); parts.kbd = kb.obj;
  root.add(kb.obj);
  const disk = group(box(9, 0.3, 9.4, mat(0x2050a0, 0.5), 0, 0.15, 0, 0.2), box(5, 0.05, 3, M.steel, 0, 0.33, -3, 0.05));
  disk.position.set(34, 0, 18); // clear of where the monitor is set down
  tag(disk, { act: "disk" });
  root.add(disk);
  tag(mon.power, { action: "power" });
  // cables (Kaan, 2026-12-11): the keyboard into the A1000's front jack, the monitor into its back
  root.add(cable({ obj: kb.obj, side: "back", fy: 0.5 }, { obj: base, side: "front", fx: 0.3, fy: 0.25 }, { r: 0.22 }));
  root.add(cable({ obj: mon.obj, side: "back", fy: 0.12, lead: 1.5 }, { obj: base, side: "back", fx: 0.4, fy: 0.4 }, { r: 0.3 }));
  return {
    root, parts, screen: mon.screen, power: pw,
    // the monitor is first set down beside the computer, then the top is lifted off and laid on the desk at the left
    lid: (p) => {
      const c = (x) => Math.max(0, Math.min(1, x)), m = c(p * 3), a = c(p * 3 - 1), q = c(p * 3 - 2);
      const [mu, mm, md] = liftMoveDrop(m), [, tm, td] = liftMoveDrop(q);
      mon.obj.position.set(mm * 44, (H + 0.4 + 2 * mu) * (1 - md), -6);
      top.position.set(-tm * (W + 4), H + a * 4 - td * (H + 4 - 0.4), 0);
    },
    onPower: (on) => { pled.material = on ? mat(0xff3322, 0.3, 0, { emissive: 0xff3322, emissiveIntensity: 1.5 }) : mat(0x330000, 0.3); },
  };
}

let stage = 0, stageAt = 0;
function promptScreen(g, W, H, text, t) {
  g.fillStyle = "#fff"; g.fillRect(0, 0, W, H);
  // a drawn floppy disk being pushed in (no copied artwork)
  const cx = W / 2, cy = H / 2 - 10, bob = Math.sin(t / 300) * 4;
  g.fillStyle = "#2050a0"; g.fillRect(cx - 28, cy - 30 + bob, 56, 58);
  g.fillStyle = "#c8c8c8"; g.fillRect(cx - 14, cy - 30 + bob, 28, 18);
  g.fillStyle = "#fff"; g.fillRect(cx - 20, cy + 2 + bob, 40, 22);
  g.fillStyle = "#000"; g.font = "12px 'Courier New', monospace"; g.textAlign = "center";
  g.fillText(text, cx, cy + 48);
  g.beginPath(); g.moveTo(cx, cy + 70); g.lineTo(cx - 8, cy + 60); g.lineTo(cx + 8, cy + 60); g.closePath(); g.fill();
  g.textAlign = "left";
}

const spec = {
  build,
  screen: { lw: 640, lh: 400, scale: 2, size: [27, 20], aspect: 4 / 3 },
  os: {
    theme: "amiga",
    shell: null,
    pre: {
      start(api) { stage = 0; api.state.kick = false; api.state.wb = false; },
      draw(g, W, H, t, api) {
        if (stage === 0) promptScreen(g, W, H, "Kickstart diskini takın", t);
        else if (stage === 1) { g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.fillStyle = "#000"; g.font = "12px 'Courier New', monospace"; g.textAlign = "center"; g.fillText("Kickstart belleğe yükleniyor...", W / 2, H / 2); g.textAlign = "left"; if (performance.now() - stageAt > 1600) { stage = 2; tone(880, 0.06); } }
        else if (stage === 2) promptScreen(g, W, H, "Workbench diskini takın", t);
        else { g.fillStyle = "#0055aa"; g.fillRect(0, 0, W, H); if (performance.now() - stageAt > 1200) api.next(); }
      },
      action(a, api) {
        if (a !== "disk") return;
        if (spec._ctx?.missing("floppy")) { spec._ctx.toast("Disket sürücüsü yerinde değil."); return; }
        if (stage === 0) { stage = 1; stageAt = performance.now(); api.state.kick = true; tone(200, 0.05, { type: "square", vol: 0.05 }); }
        else if (stage === 2) { stage = 3; stageAt = performance.now(); api.state.wb = true; tone(200, 0.05, { type: "square", vol: 0.05 }); }
      },
    },
    splashMs: 10,
    amigaTitle: "Workbench sürüm 1.0   (müze canlandırması)",
    apps: ["notes", "paint", "calc", "ball", "piano", "files", "about"],
    icons: ["files", "ball", "notes", "paint"],
    iconArt: { files: "disk" },
    names: { notes: "Not Defteri", paint: "Çizim", calc: "Hesap", ball: "Top (çoklu görev)", piano: "Müzik", files: "Workbench", about: "Amiga hakkında" },
    about: ["Amiga 1000", "Kickstart 1.0, Workbench 1.0", "", "Bellek: 256 KB (çip belleği)", "Görüntü: 4096 renkten 32'si aynı anda", "Ses: 4 kanallı stereo", "", "(Müze canlandırması)"],
    shutdownLabel: "Kapat",
  },
  tourOrder: ["cpu", "chips", "ram", "wom", "floppy", "psu", "kbd"],
  swaps: {
    "ram": [
      {
        "id": "256",
        "name": "256 KB",
        "t": "Fabrika belleği: hem görüntü hem program için çip belleği."
      },
      {
        "id": "512",
        "name": "512 KB (ön kapak kartı)",
        "t": "Ön kapağın arkasındaki yuvaya 256 KB'lık kart takılırdı; çoğu Amiga 1000 sahibi bunu yaptı, birçok program 512 KB ister.",
        "about": [
          "Bellek: 256 KB (çip belleği)",
          "Bellek: 512 KB (çip belleği)"
        ]
      },
      {
        "id": "fast",
        "name": "512 KB + 2 MB hızlı bellek (yan genişleme)",
        "t": "Yandaki genişleme yolu üzerinden ek 'hızlı bellek' (fast RAM): sadece işlemcinin kullandığı, görüntü çiplerinin beklemediği bellek.",
        "about": [
          "Bellek: 256 KB (çip belleği)",
          "Bellek: 512 KB çip + 2 MB hızlı"
        ]
      }
    ]
  },
  tour: {
    cpu: { name: "İşlemci: Motorola 68000", t: "7,16 MHz. İşin çoğunu özel yongalara bıraktığı için aynı anda birçok program akıcı çalıştı (çoklu görev).", like: "İşleri dağıtan şef.", out: "İşlemci yok: hiçbir şey çalışmaz.", effect: "dead" },
    chips: { name: "Özel yongalar: Agnus, Denise, Paula", t: "Agnus belleği ve çizimi yönetir, Denise görüntüyü üretir, Paula sesi ve diski. Amiga'nın 'üç kız kardeşi': oyunları ve videoyu bu yüzden çok iyi yapardı.", like: "Şefin üç uzman yardımcısı.", out: "Özel yongalar yok: ekran ve ses gelmez.", effect: "dead" },
    ram: { name: "Bellek: 256 KB", t: "Görüntü ve ses verisi de bu 'çip belleğinde' dururdu.", like: "Ortak çalışma masası.", out: "Bellek yok: açılmaz.", effect: "dead" },
    wom: { name: "WOM: yazılabilir Kickstart belleği", t: "Amiga 1000'de işletim sisteminin çekirdeği (Kickstart) ROM'da değildi: her açılışta disketten bu belleğe yüklenirdi. Sonraki modellerde ROM'a geçti.", like: "Her sabah okunan tarif kartı.", out: "WOM yok: Kickstart yüklenemez.", effect: "dead" },
    floppy: { name: "3,5 inç disket sürücü (880 KB)", t: "Hem Kickstart hem Workbench disketten gelirdi: önce biri, sonra diğeri takılırdı.", like: "Posta kutusu.", out: "Sürücü yok: Kickstart yüklenemez." },
    psu: { name: "Güç kaynağı", t: "Kasanın içinde, fanlı.", like: "Trafo.", out: "Güç yok.", effect: "dead" },
    kbd: { name: "Klavye (kasanın altına park edilir)", t: "Kullanılmadığında kasanın altındaki boşluğa itilirdi: 'klavye garajı'.", like: "Garajdaki araba.", out: "Klavye yok.", effect: "noKeys" },
  },
  views: { genel: { pos: [52, 62, 104], target: [0, 18, 4] }, ekran: { pos: [0, 28, 44], target: [0, 26, -4] }, ic: { pos: [0, 56, 40], target: [0, 2, -2] } },
  spotBase: [44, -8],
  lessons: [
    { title: "Çoklu görev: aynı anda iki iş", steps: [
      { t: "<b>Top (çoklu görev)</b> simgesine iki kez tıkla: zıplayan top açılır.", check: (S) => S.ball, doIt: (os) => os.open("ball") },
      { t: "Top zıplarken <b>Çizim</b>'i aç ve bir şey çiz. Top durmuyor: iki program aynı anda çalışıyor.", check: (S) => S.drew, doIt: (os) => os.scribble(), why: "1985'te ev bilgisayarlarında bu nadirdi. Amiga'nın işletim sistemi, programlar arasında saniyede yüzlerce kez geçiş yapardı (önleyici çoklu görev)." },
      { t: "<b>Müzik</b>'i aç, A S D F tuşlarıyla çal. Paula yongası 4 sesi aynı anda çalabilir.", check: (S) => (S.played || 0) >= 3, doIt: (os) => os.playNotes(4) },
    ] },
  ],
  simNote: "Görsel simülasyon: Kickstart ve Workbench disket istemleri, mavi-turuncu Workbench ve çoklu görev aslına göre canlandırıldı; özgün Kickstart görseli ve zıplayan top demosunun kendisi kullanılmadı, benzer fikirde özgün bir demo çizildi.",
};
spec.firstSteps = [
  { t: "Açma düğmesi <b>arkada, sağda</b>. Ona ya da <b>Aç</b>'a bas.", target: "power", check: (S) => S.on },
  { t: "Ekran Kickstart disketini istiyor. Masadaki mavi diskete ya da kasadaki <b>disket yuvasına</b> tıkla.", target: "obj:disk", check: (S) => S.kick, doIt: (os) => os.action("disk") },
  { t: "Kickstart belleğe yüklendi. Şimdi <b>Workbench</b> disketini iste: aynı diskete bir kez daha tıkla.", target: "obj:disk", check: (S) => S.wb, doIt: (os) => os.action("disk") },
  { t: "Workbench masaüstü geldi.", target: "screen", check: (S) => S.desktop },
];
export default pcDevice(spec);
