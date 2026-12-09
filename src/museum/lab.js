// Workshop (sandbox): build a PC for an era with real compatibility rules, tinker with a BIOS, and compare one task across eras.
import "./museum.css";
import { deviceUrl, DEVICES } from "./catalog.js";
import { lang, applyStatic, langButton } from "./i18n.js";

applyStatic();
document.querySelector("#lang")?.append(langButton());
if (lang === "en") document.querySelector(".dilnot").hidden = false;

const $ = (s) => document.querySelector(s);
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem("atolye-" + k)) ?? d; } catch { return d; } }, set: (k, v) => localStorage.setItem("atolye-" + k, JSON.stringify(v)) };
const url = (id) => { const d = DEVICES.find((x) => x.id === id); return d ? deviceUrl(d) : "#"; };

// ---------------- S2 · PC builder ----------------
// Each part has the facts the rules need: socket, memory type, slot, connector, watts. Values are typical for the era.
const ERAS = {
  1981: {
    name: "1981 · IBM PC sınıfı", device: "ibmpc", form: "IBM",
    board: { name: "IBM 5150 anakartı", socket: "8088", ram: "DIP", slots: ["ISA8"], storage: ["fdc"], form: "IBM" },
    cpu: [{ n: "Intel 8088, 4,77 MHz", socket: "8088", w: 2 }, { n: "Intel 8086, 8 MHz", socket: "8086", w: 2, why: "8086'nın 16 bitlik dış veri yolu var; 5150 anakartı 8 bitlik 8088 için tasarlandı." }, { n: "Zilog Z80", socket: "Z80", w: 1, why: "Z80 başka bir komut kümesi kullanır: IBM PC yazılımı çalışmaz ve bacak dizilimi farklı." }],
    ram: [{ n: "64 KB (DIP yongalar)", type: "DIP", kb: 64, w: 2 }, { n: "256 KB (DIP yongalar + genişleme kartı)", type: "DIP", kb: 256, w: 4 }, { n: "1 MB SIMM modülü", type: "SIMM", kb: 1024, w: 3, why: "SIMM modülleri 1980'lerin sonunda yaygınlaştı; 5150'de SIMM yuvası yok." }],
    gpu: [{ n: "MDA (tek renk metin)", slot: "ISA8", w: 6 }, { n: "CGA (4 renk grafik)", slot: "ISA8", w: 6 }, { n: "VGA kartı (1987)", slot: "ISA16", w: 8, why: "VGA 16 bitlik ISA yuvası ister ve 1987'de çıktı; 5150'de sadece 8 bitlik yuvalar var." }],
    disk: [{ n: "5,25 inç disket sürücüsü (360 KB)", bus: "fdc", w: 12 }, { n: "10 MB sabit disk (MFM)", bus: "mfm", w: 25, why: "5150'nin BIOS'u ve 63,5 W güç kaynağı sabit diski desteklemiyordu; sabit disk 1983'te XT ile geldi." }],
    psu: [{ n: "63,5 W (dahili)", w: 63.5, form: "IBM" }, { n: "130 W (XT tipi)", w: 130, form: "IBM" }],
  },
  1993: {
    name: "1993 · İlk Pentium", device: "pentium", form: "AT",
    board: { name: "Socket 4 anakart (PCI + ISA)", socket: "Socket 4", ram: "SIMM72", slots: ["ISA16", "PCI"], storage: ["fdc", "ide"], form: "AT" },
    cpu: [{ n: "Pentium 60 MHz", socket: "Socket 4", w: 15 }, { n: "Pentium 100 MHz (1994)", socket: "Socket 5", w: 10, why: "Pentium 75 ve üstü 3,3 V ile çalışan Socket 5'e geçti; Socket 4 5 V verir." }, { n: "486DX2-66", socket: "Socket 3", w: 5, why: "486 başka bir sokete (Socket 3) oturur." }],
    ram: [{ n: "8 MB 72 pin SIMM (çift)", type: "SIMM72", kb: 8192, w: 4 }, { n: "4 MB 30 pin SIMM", type: "SIMM30", kb: 4096, w: 3, why: "Bu anakart 72 pinli SIMM yuvaları taşıyor." }, { n: "32 MB SDRAM DIMM (1997)", type: "DIMM", kb: 32768, w: 4, why: "DIMM yuvaları 1990'ların ortasından sonra geldi." }],
    gpu: [{ n: "S3 PCI grafik kartı", slot: "PCI", w: 8 }, { n: "ISA VGA kartı", slot: "ISA16", w: 6 }, { n: "AGP 3D kart (1997)", slot: "AGP", w: 15, why: "AGP yuvası 1997'de çıktı." }],
    disk: [{ n: "540 MB IDE sabit disk", bus: "ide", w: 12 }, { n: "3,5 inç disket (1,44 MB)", bus: "fdc", w: 5 }, { n: "SATA SSD", bus: "sata", w: 3, why: "SATA 2003'te geldi; bu anakartta sadece IDE (paralel) var." }],
    psu: [{ n: "200 W AT güç kaynağı", w: 200, form: "AT" }, { n: "300 W ATX güç kaynağı (1995+)", w: 300, form: "ATX", why: "ATX fişi ve kasası 1995'te çıktı; AT anakarta takılmaz." }],
  },
  2006: {
    name: "2006 · Core 2 Duo", device: "core", form: "ATX",
    board: { name: "LGA 775 anakart (DDR2, PCIe x16, SATA)", socket: "LGA775", ram: "DDR2", slots: ["PCIe", "PCI"], storage: ["sata", "ide"], form: "ATX" },
    cpu: [{ n: "Core 2 Duo E6600", socket: "LGA775", w: 65 }, { n: "Athlon 64 X2 (AM2)", socket: "AM2", w: 89, why: "AMD işlemci AM2 soketi ister." }, { n: "Pentium 4 (LGA 775)", socket: "LGA775", w: 95, warn: "Soket uyar ama çok ısınır; Core 2 daha hızlı ve serin." }],
    ram: [{ n: "2 GB DDR2-800 (çift kanal)", type: "DDR2", kb: 2097152, w: 6 }, { n: "1 GB DDR (184 pin)", type: "DDR", kb: 1048576, w: 5, why: "DDR ile DDR2'nin çentiği farklı yerde: yuvaya girmez." }, { n: "4 GB DDR3 (2007+)", type: "DDR3", kb: 4194304, w: 5, why: "DDR3 bu anakartta desteklenmiyor ve çentiği farklı." }],
    gpu: [{ n: "PCIe GeForce 7900", slot: "PCIe", w: 85 }, { n: "AGP Radeon 9800", slot: "AGP", w: 60, why: "Bu anakartta AGP yok: PCI Express AGP'nin yerini aldı." }],
    disk: [{ n: "250 GB SATA sabit disk", bus: "sata", w: 10 }, { n: "M.2 NVMe SSD", bus: "nvme", w: 6, why: "M.2/NVMe 2010'ların ortasında geldi." }],
    psu: [{ n: "450 W ATX", w: 450, form: "ATX" }, { n: "200 W ATX", w: 200, form: "ATX" }],
  },
  2026: {
    name: "2026 · Güncel masaüstü", device: "win11", form: "ATX",
    board: { name: "AM5 anakart (DDR5, PCIe 5.0, M.2)", socket: "AM5", ram: "DDR5", slots: ["PCIe"], storage: ["nvme", "sata"], form: "ATX" },
    cpu: [{ n: "Ryzen 7 (AM5)", socket: "AM5", w: 120 }, { n: "Core Ultra (LGA 1851)", socket: "LGA1851", w: 125, why: "Intel masaüstü işlemcisi LGA 1851 soketi ister." }, { n: "Ryzen 5 5600X (AM4)", socket: "AM4", w: 65, why: "AM4 işlemci AM5 sokete oturmaz (bacak yerine yuvada pin: LGA)." }],
    ram: [{ n: "32 GB DDR5-6000", type: "DDR5", kb: 33554432, w: 10 }, { n: "32 GB DDR4-3200", type: "DDR4", kb: 33554432, w: 8, why: "AM5 sadece DDR5 destekler; çentik de farklı." }],
    gpu: [{ n: "PCIe ekran kartı (orta-üst sınıf)", slot: "PCIe", w: 300 }, { n: "İşlemcinin kendi grafiği (kart yok)", slot: "none", w: 0 }],
    disk: [{ n: "2 TB M.2 NVMe SSD", bus: "nvme", w: 8 }, { n: "1 TB SATA SSD", bus: "sata", w: 4 }, { n: "IDE sabit disk", bus: "ide", w: 10, why: "IDE (paralel ATA) yuvası artık anakartlarda yok." }],
    psu: [{ n: "850 W ATX 3.1", w: 850, form: "ATX" }, { n: "450 W ATX", w: 450, form: "ATX" }],
  },
};
const SLOTS = [["cpu", "İşlemci"], ["ram", "Bellek"], ["gpu", "Ekran kartı"], ["disk", "Depolama"], ["psu", "Güç kaynağı"]];

