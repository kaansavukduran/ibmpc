// 1996: Palm Pilot. 160×160 monochrome touch screen, Graffiti handwriting area, four app buttons and HotSync cradle.
import { handDevice, box, mat, tag, label } from "../kits/handdevice.js";
import { recognize, STROKE_HELP } from "../kits/strokes.js";
import { tone } from "../kits/sound.js";

const BG = "#a9b39a", FG = "#1c2318";
let stroke = null;

const pad = {
  h: 62,
  draw(g, W, H, os, phase) {
    g.fillStyle = BG; g.fillRect(0, 0, W, H);
    g.strokeStyle = FG; g.fillStyle = FG; g.lineWidth = 1;
    g.font = "9px Arial"; g.textAlign = "center"; g.textBaseline = "middle";
    // left: home + menu, right: calculator + find (printed silkscreen icons)
    [["⌂", 8], ["☰", 40]].forEach(([s, y]) => { g.strokeRect(3.5, y - 12.5, 18, 22); g.fillText(s, 12.5, y - 1.5); });
    [["±", 8], ["?", 40]].forEach(([s, y]) => { g.strokeRect(W - 21.5, y - 12.5, 18, 22); g.fillText(s, W - 12.5, y - 1.5); });
    g.strokeRect(26.5, 3.5, W - 53, H - 8);
    g.beginPath(); g.moveTo(26 + (W - 52) * 0.6, 4); g.lineTo(26 + (W - 52) * 0.6, H - 4); g.stroke();
    g.font = "7px Arial"; g.fillText("abc", 36, H - 9); g.fillText("123", W - 36, H - 9);
    if (stroke && phase !== "off") { g.lineWidth = 1.5; g.beginPath(); stroke.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); g.lineWidth = 1; }
    if (os.state.lastStroke && phase === "home") { g.fillText(os.state.lastStroke, 26 + (W - 52) * 0.8, 12); }
    g.textAlign = "left";
  },
  pointer(type, x, y, os) {
    if (os.phase !== "home") return;
    const W = os.LW;
    if (type === "down") {
      if (x < 24) { if (y < 26) { os.home(); tone(1500, 0.02, { vol: 0.02 }); } else os.open("help"); return; }
      if (x > W - 24) { if (y < 26) os.open("calc"); else os.open("help"); return; }
      stroke = [[x, y]];
    } else if (type === "move" && stroke) stroke.push([x, y]);
    else if (type === "up" && stroke) {
      const r = recognize(stroke);
      stroke = null;
      if (!r.ch || r.ch === ".") { os.state.lastStroke = r.ch ? "" : "?"; if (!r.ch) tone(200, 0.08, { vol: 0.03 }); return; }
      os.state.graffiti = (os.state.graffiti || 0) + 1;
      os.state.lastStroke = r.ch === " " ? "␣" : r.ch;
      const key = r.ch === "⌫" ? "Backspace" : r.ch;
      if (os.app?.key) os.app.key({ key }); else os.state.lastStroke = r.ch + " (önce bir uygulama aç)";
      tone(1700, 0.015, { vol: 0.02 });
    }
  },
};

