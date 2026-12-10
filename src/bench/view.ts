// Benchmark screen over the 3D scene. Every number is a model estimate (PLAN §8.1).
// Chart rules (dataviz): one scale per metric (no dual axis), thin bars, 2px gap, values as text beside the bar,
// two series = legend + direct labels, colours validated for the dark surface (#338ced, #e76624).
import { pick } from "../i18n";
import type { L, Status } from "../data/schema";
import { IPC, MODEL, ipc, type Bench } from "../engine/perf";
import { DRIVES, GAME_GB, readSeconds, type Balance, type DriveKind, type Load } from "../engine/system";

const l = (tr: string, en: string): L => ({ tr, en });
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export interface Run {
  label: string;
  bench: Bench;
  power: "default" | "eco" | "max";
  kitMts: number;
  /** Whole-system view (current build only). */
  sys?: { load: Load; drive: DriveKind | null; balance: Balance | null };
}

interface Metric {
  label: L;
  unit: string;
  get: (b: Bench) => number | undefined;
  status: (b: Bench) => Status;
  help: L;
}

const METRICS: Metric[] = [
  { label: l("İşlemci: tek çekirdek", "CPU: single core"), unit: "PCT", get: (b) => b.cpu?.single, status: (b) => b.cpu?.status ?? "ASSUMED",
    help: l("Mimari IPC katsayısı × en yüksek saat × 100. Oyunların çoğu ve günlük işler buna bakar.", "Architecture IPC factor × top clock × 100. Most games and everyday work depend on it.") },
  { label: l("İşlemci: çok çekirdek", "CPU: multi core"), unit: "PCT", get: (b) => b.cpu?.multi, status: () => "ASSUMED",
    help: l("Tüm çekirdeklerin toplamı (SMT, verimlilik çekirdeği, BIOS güç modu dahil). Video kodlama ve derleme buna bakar.", "Sum over all cores (SMT, efficiency cores and the BIOS power mode included). Video encoding and compiling depend on it.") },
  { label: l("Bellek bant genişliği", "Memory bandwidth"), unit: "GB/s", get: (b) => b.memGBs, status: () => "SOURCED",
    help: l("Kuramsal: MT/s × 8 bayt × kanal sayısı. Tek modül tek kanal demektir: bant genişliği yarıya iner.", "Theoretical: MT/s × 8 bytes × channels. One module means one channel: bandwidth halves.") },
  { label: l("Grafik: FP32", "Graphics: FP32"), unit: "TFLOPS", get: (b) => b.gpu?.tflops ?? b.igpu?.tflops, status: (b) => (b.gpu ? "SOURCED" : (b.igpu?.status ?? "SOURCED")),
    help: l("Kuramsal: gölgelendirici × 2 × saat. Farklı mimariler aynı TFLOPS ile farklı FPS verir; tek başına FPS değildir.", "Theoretical: shaders × 2 × clock. Different architectures give different FPS at the same TFLOPS; it is not FPS on its own.") },
  { label: l("Ekran kartı: bellek", "Graphics card: memory"), unit: "GB/s", get: (b) => b.gpu?.bandwidthGBs, status: () => "SOURCED",
    help: l("Veri yolu genişliği / 8 × bellek hızı. Yüksek çözünürlükte önem kazanır.", "Bus width / 8 × memory speed. Matters more at high resolution.") },
  { label: l("Ekran kartı: VRAM", "Graphics card: VRAM"), unit: "GB", get: (b) => b.gpu?.vramGB, status: () => "SOURCED",
    help: l("Kartın kendi belleği. Dolarsa oyun takılır.", "The card's own memory. When it fills, games stutter.") },
  { label: l("PCIe bağlantısı", "PCIe link"), unit: "GB/s", get: (b) => b.gpu?.linkGBs, status: () => "SOURCED",
    help: l("Kart hattı × yuva ile kartın düşük nesli. x8 kart eski yuvada yarı bant genişliği alır.", "Card lanes × the lower generation of slot and card. An x8 card in an older slot gets half the bandwidth.") },
];

const fmt = (v: number) => (v >= 100 ? Math.round(v).toLocaleString() : String(Math.round(v * 10) / 10));