function check(era, pick) {
  const E = ERAS[era], B = E.board, err = [], warn = [];
  for (const [k, n] of SLOTS) if (pick[k] == null) err.push(`${n} seçilmedi.`);
  const P = Object.fromEntries(SLOTS.map(([k]) => [k, E[k][pick[k]]]));
  if (P.cpu && P.cpu.socket !== B.socket) err.push(`İşlemci soketi uymuyor: anakart ${B.socket}, işlemci ${P.cpu.socket}. ${P.cpu.why || ""}`);
  if (P.ram && P.ram.type !== B.ram) err.push(`Bellek türü uymuyor: anakart ${B.ram}, modül ${P.ram.type}. ${P.ram.why || ""}`);
  if (P.gpu && P.gpu.slot !== "none" && !B.slots.includes(P.gpu.slot)) err.push(`Ekran kartı yuvası yok: kart ${P.gpu.slot} ister. ${P.gpu.why || ""}`);
  if (P.disk && !B.storage.includes(P.disk.bus)) err.push(`Depolama bağlanamıyor (${P.disk.bus.toUpperCase()}). ${P.disk.why || ""}`);
  else if (P.disk?.why) warn.push(P.disk.why);
  if (P.psu && P.psu.form !== B.form) err.push(`Güç kaynağı fişi/kasa tipi uymuyor. ${P.psu.why || ""}`);
  if (P.cpu?.warn) warn.push(P.cpu.warn);
  const load = ["cpu", "ram", "gpu", "disk"].reduce((a, k) => a + (P[k]?.w || 0), 0) + 20;
  if (P.psu && P.psu.w < load * 1.25) err.push(`Güç yetmiyor: parçalar yaklaşık ${Math.round(load)} W çekiyor, %25 pay ile en az ${Math.round(load * 1.25)} W gerekir; seçilen ${P.psu.w} W.`);
  return { err, warn, load, P };
}

