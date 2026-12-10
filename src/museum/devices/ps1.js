// 1994: PlayStation. CD-ROM games, 3D polygons, a memory card for saves and the loading screens that came with discs.
import { consoleDevice, cyl, mat, tag, box } from "../kits/console.js";

export default consoleDevice({
  screen: { lw: 320, lh: 240, scale: 2.5, size: [28, 21] },
  tv: "crt", tvColor: 0x2a2a2a,
  pad: "modern", padColor: 0xb9b9b6,
  os: {
    fs: 11, media: "disc", noMediaText: "Disk takılı değil: oyunu başlatmak için bir CD koy.", loadMs: 3500, save: "memcard",
    loadText: "CD okunuyor...",
    games: ["yaris", "yildiz", "kosucu"],
    look: { bg: "#101018", fg: "#e0e0e0", a: "#ffd54f", b: "#3d5afe", c: "#ff5252", sky: "#5c7cbf", ground: "#2e5a2e", road: "#555", hd: false },
    dash: { bg: ["#0a0a1a", "#2a2a5a"], accent: "#fff", tile: 0.17, font: "Arial", hue: 220,
      apps: [{ id: "saves", name: "Hafıza kartı", icon: "▤", desc: "Kayıtları gör" }, { id: "cd", name: "CD oynatıcı", icon: "◎", desc: "Müzik CD'si de çalabilirdi", lines: ["Konsol, müzik CD'lerini de çalabiliyordu.", "Bu simülasyonda müzik yok."] }] },
    boot: (g, W, H, p) => { g.fillStyle = p < 0.5 ? "#fff" : "#000"; g.fillRect(0, 0, W, H); const a = Math.min(1, p * 2); g.globalAlpha = a; g.fillStyle = "#e33"; g.beginPath(); g.moveTo(W / 2, H * 0.3); g.lineTo(W * 0.42, H * 0.5); g.lineTo(W / 2, H * 0.62); g.fill(); g.fillStyle = "#fc3"; g.beginPath(); g.moveTo(W / 2, H * 0.3); g.lineTo(W * 0.58, H * 0.5); g.lineTo(W / 2, H * 0.62); g.fill(); g.globalAlpha = 1; g.fillStyle = p < 0.5 ? "#333" : "#ccc"; g.font = "bold 14px Arial"; g.textAlign = "center"; g.fillText("müze konsolu", W / 2, H * 0.78); g.textAlign = "left"; },
    bootMs: 3000,
  },
  body: {
    w: 27, h: 6, d: 19, color: 0xbdbcb8, top: 0xc6c5c1, r: 1, reset: true, pwColor: 0x777777,
    parts: [
      { id: "cpu", label: "R3000A", x: -5, z: 3, s: 2.8 },
      { id: "gpu", label: "GPU", x: 1, z: 3, s: 2.6 },
      { id: "ram", label: "2 MB", x: 6.5, z: 3, s: 1.8 },
      { id: "disc", kind: "disc", x: 0, z: -3, s: 5.5 },
      { id: "memcard", kind: "box", x: 11, z: 6.5, s: 2.2, h: 0.6, d: 2.8, color: 0x333333 },
    ],
  },
  swaps: {
    "tv": [
      {
        "id": "color",
        "name": "Renkli TV",
        "t": "Fabrika durumu: AV kablosuyla renkli televizyon."
      },
      {
        "id": "bw",
        "name": "Siyah-beyaz TV",
        "t": "Siyah-beyaz bir televizyona bağlanınca oyun gri tonlarda görünür; konsol fark etmez, renk bilgisini TV atar.",
        "gray": true
      }
    ]
  },
  tour: {
    tv: {"name": "Televizyon", "t": "PS1 görüntüyü AV kablosuyla (ya da RF modülatörüyle) televizyona verir.", "like": "Konsolun penceresi."},
    cpu: { name: "MIPS R3000A, 33,8 MHz", t: "32 bit işlemci ve yanında 3D matematiği hızlandıran bir yardımcı (GTE).", like: "3D'ye alışık beyin." },
    gpu: { name: "Grafik işlemcisi", t: "Saniyede yüz binlerce üçgen (poligon) çizebiliyordu. Dokular titrek görünürdü: hassas olmayan hesaplar yüzünden.", like: "Üçgenlerle resim yapan ressam." },
    ram: { name: "2 MB ana bellek + 1 MB görüntü belleği", t: "Oyunun bölümü buraya yüklenir: diskten okumak yavaş olduğu için yükleme ekranları vardı.", like: "Masa." },
    disc: { name: "CD-ROM (2x hız)", t: "Kartuşa göre çok daha büyük (yaklaşık 650 MB) ve ucuzdu, ama okuması yavaştı: yükleme ekranları bu yüzden doğdu.", like: "Plak gibi okunan kitap." },
    memcard: { name: "Hafıza kartı (128 KB)", t: "Oyun kayıtları konsolda değil, bu kartta tutulurdu: kartı arkadaşına götürüp kaydını orada oynayabilirdin.", like: "Cep defteri." },
  },
  tourOrder: ["disc", "cpu", "gpu", "ram", "memcard"],
  bootHint: "Beyaz açılış ekranı, sonra renkli logo ve müzik: o dönemin sinematik açılışı.",
  lessons: [
    { title: "Yükleme ekranı", steps: [
      { t: "Bir oyun başlat ve yükleme ekranını izle: CD okunuyor.", check: (S) => S.lastLoad >= 3000, doIt: (os) => os.start("yaris"), why: "CD saniyede yaklaşık 300 KB okuyordu. Bir bölüm birkaç MB ise saniyeler sürer. Bugünkü SSD'ler bunun binlerce katı hızlı." },
    ] },
    { title: "Hafıza kartına kaydet", steps: [
      { t: "Bir oyunda rekor yap (oyun bitince rekor hafıza kartına yazılır).", check: (S) => S.saved, doIt: (os) => { os.play("yildiz"); os.cheat(5); os.end(); } },
      { t: "Menüye dön ve <b>Hafıza kartı</b>'nı aç: kaydın orada.", check: (S) => S.dashOpened.includes("saves"), doIt: (os) => { os.toMenu(); os.state.dashOpened.push("saves"); } },
    ] },
  ],
  simNote: "Görsel simülasyon: açılış, menü, CD yükleme ve hafıza kartı canlandırıldı; oyunlar özgün mini oyunlardır. Sony/PlayStation logoları ve gerçek oyunlar kullanılmadı.",
});