export default handDevice({
  slab: {
    w: 8.1, h: 11.9, d: 1.8, color: 0x8b8f8c, rough: 0.6, metal: 0.1, back: 0x7d817e, sw: 5.6, sh: 7.7, sy: 7.3, r: 0.5, soc: "68328",
    camera: false, storageLabel: "ROM", glass: 0x5e625f, offColor: 0x8d977e, lean: 0.35,
    extra: (body) => {
      const btn = (x, act, n) => { const b = box(1.1, 0.9, 0.3, mat(0x5a5e5b, 0.5), x, 1.6, 0.95, 0.35); tag(b, { act }); body.add(b); const l = label(n, 1.6, 0.4, { fg: "#222" }); l.position.set(x, 0.75, 0.91); body.add(l); };
      btn(-2.8, "app:calendar", "Takvim"); btn(-1.4, "app:contacts", "Adres"); btn(1.4, "app:todo", "Yapılacak"); btn(2.8, "app:notes", "Not");
      const sc = box(1.0, 1.3, 0.3, mat(0x4a4e4b, 0.5), 0, 1.6, 0.95, 0.3); tag(sc, { act: "app:launcher" }); body.add(sc);
      // the HotSync cradle's button, on the stand in front of the device
      const hs = box(1.6, 0.5, 0.8, mat(0x2f6f9f, 0.4), 0, -0.6, 1.6, 0.2); tag(hs, { act: "hotsync" }); body.add(hs);
      const pen = box(0.35, 10, 0.35, mat(0x333333, 0.4, 0.5), 4.25, 6, -0.3, 0.15); tag(pen, { act: "pen" }); body.add(pen);
    },
  },
  screen: { lw: 160, lh: 222, scale: 3, size: [5.6, 7.7] },
  os: {
    mono: true, bg: BG, fg: FG, fs: 10, status: false, lock: null, cols: 4, iconSize: 26, keyboard: "hw",
    pad, font: "Arial, sans-serif", title: "Uygulamalar",
    apps: ["calendar", "contacts", "todo", "notes", "calc", "clock", "hotsync", "help", "settings", "snake"],
    names: { calendar: "Takvim", contacts: "Adresler", notes: "Not defteri", calc: "Hesap", clock: "Saat", hotsync: "HotSync", help: "Graffiti", settings: "Tercihler", todo: "Yapılacak", snake: "Yılan" },
    settingsInfo: ["Palm OS 1.0", "Bellek: 128 KB (Pilot 1000)", "Pil: 2 adet AAA, haftalarca"],
    walls: [BG],
    boot: (g, W, H, p) => { g.fillStyle = BG; g.fillRect(0, 0, W, H); g.fillStyle = FG; g.font = "bold 16px Arial"; g.textAlign = "center"; g.fillText("Pilot", W / 2, H / 2 - 6); g.font = "9px Arial"; g.fillText("müze kopyası", W / 2, H / 2 + 10); g.textAlign = "left"; },
    bootMs: 1200,
    onAction(a, os) {
      if (a.startsWith("app:")) { const n = a.slice(4); if (n === "launcher") os.home(); else os.open(n); }
      if (a === "hotsync") os.open("hotsync");
    },
    extraApps: ({ ctx, state, T, R, header, top, LW, LH, fs, FG, BG }) => ({
      todo: () => {
        const items = ctx.store.get("todo", [["Müzeyi gez", false], ["Graffiti öğren", false], ["HotSync yap", false]]);
        return {
          draw() {
            const h = header("Yapılacaklar");
            items.forEach(([n, d], i) => {
              const y = top + h + 8 + i * fs * 2;
              g().strokeStyle = FG; g().strokeRect(6.5, y + 0.5, fs, fs);
              if (d) T("✓", 7, y + fs / 2 + 1, { b: true });
              T(n, 12 + fs, y + fs / 2 + 1);
            });
          },
          tap(x, y) { const i = Math.floor((y - top - fs * 2.2 - 8) / (fs * 2)); if (items[i]) { items[i][1] = !items[i][1]; ctx.store.set("todo", items); state.todoDone = items.some((q) => q[1]); } },
        };
        function g() { return ctx.g; }
      },
      hotsync: () => {
        const t0 = performance.now();
        return {
          draw() {
            const h = header("HotSync");
            const p = Math.min(1, (performance.now() - t0) / 3500);
            const cx = LW / 2, cy = top + h + 46;
            const a = performance.now() / 300;
            ctx.g.strokeStyle = FG; ctx.g.lineWidth = 2;
            ctx.g.beginPath(); ctx.g.arc(cx, cy, 22, a, a + 2.4); ctx.g.stroke();
            ctx.g.beginPath(); ctx.g.arc(cx, cy, 22, a + Math.PI, a + Math.PI + 2.4); ctx.g.stroke(); ctx.g.lineWidth = 1;
            T(p < 1 ? "Masaüstü ile eşitleniyor..." : "Eşitleme tamam", cx, cy + 38, { a: "center", b: true });
            T(p < 0.4 ? "Adresler" : p < 0.7 ? "Takvim" : p < 1 ? "Notlar" : "3 not, 4 kişi, 2 randevu", cx, cy + 52, { a: "center", size: fs * 0.9 });
            R(20, cy + 64, LW - 40, 8, BG); ctx.g.strokeRect(20.5, cy + 64.5, LW - 41, 7); R(21, cy + 65, (LW - 42) * p, 6, FG);
            if (p >= 1 && !state.synced) { state.synced = true; tone(1046, 0.08, { vol: 0.04 }); setTimeout(() => tone(1318, 0.1, { vol: 0.04 }), 90); }
          },
        };
      },
      help: () => ({
        draw() {
          const h = header("Graffiti");
          STROKE_HELP.forEach(([c, d], i) => T(`${c}: ${d}`, 6, top + h + 6 + i * fs * 1.12, { size: fs * 0.85 }));
        },
      }),
    }),
  },
  swaps: {
    "ram": [
      {
        "id": "128",
        "name": "128 KB (Pilot 1000)",
        "t": "İlk modelin belleği: birkaç yüz adres ve not."
      },
      {
        "id": "512",
        "name": "512 KB (Pilot 5000)",
        "t": "Aynı yıl çıkan büyük model: dört kat bellek, aynı kasa.",
        "info": [
          "Bellek: 128 KB (Pilot 1000)",
          "Bellek: 512 KB (Pilot 5000)"
        ]
      }
    ]
  },
  tour: {
    soc: { name: "Motorola 68328 DragonBall, 16 MHz", t: "Az enerji yakan, ekran ve seri port denetimi içinde olan bir yonga. 2 AAA pille haftalarca çalışırdı.", like: "Az yiyen, çok çalışan beyin." },
    ram: { name: "Bellek: 128 KB", t: "Pilot 1000'de 128 KB, Pilot 5000'de 512 KB. Veriler bu bellekte durur: piller tamamen bitip uzun süre takılmazsa veri silinebilirdi.", like: "Küçük ama yeten masa." },
    storage: { name: "ROM: Palm OS", t: "İşletim sistemi ve uygulamalar salt okunur bellekte.", like: "Basılı kitap." },
    battery: { name: "2 × AAA pil", t: "Şarj yok, market pili. Ekran yansıtmalı olduğu için arka ışık gerekmezdi.", like: "Kalem pil." },
    radio: { name: "Seri port (HotSync)", t: "Kablosuz yoktu: yuvaya oturtup düğmeye basınca bilgisayarla eşitlenirdi.", like: "Kablolu köprü." },
  },
  tourOrder: ["soc", "ram", "storage", "battery", "radio"],
  views: { genel: { pos: [10, 13, 19], target: [0, 5.5, 0] }, ekran: { pos: [0, 8.5, 11], target: [0, 6, 1] } },
  minDistance: 6,
  spotBase: [12, 3],
  homeHint: "Silkscreen alanındaki <b>⌂</b> simgesine dokun ya da alt sıradaki ortadaki düğmeye bas.",
  powerHint: "Güç düğmesi yanda. Ona ya da <b>Aç</b>'a bas.",
  bootHint: "Açılış çok hızlıdır: Palm aslında hiç tam kapanmaz, sadece uyur.",
  special: [["⌂", "Home"], ["⌫", "Backspace"], ["↵", "Enter"]],
  lessons: [
    { title: "Graffiti ile yazmak", steps: [
      { t: "Alttaki tuşlardan <b>Not</b>'a bas (ya da Not defteri simgesine dokun).", check: (S) => S.opened.includes("notes"), doIt: (os) => os.open("notes") },
      { t: "Ekranın altındaki <b>Graffiti kutusuna</b> fareyle tek hamlede çiz: düz aşağı = <b>i</b>, aşağı sonra sağa = <b>l</b>, yukarı sonra aşağı (Λ) = <b>a</b>. Üç harf yaz.", check: (S) => (S.graffiti || 0) >= 3, doIt: (os) => { os.typeText("ali"); os.state.graffiti = 3; }, why: "Palm, el yazısını tanımaya çalışmak yerine insana özel, tek çizgilik bir alfabe öğretti. Makine için kolay, insan için 20 dakikada öğrenilir: bu takas Palm'ı başarılı yaptı." },
      { t: "Kısa bir <b>sola</b> çizgi son harfi siler, kısa bir <b>sağa</b> çizgi boşluk koyar. Bir harfi sil.", check: (S) => (S.graffiti || 0) >= 4, doIt: (os) => { os.app?.key?.({ key: "Backspace" }); os.state.graffiti = 4; } },
    ] },
    { title: "HotSync", steps: [
      { t: "Cihazı bilgisayarla eşitle: <b>HotSync</b> simgesine dokun.", check: (S) => S.synced, doIt: (os) => os.open("hotsync"), why: "Palm'ın fikri: cep cihazı küçük ve sade kalsın, asıl iş bilgisayarda yapılsın. Tek düğmeyle iki taraf eşitlenir. Bugünkü bulut eşitlemenin atası." },
    ] },
    { title: "Yapılacaklar listesi", steps: [
      { t: "Alttaki <b>Yapılacak</b> tuşuna bas ve bir maddeyi işaretle.", check: (S) => S.todoDone, doIt: (os) => { os.open("todo"); os.app.tap(10, 40); } },
    ] },
  ],
  simNote: "Görsel simülasyon: Palm OS'un uygulama ekranı, Graffiti alanı, HotSync ve uygulama tuşları yeniden çizildi. Graffiti burada basitleştirilmiş bir tanıyıcıdır (yaklaşık 20 şekil); Palm logosu ve özgün simgeler kullanılmadı.",
});