function renderBuilder() {
  const era = store.get("era", "1993");
  const pick = store.get("pick-" + era, {});
  const E = ERAS[era];
  const r = check(era, pick);
  $("#builder").innerHTML = `
    <div class="l-row">${Object.keys(ERAS).map((y) => `<button class="l-chip" data-era="${y}" aria-pressed="${y === era}">${ERAS[y].name}</button>`).join("")}</div>
    <p class="l-dim">Anakart: <b>${E.board.name}</b> · soket ${E.board.socket} · bellek ${E.board.ram} · yuvalar ${E.board.slots.join(", ")} · depolama ${E.board.storage.join(", ").toUpperCase()}</p>
    ${SLOTS.map(([k, n]) => `<fieldset class="l-set"><legend>${n}</legend>${E[k].map((p, i) => `<label class="l-opt"><input type="radio" name="${k}" value="${i}" ${pick[k] === i ? "checked" : ""}/> ${p.n}${p.w ? ` <span class="l-dim">· ${p.w} W</span>` : ""}</label>`).join("")}</fieldset>`).join("")}
    <div class="l-result ${r.err.length ? "bad" : "ok"}">
      ${r.err.length ? `<b>Bu makine açılmaz:</b><ul>${r.err.map((e) => `<li>${e}</li>`).join("")}</ul>` : `<b>Uyumlu ✓</b> Tahmini çekiş ${Math.round(r.load)} W.${r.warn.length ? `<ul>${r.warn.map((e) => `<li>⚠ ${e}</li>`).join("")}</ul>` : ""}
        <pre class="l-post">${postText(era, r.P)}</pre>
        <a class="m-go" href="${url(E.device)}">Bu dönemin bilgisayarını aç →</a>`}
    </div>`;
  if (!r.err.length) { const done = store.get("built", {}); done[era] = true; store.set("built", done); }
}
function postText(era, P) {
  const kb = P.ram.kb;
  if (era === "1981") return `IBM Personal Computer BIOS (müze kopyası)\n${kb} KB OK\n\nDisket okunuyor...`;
  if (era === "1993") return `Award BIOS benzeri POST (müze)\n${P.cpu.n} işlemci\nBellek testi: ${kb} KB OK\nIDE birincil ana: ${P.disk.n}\nİşletim sistemi yükleniyor...`;
  if (era === "2006") return `POST: ${P.cpu.n}\nBellek: ${kb / 1048576} GB ${P.ram.type}\nSATA bağlantı noktası 0: ${P.disk.n}\nPCIe grafik: ${P.gpu.n}\nÖnyükleme...`;
  return `UEFI: ${P.cpu.n}\nBellek: ${kb / 1048576} GB DDR5 (ilk açılışta eğitim: birkaç saniye siyah ekran normal)\nNVMe: ${P.disk.n}\nGüvenli Önyükleme: Açık\nWindows Boot Manager...`;
}
$("#builder").addEventListener("click", (e) => { const b = e.target.closest("[data-era]"); if (b) { store.set("era", b.dataset.era); renderBuilder(); } });
$("#builder").addEventListener("change", (e) => { const era = store.get("era", "1993"); const p = store.get("pick-" + era, {}); p[e.target.name] = +e.target.value; store.set("pick-" + era, p); renderBuilder(); });