export function renderBench(cur: Run, saved: Run | null): string {
  const runs = saved ? [cur, saved] : [cur];
  const legend = `<div class="legend">${runs.map((r, i) => `<span><i class="sw s${i + 1}"></i>${esc(r.label)}</span>`).join("")}</div>`;
  const rows = METRICS.map((m) => {
    const vals = runs.map((r) => m.get(r.bench));
    if (vals.every((v) => v === undefined)) return "";
    const max = Math.max(...vals.map((v) => v ?? 0)) || 1;
    const st = m.status(cur.bench);
    const bars = vals
      .map((v, i) => {
        const w = v === undefined ? 0 : Math.max(0.5, (v / max) * 100);
        const txt = v === undefined ? pick(l("yok", "none")) : `${fmt(v)} ${m.unit}`;
        return `<div class="bar" title="${esc(runs[i]!.label)}: ${txt}"><span class="track"><span class="fill s${i + 1}" style="width:${w.toFixed(1)}%"></span></span><span class="val">${txt}</span></div>`;
      })
      .join("");
    const diff = saved && vals[0] !== undefined && vals[1] ? ` <span class="diff">${vals[0]! >= vals[1]! ? "+" : ""}${Math.round((vals[0]! / vals[1]! - 1) * 100)}%</span>` : "";
    return `<div class="metric"><div class="mh"><b>${esc(pick(m.label))}</b>${diff}<span class="st st-${st}">${st}</span></div>${bars}<p class="mhelp">${esc(pick(m.help))}</p></div>`;
  }).join("");

  const b = cur.bench;
  const notes: string[] = [];
  if (b.memMts < cur.kitMts) notes.push(pick(l(`Bellek ${b.memMts} MT/s'de çalışıyor; kit ${cur.kitMts} MT/s. BIOS'ta XMP/EXPO'yu açın: bant genişliği ${fmt(b.memGBs)} → ${fmt((b.memGBs * cur.kitMts) / b.memMts)} GB/s.`, `Memory runs at ${b.memMts} MT/s; the kit is ${cur.kitMts} MT/s. Enable XMP/EXPO in the BIOS: bandwidth ${fmt(b.memGBs)} → ${fmt((b.memGBs * cur.kitMts) / b.memMts)} GB/s.`)));
  if (b.channels === 2) notes.push(pick(l(`Çift kanal. Tek modülle ${fmt(b.memSingleGBs)} GB/s olurdu.`, `Dual channel. With one module it would be ${fmt(b.memSingleGBs)} GB/s.`)));
  if (cur.power !== "default") notes.push(pick(cur.power === "eco" ? MODEL.eco.basis : MODEL.max.basis));
  if (b.gpu && b.gpu.linkGen < 4 && b.gpu.linkGBs < 16) notes.push(pick(l(`Kart PCIe ${b.gpu.linkGen}.0 hızında bağlı: ${fmt(b.gpu.linkGBs)} GB/s.`, `The card links at PCIe ${b.gpu.linkGen}.0: ${fmt(b.gpu.linkGBs)} GB/s.`)));
  if (!b.gpu && b.igpu) notes.push(pick(l(`Ekran kartı yok: görüntü işlemcinin grafik biriminden (${b.igpu.name}) gelir. FP32 değeri bu birimin. Kendi belleği yoktur: sistem belleğini (${fmt(b.memGBs)} GB/s) işlemciyle paylaşır. Bu yüzden tek modül ve düşük bellek hızı grafiği de yavaşlatır.`, `No graphics card: the picture comes from the CPU's graphics unit (${b.igpu.name}). The FP32 value is for this unit. It has no memory of its own: it shares system memory (${fmt(b.memGBs)} GB/s) with the CPU. So one module or slow memory also slows the graphics.`)));
  else if (!b.gpu) notes.push(pick(l("Ekran kartı yok ve bu işlemcinin grafik birimi için kaynak değeri yok: grafik puanı gösterilmez.", "No graphics card, and no source figure for this CPU's graphics unit: no graphics score is shown.")));

  const coef = Object.entries(IPC)
    .map(([k, c]) => `<tr><td>${esc(k)}</td><td>${ipc(k).toFixed(2)}</td><td class="st-${c.status}">${c.status}</td><td>${c.url ? `<a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(pick(c.basis))}</a>` : esc(pick(c.basis))}</td></tr>`)
    .join("");
  const model = Object.values(MODEL)
    .map((m) => `<tr><td colspan="2">${m.value}</td><td class="st-${m.status}">${m.status}</td><td>${esc(pick(m.basis))}</td></tr>`)
    .join("");

  return `<div class="bench-in">
    <h2>${pick(l("Benchmark", "Benchmark"))} <span class="tag">${pick(l("model tahmini", "model estimate"))}</span></h2>
    <p class="warn">${pick(l("Kalibre edilmedi: bu sayılar henüz gerçek ölçümlerle karşılaştırılmadı; hata payı bilinmiyor. Satın alma kararı için kullanmayın.", "Not calibrated: these numbers are not yet compared with real measurements; the error is unknown. Do not use them to decide a purchase."))}</p>
    ${legend}
    <div class="metrics">${rows}</div>
    ${notes.length ? `<ul class="bnotes">${notes.map((n) => `<li>${esc(n)}</li>`).join("")}</ul>` : ""}
    ${cur.sys ? renderSystem(cur.sys) : ""}
    <h3>${pick(l("Oyun FPS", "Game FPS"))}</h3>
    <p>${pick(l("Henüz kaynaklı ölçüm yok. Kural: ölçüm noktası olmayan oyun listelenmez; uydurma FPS gösterilmez.", "No sourced measurement yet. Rule: a game without a measurement point is not listed; no made-up FPS is shown."))}</p>
    <details><summary>${pick(l("Model katsayıları ve kaynakları", "Model coefficients and sources"))}</summary>
      <table class="coef"><thead><tr><th>${pick(l("Çekirdek", "Core"))}</th><th>IPC</th><th>${pick(l("Durum", "Status"))}</th><th>${pick(l("Dayanak", "Basis"))}</th></tr></thead><tbody>${coef}${model}</tbody></table>
    </details>
  </div>`;
}

