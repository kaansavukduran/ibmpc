// 1989: GRiDPad 1900. A pen tablet running MS-DOS, built for field workers who filled in forms by hand.
import { handDevice, box, mat, tag } from "../kits/handdevice.js";
import { tone } from "../kits/sound.js";

const BG = "#b8c3c6", FG = "#14233d";
const ITEMS = ["Sayaç mührü sağlam", "Kablo hasarsız", "Topraklama var", "Etiket okunuyor"];

export default handDevice({
  slab: {
    w: 30, h: 23, d: 3.6, color: 0x4a4d50, rough: 0.7, metal: 0.1, back: 0x3c3f42, sw: 21.5, sh: 13.4, sy: 12.4, r: 1.0, soc: "80C86", camera: false,
    glass: 0x30353a, offColor: 0x9aa4a8, lean: 0.75, storageLabel: "RAM KART",
    extra: (body) => {
      // carrying grip along the top and the tethered pen
      body.add(box(18, 1.6, 1.7, mat(0x2e3033, 0.8), 0, 23.8, 0.95, 0.5)); // sits on the front shell's top edge, clear of the back cover
      const pen = box(0.5, 14, 0.5, mat(0x222222, 0.4), -14.2, 10, 1.4, 0.2); tag(pen, { act: "pen" }); body.add(pen);
    },
  },
  screen: { lw: 640, lh: 400, scale: 1.5, size: [21.5, 13.4] },
  os: {
    mono: true, bg: BG, fg: FG, fs: 17, lock: null, home: "list", keyboard: "screen", carrier: "GRiD", stylus: true,
    font: "'Courier New', monospace", title: "GRiD menü (MS-DOS 3.3)",
    apps: ["form", "dos", "sketch", "notes", "calc", "calendar", "clock"],
    names: { form: "Saha formu (kalemle)", dos: "DOS komut satırı", sketch: "İmza ve çizim", notes: "Not (kalem klavyesi)", calc: "Hesap makinesi", calendar: "Takvim", clock: "Saat" },
    walls: [BG],
    boot: (g, W, H, p) => {
      g.fillStyle = BG; g.fillRect(0, 0, W, H); g.fillStyle = FG; g.font = "16px 'Courier New', monospace";
      ["GRiD Systems BIOS (müze kopyası)", "80C86 · 1024K bellek testi " + (p > 0.3 ? "TAMAM" : "..."), p > 0.5 ? "Kalem sayısallaştırıcı ... hazır" : "", p > 0.7 ? "MS-DOS 3.3 yükleniyor..." : ""].forEach((l, i) => g.fillText(l, 16, 30 + i * 22));
    },
    bootMs: 2600,
    extraApps: ({ ctx, state, T, R, header, top, LW, LH, fs }) => ({
      form: () => {
        const ticks = ITEMS.map(() => false);
        const sig = [];
        let cur = null, sent = false;
        const sigBox = () => ({ x: LW * 0.55, y: top + fs * 3.5, w: LW * 0.4, h: LH * 0.4 });
        return {
          draw() {
            const h = header("Saha formu 7-B");
            ITEMS.forEach((n, i) => {
              const y = top + h + fs * 1.4 + i * fs * 2.2;
              ctx.g.strokeStyle = FG; ctx.g.lineWidth = 1.5; ctx.g.strokeRect(14.5, y - fs * 0.6, fs * 1.2, fs * 1.2);
              if (ticks[i]) { ctx.g.beginPath(); ctx.g.moveTo(16, y); ctx.g.lineTo(14 + fs * 0.5, y + fs * 0.5); ctx.g.lineTo(14 + fs * 1.3, y - fs * 0.7); ctx.g.stroke(); }
              T(n, 24 + fs * 1.2, y);
            });
            const b = sigBox();
            ctx.g.setLineDash([5, 4]); ctx.g.strokeRect(b.x + 0.5, b.y + 0.5, b.w, b.h); ctx.g.setLineDash([]);
            T("İmza (kalemle)", b.x + 6, b.y - fs * 0.6, { size: fs * 0.8 });
            ctx.g.lineWidth = 2; [...sig, ...(cur ? [cur] : [])].forEach((s) => { ctx.g.beginPath(); s.forEach(([x, y], i) => (i ? ctx.g.lineTo(x, y) : ctx.g.moveTo(x, y))); ctx.g.stroke(); }); ctx.g.lineWidth = 1;
            const ready = ticks.every(Boolean) && sig.length;
            ctx.g.strokeRect(LW - 170.5, LH - fs * 3 + 0.5, 150, fs * 2);
            if (ready && !sent) R(LW - 170, LH - fs * 3, 150, fs * 2, FG);
            T(sent ? "Kaydedildi ✓" : "Kaydet", LW - 95, LH - fs * 2, { a: "center", b: true, c: ready && !sent ? BG : FG });
            if (!ready) T("Dört kutuyu işaretle ve imzala.", 14, LH - fs * 2, { size: fs * 0.85 });
          },
          tap(x, y) {
            const b = sigBox();
            if (x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) { cur = [[x, y]]; return; }
            const i = Math.round((y - top - fs * 2.2 - fs * 1.4) / (fs * 2.2));
            if (x < LW * 0.5 && ITEMS[i] != null && Math.abs(y - (top + fs * 2.2 + fs * 1.4 + i * fs * 2.2)) < fs) { ticks[i] = !ticks[i]; tone(1700, 0.02, { vol: 0.03 }); return; }
            if (x > LW - 170 && y > LH - fs * 3 && ticks.every(Boolean) && sig.length && !sent) { sent = true; state.formDone = true; tone(988, 0.08, { vol: 0.04 }); setTimeout(() => tone(1318, 0.1, { vol: 0.04 }), 90); }
          },
          move(x, y) { if (cur) cur.push([x, y]); },
          up() { if (cur && cur.length > 2) { sig.push(cur); state.drew = true; } cur = null; },
          tickAll() { ticks.fill(true); sig.push([[LW * 0.6, top + 120], [LW * 0.7, top + 90], [LW * 0.8, top + 130]]); },
        };
      },
      dos: () => {
        const lines = ["MS-DOS 3.3 (müze kopyası)", "Yardım için YARDIM yaz.", ""];
        let cmd = "";
        const run = (c) => {
          const u = c.trim().toUpperCase();
          const out = {
            "": [], DIR: [" C:\\ dizini", "FORM     EXE    48120", "KALEM    SYS     6211", "VERI     DAT   102400", "        3 dosya", `${(((ctx.swap?.("storage") === "512" ? 512 : 256) * 1024) - 156731).toLocaleString("tr-TR")} bayt boş (${ctx.swap?.("storage") === "512" ? 512 : 256} KB bellek kartı)`],
            VER: ["MS-DOS Sürüm 3.30"], MEM: ["1024K bellek, 640K kullanılabilir"], YARDIM: ["DIR  VER  MEM  CLS  FORM  CIK"], HELP: ["DIR  VER  MEM  CLS  FORM  CIK"],
          }[u];
          if (u === "CLS") { lines.length = 0; return; }
          if (u === "FORM") { setTimeout(() => self.os.open("form")); return; }
          if (u === "CIK" || u === "EXIT") { setTimeout(() => self.os.home()); return; }
          lines.push(...(out || ["Komut ya da dosya adı hatalı"]));
          state.dos = (state.dos || 0) + 1;
        };
        const self = {
          kb: true,
          draw() {
            const h = header("DOS");
            const vis = Math.floor((LH - top - h - 168) / (fs * 1.2)) - 1;
            [...lines, "C:\\>" + cmd + (Math.floor(performance.now() / 500) % 2 ? "_" : "")].slice(-vis).forEach((l, i) => T(l, 10, top + h + fs * 0.9 + i * fs * 1.2));
          },
          key(k) {
            if (k.key === "Enter") { lines.push("C:\\>" + cmd); run(cmd); cmd = ""; return true; }
            if (k.key === "Backspace") { cmd = cmd.slice(0, -1); return true; }
            if (k.key.length === 1) { cmd += k.key; state.typed += k.key; return true; }
            return false;
          },
        };
        return self;
      },
    }),
  },
  // S1: GRiDPad 1900'ün iki bellek kartı yuvası 256K ve 512K kart alıyordu (kaynak: hyperlogos.org GRiDPad sayfası).
  swaps: {
    storage: [
      { id: "256", name: "256 KB bellek kartı", t: "Pille beslenen yarı iletken kart. DIR'da yaklaşık 105 KB boş yer kalır." },
      { id: "512", name: "512 KB bellek kartı", t: "İki kat kapasite: DIR'daki boş yer yaklaşık 359 KB olur. Kart pilsiz kalırsa veri silinir." },
    ],
  },
  tour: {
    soc: { name: "Intel 80C86, 10 MHz", t: "IBM PC'deki 8086'nın az enerji harcayan CMOS sürümü. Yani içi bir PC'ydi.", like: "PC beyni, tutumlu sürüm." },
    ram: { name: "Bellek: 1 MB", t: "Programlar için 640 KB, kalanı RAM disk olarak.", like: "Masa." },
    storage: { name: "Bellek kartları (sabit disk yok)", t: "Dayanıklılık için dönen disk yerine yarı iletken bellek kartları kullanılıyordu.", like: "Sarsıntıya dayanıklı çekmece." },
    battery: { name: "NiCd pil paketi", t: "Yaklaşık 3 saat çalışma.", like: "Yakıt deposu." },
    radio: { name: "Seri port", t: "Gün sonunda formlar kabloyla merkeze aktarılırdı.", like: "Kablolu köprü." },
  },
  tourOrder: ["soc", "ram", "storage", "battery", "radio"],
  views: { genel: { pos: [36, 34, 50], target: [0, 8, 0] }, ekran: { pos: [0, 18, 26], target: [0, 9, 2] } },
  spotBase: [30, 6],
  homeHint: "Üstteki <b>◀</b>'ye dokun ya da alttaki Ana ekran düğmesine bas.",
  bootHint: "BIOS ve DOS açılışını izle: bu cihaz aslında kalemli bir PC.",
  lessons: [
    { title: "Kalemle form doldurmak", steps: [
      { t: "Menüden <b>Saha formu</b>'nu aç.", check: (S) => S.opened.includes("form"), doIt: (os) => os.open("form") },
      { t: "Dört kutuya kalemle (fareyle) dokun, imza alanına imza at ve <b>Kaydet</b>'e dokun.", check: (S) => S.formDone, doIt: (os) => { if (os.appName !== "form") os.open("form"); os.app.tickAll(); os.app.tap(600, 370); }, why: "GRiDPad 1989'da sigorta, depo ve saha işçileri için yapıldı: klavye yerine kalem, kâğıt form yerine ekran. Tabletlerin ilk gerçek işi buydu." },
    ] },
    { title: "Kalemin altındaki DOS", steps: [
      { t: "<b>DOS komut satırı</b>'nı aç, <b>dir</b> yaz ve Enter'a bas.", check: (S) => (S.dos || 0) >= 1, doIt: (os) => { os.open("dos"); os.typeText("dir"); os.app.key({ key: "Enter" }); }, why: "Arayüz kalemle çalışsa da altında sıradan bir MS-DOS vardı: o dönemin PC programları burada da çalışabiliyordu." },
    ] },
  ],
  simNote: "Görsel simülasyon: GRiDPad'in açılışı, DOS menüsü, kalemle saha formu ve DOS komut satırı yeniden çizildi. GRiD logosu ve özgün yazılım kullanılmadı; DOS komutları küçük bir alt kümedir.",
});