// ---------------- S3 · BIOS lab ----------------
const DEF = { order: ["usb", "ssd", "net"], ssd: true, usb: false, secure: true, signed: true, cmos: true, clock: true, xmp: false, ramOk: true };
const DEV = { usb: "USB bellek", ssd: "NVMe SSD (Windows)", net: "Ağdan önyükleme (PXE)" };
function biosResult(s) {
  const out = [];
  if (!s.cmos) out.push(["⚠", "CMOS pili bitik: saat 2000 yılına döndü, ayarlar her kapanışta varsayılana döner. Tarayıcılar 'sertifika geçersiz' uyarısı verir."]);
  if (s.xmp && !s.ramOk) return [...out, ["✗", "XMP/EXPO profili bu bellekle kararsız: açılışta bellek eğitimi başarısız, anakart 3 kez deneyip varsayılan hıza döner."]];
  for (const d of s.order) {
    if (d === "usb") { if (!s.usb) { out.push(["·", "USB bellek takılı değil, sıradakine geçiliyor."]); continue; } out.push(["✓", "USB bellekten açıldı (kurulum ya da kurtarma ortamı)."]); return out; }
    if (d === "net") { out.push(["·", "PXE: ağda önyükleme sunucusu yok, zaman aşımı."]); continue; }
    if (d === "ssd") {
      if (!s.ssd) { out.push(["·", "SSD bulunamadı."]); continue; }
      if (s.secure && !s.signed) { out.push(["✗", "Güvenli Önyükleme: imzasız önyükleyici engellendi. 'Secure Boot Violation' ekranı."]); return out; }
      out.push(["✓", `SSD'den Windows açıldı${s.secure ? " (Güvenli Önyükleme açık)" : " (Güvenli Önyükleme kapalı: imzasız yazılım da açılabilir)"}.`]); return out;
    }
  }
  out.push(["✗", "No bootable device: önyüklenebilir aygıt bulunamadı. Açılış sırasını ya da diskleri kontrol et."]);
  return out;
}
function renderBios() {
  const s = store.get("bios", structuredClone(DEF));
  const t = (k, n, d) => `<label class="l-opt"><input type="checkbox" data-b="${k}" ${s[k] ? "checked" : ""}/> ${n} <span class="l-dim">${d}</span></label>`;
  $("#bios").innerHTML = `
    <div class="l-bios">
      <div><b>Açılış sırası</b> (okla taşı)<ol>${s.order.map((d, i) => `<li>${DEV[d]} <button class="l-mini" data-up="${i}" ${i ? "" : "disabled"}>▲</button><button class="l-mini" data-dn="${i}" ${i < s.order.length - 1 ? "" : "disabled"}>▼</button></li>`).join("")}</ol></div>
      <div><b>Donanım ve ayarlar</b>
        ${t("ssd", "SSD takılı", "")}${t("usb", "USB bellek takılı", "")}${t("secure", "Güvenli Önyükleme", "(Secure Boot)")}${t("signed", "Önyükleyici imzalı", "(Windows, çoğu Linux)")}${t("cmos", "CMOS pili sağlam", "")}${t("xmp", "XMP/EXPO bellek profili", "")}${t("ramOk", "Bellek profili kaldırabiliyor", "")}
      </div>
    </div>
    <div class="l-row"><button class="m-go" id="bios-go">Kaydet ve yeniden başlat</button> <button class="l-chip" id="bios-def">Varsayılana dön</button></div>
    <div id="bios-out" class="l-result"></div>`;
}
$("#bios").addEventListener("click", (e) => {
  const s = store.get("bios", structuredClone(DEF));
  const up = e.target.dataset.up, dn = e.target.dataset.dn;
  if (up != null || dn != null) { const i = +(up ?? dn), j = up != null ? i - 1 : i + 1; [s.order[i], s.order[j]] = [s.order[j], s.order[i]]; store.set("bios", s); renderBios(); return; }
  if (e.target.id === "bios-def") { store.set("bios", structuredClone(DEF)); renderBios(); $("#bios-out").innerHTML = "Varsayılan ayarlar yüklendi (F9 / Load Optimized Defaults)."; return; }
  if (e.target.id === "bios-go") {
    const res = biosResult(s);
    $("#bios-out").className = "l-result " + (res.some((r) => r[0] === "✓") ? "ok" : "bad");
    $("#bios-out").innerHTML = `<pre class="l-post">${res.map(([m, x]) => `${m} ${x}`).join("\n")}</pre>`;
    const seen = store.get("bios-seen", {}); res.forEach(([m, x]) => (seen[x.slice(0, 20)] = 1)); store.set("bios-seen", seen);
    if (!s.cmos) store.set("bios", { ...DEF, cmos: false });
  }
});
$("#bios").addEventListener("change", (e) => { const k = e.target.dataset.b; if (!k) return; const s = store.get("bios", structuredClone(DEF)); s[k] = e.target.checked; store.set("bios", s); });