const pctW = (v: number, max: number) => `${Math.max(0.5, (v / max) * 100).toFixed(1)}%`;

function renderSystem(sys: NonNullable<Run["sys"]>): string {
  const { load: ld, drive, balance: bal } = sys;
  // 1. Power: one stacked bar (CPU, card, rest) on a scale that also holds the power supply mark.
  const max = Math.max(ld.totalW, ld.psuW ?? 0) * 1.08;
  const segs: [string, number, string][] = [
    [pick(l("İşlemci", "CPU")), ld.cpuW, "s1"],
    [pick(l("Ekran kartı", "Graphics card")), ld.gpuW, "s2"],
    [pick(l("Diğer (kart, bellek, disk, fan)", "Rest (board, memory, drives, fans)")), ld.restW, "s3"],
  ];
  const stack = segs.filter(([, w]) => w > 0).map(([n, w, c]) => `<span class="seg ${c}" style="width:${pctW(w, max)}" title="${esc(n)}: ${w} W"></span>`).join("");
  const psu = ld.psuW ? `<span class="psu-mark" style="left:${pctW(ld.psuW, max)}" title="PSU ${ld.psuW} W"><b>PSU ${ld.psuW} W</b></span>` : "";
  const legend = `<div class="legend">${segs.filter(([, w]) => w > 0).map(([n, w, c]) => `<span><i class="sw ${c}"></i>${esc(n)} ${w} W</span>`).join("")}</div>`;
  const fill = ld.psuW ? Math.round((ld.totalW / ld.psuW) * 100) : null;
  const power = `<div class="metric sys"><div class="mh"><b>${pick(l("Güç: her şey tam yükteyken", "Power: everything at full load"))}</b><span class="st st-ASSUMED">ASSUMED</span></div>
    ${legend}<div class="stack" role="img" aria-label="${esc(segs.map(([n, w]) => `${n} ${w} W`).join(", "))}${ld.psuW ? `, PSU ${ld.psuW} W` : ""}">${stack}${psu}</div>
    <p class="sysv">${pick(l(`Toplam yaklaşık ${ld.totalW} W.`, `Total about ${ld.totalW} W.`))} ${fill !== null ? pick(l(`Güç kaynağı %${fill} dolu.`, `The power supply is ${fill}% loaded.`)) : ""}
    ${ld.tempC !== undefined ? pick(l(`İşlemci ${ld.tempC} °C, fan sesi yaklaşık ${ld.dbA} dB(A).`, `CPU ${ld.tempC} °C, fan noise about ${ld.dbA} dB(A).`)) : ""}</p>
    ${ld.throttle ? `<p class="warn">${pick(l("Soğutucu yetmiyor: işlemci sıcaklık sınırında saatini düşürüyor. Gücü bu yüzden daha düşük.", "The cooler is not enough: the CPU lowers its clock at the temperature limit. That is why its power is lower."))}</p>` : ""}
    <p class="mhelp">${pick(l("İşlemci gücü BIOS güç sınırına ve soğutucuya göre değişir (BIOS'taki izleme modeli). Ekran kartı: kaynaklı kart gücü. Diğer: 60 W varsayım.", "CPU power follows the BIOS power limit and the cooler (the BIOS monitor model). Card: sourced board power. Rest: 60 W assumed."))}</p></div>`;
  // 2. Drives: one series, seconds to read a game; the build's drive is named.
  const kinds = Object.keys(DRIVES) as DriveKind[];
  const maxS = Math.max(...kinds.map(readSeconds));
  const drives = kinds.map((k) => {
    const sec = readSeconds(k);
    const mine = k === drive;
    const txt = sec >= 60 ? `${Math.floor(sec / 60)} ${pick(l("dk", "min"))} ${Math.round(sec % 60)} s` : `${Math.round(sec * 10) / 10} s`;
    return `<div class="bar dbar ${mine ? "mine" : ""}" title="${esc(pick(DRIVES[k].label))}: ${txt}"><span class="dname">${esc(pick(DRIVES[k].label))}${mine ? ` · ${pick(l("bu PC", "this PC"))}` : ""}</span><span class="track"><span class="fill s1" style="width:${pctW(sec, maxS)}"></span></span><span class="val">${txt}</span></div>`;
  }).join("");
  const storage = `<div class="metric sys"><div class="mh"><b>${pick(l(`Disk: ${GAME_GB} GB oyunu okuma süresi`, `Drive: time to read a ${GAME_GB} GB game`))}</b><span class="st st-ASSUMED">ASSUMED</span></div>${drives}
    <p class="mhelp">${pick(l("Kısa çubuk daha iyidir. Sıralı okuma, sınıfın iyi bir diskinin tipik hızıyla. Gerçek yükleme daha uzundur: işlemci veriyi açar, oyun dosyaları küçük parçalara bölünür.", "A shorter bar is better. Sequential read at the typical speed of a good drive of the class. Real loading takes longer: the CPU unpacks the data and game files are split into small pieces."))}</p></div>`;
  // 3. Balance: two percentiles on one 0–100 scale.
  const balance = bal
    ? `<div class="metric sys"><div class="mh"><b>${pick(l("Denge: işlemci ve ekran kartı", "Balance: CPU and graphics card"))}</b><span class="st st-ASSUMED">ASSUMED</span></div>
      ${([[pick(l("İşlemci (tek çekirdek)", "CPU (single core)")), bal.cpuPct], [pick(l("Ekran kartı (FP32)", "Graphics card (FP32)")), bal.gpuPct]] as [string, number][]).map(([n, v]) => `<div class="bar dbar" title="${esc(n)}: ${v}"><span class="dname">${esc(n)}</span><span class="track"><span class="fill s1" style="width:${pctW(v, 100)}"></span></span><span class="val">${pick(l(`%${v}`, `${v}%`))}</span></div>`).join("")}
      <p class="${bal.side === "even" ? "sysv" : "warn"}">${esc(pick(bal.text))}</p>
      <p class="mhelp">${pick(l("Yüzde: bu uygulamadaki parçaların kaçı bu parçaya eşit veya ondan zayıf. FPS değildir; yalnız yönü gösterir.", "Percent: how many parts in this app are equal to or weaker than this one. It is not FPS; it only shows the direction."))}</p></div>`
    : "";
  return `<h3>${pick(l("Sistem: güç, disk ve denge", "System: power, drive and balance"))}</h3><div class="metrics">${power}${storage}${balance}</div>`;
}
