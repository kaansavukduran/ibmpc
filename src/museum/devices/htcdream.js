// 2008: HTC Dream (T-Mobile G1), the first Android phone: slide-out keyboard, trackball, notification bar, Market.
import { handDevice, keyRows, box, mat, tag, cyl } from "../kits/handdevice.js";

export default handDevice({
  slab: {
    w: 5.5, h: 11.7, d: 1.7, color: 0x2a2a2a, rough: 0.5, sw: 4.4, sh: 6.6, sy: 7.2, soc: "MSM7201A", camera: true,
    extra: (body) => {
      // the "chin" with buttons and trackball
      const btns = [["Ara", 0x2a7a2a, "call"], ["Ana", 0x555555, "home"], ["◉", 0x888888, "ball"], ["Geri", 0x555555, "back"], ["Bitir", 0x9a2a2a, "end"]];
      btns.forEach(([n, c, a], i) => {
        const b = i === 2 ? cyl(0.35, 0.3, mat(0xdddddd, 0.2), 16, 0, 2.6, 0.98) : box(0.8, 0.5, 0.15, mat(c, 0.5), -2 + i * 1, 2.6, 0.95, 0.1);
        if (i === 2) b.rotation.x = Math.PI / 2;
        tag(b, { act: a === "back" || a === "home" ? "home" : a });
        body.add(b);
      });
      // slide-out keyboard under the phone
      const rows = [["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"], ["A", "S", "D", "F", "G", "H", "J", "K", "L", "⌫"], ["Z", "X", "C", "V", "B", "N", "M", ",", ".", "↵"], ["Space"]].map((r) => r.map((k) => [k, k === "Space" ? 6 : 1]));
      const kb = keyRows(rows, { unit: 0.95, gap: 0.12, h: 0.2, m: mat(0x333333, 0.6), bg: "#333", fg: "#eee", font: 20 });
      kb.traverse((o) => { const k = o.userData.key; if (k == null) return; o.userData.key = { "⌫": "Backspace", "↵": "Enter", Space: " " }[k] ?? k.toLowerCase(); });
      const deck = box(10.5, 0.8, 5.4, mat(0x2b2b2b, 0.5), 0, 0, 0, 0.3);
      kb.position.set(0, 0.45, -1.6);
      deck.add(kb);
      deck.rotation.x = Math.PI / 2; deck.position.set(0, 1.4, -0.4);
      deck.rotation.x = Math.PI / 2 + 0.0;
      body.add(deck);
      deck.rotation.set(Math.PI / 2, 0, 0); deck.position.set(0, -2.7, 0.2); // its top meets the body's bottom edge
    },
  },
  screen: { lw: 320, lh: 480, scale: 2, size: [4.4, 6.6] },
  os: {
    lock: "button", lockHint: "Kilidi açmak için Menü'ye bas (ya da dokun)", keyboard: "hw", carrier: "T-Mobil",
    statusBg: "#1a1a1a", walls: [["#1a2a10", "#7aa83a"], ["#101a2a", "#3a6aa8"], "#202020"],
    apps: ["browser", "contacts", "phone", "messages", "market", "camera", "calendar", "music", "settings", "calc", "notes", "snake"],
    dock: [], cols: 4,
    names: { market: "Market", browser: "Tarayıcı", notes: "Not defteri" },
    marketItems: ["Fener", "Barkod okuyucu", "Hava durumu", "Müze rehberi"],
    boot: (g, W, H, p) => { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.fillStyle = "#a4c639"; g.font = "bold 30px Arial"; g.textAlign = "center"; g.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(p * 6)); g.fillText("android", W / 2, H / 2); g.globalAlpha = 1; g.textAlign = "left"; },
    bootMs: 3000,
    settingsInfo: ["Android 1.0", "Açık kaynak, Linux çekirdekli", "Uygulama: Android Market (bugünkü Google Play)", "Hafıza kartı: 1 GB microSD"],
    webText: "Android, Google'ın açık kaynak işletim sistemiydi: her üretici kendi telefonuna koyabiliyordu. Bugün dünyadaki telefonların çoğu Android kullanır.",
  },
  swaps: {
    "card": [
      {
        "id": "1g",
        "name": "1 GB microSD (kutudan çıkan)",
        "t": "Telefonla birlikte gelen kart: müzik ve fotoğraflar burada."
      },
      {
        "id": "8g",
        "name": "8 GB microSD",
        "t": "Kart yuvası sayesinde depolama kullanıcı tarafından büyütülebiliyordu.",
        "info": [
          "Hafıza kartı: 1 GB microSD",
          "Hafıza kartı: 8 GB microSD"
        ]
      }
    ]
  },
  tour: {
    card: {"name": "microSD kart yuvası", "t": "Telefonun depolamasını değiştirilebilir kart sağlıyordu.", "like": "Çıkarılabilir çekmece."},
    soc: { name: "Qualcomm MSM7201A", t: "528 MHz ARM işlemci ve 3G modem aynı yongada.", like: "Beyin." },
    ram: { name: "Bellek: 192 MB", t: "Android arka planda birden fazla uygulama çalıştırabiliyordu.", like: "Masa." },
    storage: { name: "Flash: 256 MB + microSD", t: "Hafıza kartı yuvası vardı: müzik ve fotoğraflar karta giderdi.", like: "Çekmece." },
    battery: { name: "Değiştirilebilir pil", t: "Arka kapak açılıp pil değiştirilebilirdi.", like: "Yedek bidonlu yakıt deposu." },
    camera: { name: "3,2 MP kamera", t: "Otomatik odaklı.", like: "Göz." },
    radio: { name: "3G radyo, Wi-Fi, GPS", t: "Haritalar ve konum ilk kez cepteydi.", like: "Kulak ve pusula." },
  },
  views: { genel: { pos: [14, 18, 26], target: [0, 6, 0] }, ekran: { pos: [0, 10, 15], target: [0, 7, 1] } },
  homeHint: "Ekranın altındaki <b>Ana</b> tuşuna bas (ya da alttaki Ana ekran düğmesi).",
  lessons: [
    { title: "Uygulama mağazası", steps: [
      { t: "<b>Market</b>'i aç ve bir uygulamaya dokunarak yükle.", check: (S) => (S.installed || []).length > 0, doIt: (os) => { os.open("market"); for (let y = 30; y < 320 && !(os.state.installed || []).length; y += 6) os.app?.tap(40, y); }, why: "Android Market Ekim 2008'de açıldı. Uygulama mağazaları, telefonu herkesin yazılım yazabildiği bir platforma çevirdi." },
    ] },
  ],
  simNote: "Görsel simülasyon: Android 1.0'ın kilit, ana ekran, bildirim çubuğu ve Market'i yeniden çizildi; Android robot logosu ve özgün simgeler kullanılmadı. Kayar klavyenin tuşları çalışır.",
});