// ---------------- S5 · Time travel ----------------
const ERAS5 = [["apple2", "1977 Apple II"], ["ibmpc", "1981 IBM PC (DOS)"], ["mac128", "1984 Macintosh"], ["win95", "1995 Windows 95"], ["linux", "1991+ Linux (bash)"], ["iphone", "2007 iPhone"]];
const TASKS = [
  ["Dosya/belge kaydet", ["SAVE \"NOT\" (disket ya da kasete)", "COPY CON NOT.TXT, yaz, Ctrl+Z", "Dosya menüsü → Kaydet, isim yaz", "Not Defteri → Dosya → Kaydet", "nano not.txt, Ctrl+O", "Notlar uygulaması: kendiliğinden kaydeder"]],
  ["İçindekileri listele", ["CATALOG", "DIR", "Disket simgesine çift tıkla: pencere açılır", "Bilgisayarım → C: sürücüsü", "ls -l", "Dosya kavramı gizli: uygulamalar kendi içeriğini gösterir"]],
  ["Dosya kopyala", ["Disketten diskete program ile (FID gibi)", "COPY A:NOT.TXT B:", "Simgeyi diğer diskete sürükle", "Sağ tık → Kopyala, sonra Yapıştır", "cp not.txt yedek.txt", "Paylaş → başka uygulamaya gönder"]],
  ["Program çalıştır", ["RUN (BASIC programı)", "Program adını yaz, Enter", "Uygulama simgesine çift tıkla", "Başlat → Programlar", "./program ya da adını yaz", "Simgeye dokun"]],
  ["Kapat", ["Düğmeyi kapat (kaydetmeden kapatırsan bellek gider)", "Düğmeyi kapat (önce disketleri çıkar)", "Özel → Kapat (Shut Down)", "Başlat → Bilgisayarı kapat", "sudo poweroff", "Yan tuşa basılı tut, kaydır"]],
];
function renderTime() {
  const done = store.get("time", {});
  $("#time").innerHTML = `<div class="l-scroll"><table class="l-tab"><thead><tr><th>Görev</th>${ERAS5.map(([id, n]) => `<th><a href="${url(id)}">${n}</a></th>`).join("")}</tr></thead><tbody>
    ${TASKS.map(([t, cells], ti) => `<tr><th>${t}</th>${cells.map((c, ei) => `<td><label><input type="checkbox" data-t="${ti}-${ei}" ${done[`${ti}-${ei}`] ? "checked" : ""}/> ${c}</label></td>`).join("")}</tr>`).join("")}
    </tbody></table></div>
    <p class="l-dim">Her hücre bir görev: cihazın sayfasını aç, görevi orada yap, sonra kutuyu işaretle. Tamamlanan: <b>${Object.values(done).filter(Boolean).length} / ${TASKS.length * ERAS5.length}</b></p>`;
}
$("#time").addEventListener("change", (e) => { const k = e.target.dataset.t; if (!k) return; const d = store.get("time", {}); d[k] = e.target.checked; store.set("time", d); renderTime(); });

renderBuilder(); renderBios(); renderTime();
