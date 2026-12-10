// BIOS screen over the 3D scene: power on → POST (debug LEDs) → setup (tabs, help, F10 dialog) → boot result.
// Generic UEFI look: no maker's logo, colours or layout.
import { pick, t } from "../i18n";
import type { Build } from "../engine/compat";
import type { L } from "../data/schema";
import { DEFAULTS, FAN_CURVES, THROTTLE_C, effects, fanAt, post, postLines, tabs, thermal, type BiosSettings, type DebugLed, type FanMode, type Item, type Thermal } from "./model";

type Phase = "post" | "fail" | "setup" | "save" | "boot";
const THEME_KEY = "pctopla.bios.theme";
function readTheme(): "uefi" | "classic" {
  try {
    return localStorage.getItem(THEME_KEY) === "classic" ? "classic" : "uefi";
  } catch {
    return "uefi";
  }
}

/** Memory set-ups already trained in this visit. */
const TRAINED = new Set<string>();
const LEDS: DebugLed[] = ["CPU", "DRAM", "VGA", "BOOT"];
const l = (tr: string, en: string): L => ({ tr, en });
const LOADS: [number, L][] = [[0, l("Boşta", "Idle")], [0.6, l("Oyun", "Gaming")], [1, l("Tam yük", "Full load")]];
const FAN_NAMES: Record<FanMode, L> = { silent: l("Sessiz", "Silent"), standard: l("Standart", "Standard"), full: l("Tam hız", "Full speed") };
const BOOT_NAMES: Record<BiosSettings["boot"], string[]> = { "ssd-usb": ["M.2 SSD", "USB"], "usb-ssd": ["USB", "M.2 SSD"], "usb-pxe": ["USB", "PXE"] };
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export class BiosView {
  private el: HTMLDivElement;
  private phase: Phase = "post";
  private tab = 0;
  private sel = 0;
  private draft: BiosSettings;
  private timer = 0;
  private postStep = 0;
  /** EZ mode (one page, the common settings) or the advanced menu with tabs. */
  private mode: "ez" | "adv" = "ez";
  /** Load for the hardware monitor: 0 idle → 1 full load. */
  private load = 0;
  /** The temperature shown, moving toward the steady state. */
  private shownC = 0;
  private monTimer = 0;
  /** Look of the setup screen: graphical UEFI, or the blue text-mode look of older boards. */
  private theme = readTheme();
  /** This start trains the memory (shown on the POST screen). */
  private training = false;
  closed = false;
  private onKey = (e: KeyboardEvent) => this.key(e);

  constructor(
    private host: HTMLElement,
    private getBuild: () => Build,
    private settings: BiosSettings,
    private flash: { updated: boolean },
    private onClose: (s: BiosSettings) => void,
  ) {
    this.draft = { ...settings };
    this.el = document.createElement("div");
    this.el.className = "bios";
    this.el.tabIndex = 0;
    this.el.setAttribute("role", "dialog");
    this.el.setAttribute("aria-label", "BIOS");
    host.append(this.el);
    this.el.addEventListener("keydown", this.onKey);
    this.el.addEventListener("click", (e) => this.click(e));
    this.powerOn();
  }

  private powerOn() {
    clearInterval(this.monTimer);
    this.monTimer = 0;
    this.phase = "post";
    this.postStep = 0;
    clearInterval(this.timer);
    const res = post(this.getBuild(), this.flash.updated);
    // Long memory training (profile far above the official speed): the DRAM light holds for extra ticks.
    // Boards keep the trained values, so only the first start with a new CPU, kit or speed trains.
    const bb = this.getBuild();
    const key = `${bb.cpu?.id}|${bb.ram?.mts}|${bb.ram?.modules}`;
    let hold = res.ok && effects(bb, this.settings).training && !TRAINED.has(key) ? 6 : 0;
    if (hold) TRAINED.add(key);
    this.training = hold > 0;
    this.timer = window.setInterval(() => {
      if (this.postStep === 1 && hold > 0) {
        hold--;
        this.render();
        return;
      }
      this.postStep++;
      // LEDs light in order CPU → DRAM → VGA → BOOT; a failure stops at its LED.
      const failAt = res.ok ? 99 : LEDS.indexOf(res.led!);
      if (!res.ok && this.postStep > failAt) {
        clearInterval(this.timer);
        this.phase = "fail";
      } else if (res.ok && this.postStep > LEDS.length + 2) {
        clearInterval(this.timer);
        this.phase = "boot";
      }
      this.render();
    }, 450);
    this.render();
    this.el.focus();
  }

  close() {
    this.closed = true;
    clearInterval(this.timer);
    clearInterval(this.monTimer);
    this.el.remove();
  }

  private ledStrip() {
    const res = post(this.getBuild(), this.flash.updated);
    const lit = this.phase === "fail" ? res.led : this.phase === "post" ? LEDS[Math.min(this.postStep, LEDS.length - 1)] : null;
    return `<div class="leds" aria-label="${t("bios.leds")}">${LEDS.map((x) => `<span class="led ${x === lit ? "on" : ""}">${x}</span>`).join("")}</div>`;
  }

  private render() {
    this.draw();
    // innerHTML drops the focused button: keep focus in the BIOS so the keys keep working.
    if (!this.closed && !this.el.contains(document.activeElement)) this.el.focus({ preventScroll: true });
  }

  private draw() {
    this.el.classList.toggle("classic", this.theme === "classic");
    const b = this.getBuild();
    const close = `<button class="bios-x" data-act="close" type="button" aria-label="${t("bios.close")}">×</button>`;
    if (this.phase === "post" || this.phase === "fail" || this.phase === "boot") {
      const res = post(b, this.flash.updated);
      const lines = this.phase === "post" ? postLines(b, this.settings).slice(0, Math.max(0, this.postStep - 1)) : this.phase === "boot" ? postLines(b, this.settings) : [];
      let body = `<div class="post"><div class="mark">UEFI</div><pre>${esc(lines.join("\n"))}</pre>`;
      const tr = effects(b, this.settings).training;
      if (this.phase === "post" && this.training && this.postStep <= 1 && tr) body += `<p class="warn">${esc(pick(tr))}</p>`;
      if (this.phase === "post") body += `<p class="hint">${t("bios.pressDel")}</p><button data-act="setup" type="button">DEL · ${t("bios.enter")}</button>`;
      if (this.phase === "fail")
        body += `<div class="fail"><h3>${t("bios.noPost")}</h3><p>${esc(pick(res.why!))}</p>${res.beep ? `<p>${t("bios.beep")}: ${esc(pick(res.beep))}</p>` : ""}
          <p class="hint">${t("bios.ledHelp")}</p>
          ${res.needsFlashback ? `<button data-act="flash" type="button" class="primary">${t("bios.flashback")}</button>` : ""}
          <button data-act="retry" type="button">${t("bios.retry")}</button></div>`;
      if (this.phase === "boot") {
        const e = effects(b, this.settings);
        body += `<div class="${e.boot.ok ? "okbox" : "fail"}"><h3>${e.boot.ok ? t("bios.booted") : t("bios.noBoot")}</h3><p>${esc(pick(e.boot.msg))}</p>
          <p>${esc(pick(e.memNote))}</p>
          <p>${e.win11.ok ? t("bios.win11ok") : t("bios.win11no") + ": " + e.win11.missing.map((m) => esc(pick(m))).join(", ")}</p>
          ${e.notes.map((n) => `<p class="hint">${esc(pick(n))}</p>`).join("")}
          <button data-act="setup" type="button" class="primary">${t("bios.enter")}</button> <button data-act="retry" type="button">${t("bios.restart")}</button></div>`;
      }
      this.el.innerHTML = close + this.ledStrip() + body + "</div>";
      return;
    }
    const ts = tabs(b);
    const tab = ts[this.tab]!;
    const item = tab.items[this.sel]!;
    const e = effects(b, this.draft);
    const head = `<header class="bh"><b>${this.theme === "classic" ? pick(l("BIOS Kurulumu (metin modu)", "BIOS Setup (text mode)")) : "UEFI Setup"}</b><span>${esc(b.cpu?.name ?? "")}</span><span>${e.memMts} MT/s</span><span>${t("bios.win11")}: ${e.win11.ok ? "✓" : "✗"}</span></header>`;
    const tabsHtml = `<nav class="btabs" role="tablist">${ts.map((x, i) => `<button role="tab" type="button" data-tab="${i}" aria-selected="${i === this.tab}" class="${i === this.tab ? "on" : ""}">${esc(pick(x.label))}</button>`).join("")}</nav>`;
    const rows = tab.items
      .map((it, i) => {
        const lock = it.locked?.(b);
        const v = it.options.find((o) => o.v === this.draft[it.key]);
        return `<button type="button" class="brow ${i === this.sel ? "sel" : ""} ${lock ? "lock" : ""}" data-item="${i}"><span>${esc(pick(it.label))}</span><span class="bv">${lock ? "🔒 " : ""}${esc(v ? pick(v.label) : "?")}</span></button>`;
      })
      .join("");
    const lock = item.locked?.(b);
    const help = `<aside class="bhelp"><h4>${esc(pick(item.label))}</h4><p>${esc(pick(item.help))}</p>${lock ? `<p class="warn">${esc(pick(lock))}</p>` : ""}<p class="hint">${t("bios.keys")}</p></aside>`;
    let dialog = "";
    if (this.phase === "save") {
      const ch = this.changes(ts.flatMap((x) => x.items));
      dialog = `<div class="bdlg" role="alertdialog"><h3>${t("bios.saveQ")}</h3>${ch.length ? `<ul>${ch.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>` : `<p>${t("bios.noChanges")}</p>`}
        <button data-act="save" type="button" class="primary">${t("bios.yes")}</button> <button data-act="nosave" type="button">${t("bios.no")}</button></div>`;
    }
    const classic = this.theme === "classic";
    const foot = `<footer class="bf">${classic ? "" : `<button data-act="mode" type="button">F7 · ${pick(this.mode === "ez" ? l("Gelişmiş mod", "Advanced mode") : l("EZ mod", "EZ mode"))}</button>`}<button data-act="theme" type="button" aria-pressed="${classic}">F8 · ${pick(classic ? l("UEFI görünümü", "UEFI look") : l("Eski metin görünümü", "Old text look"))}</button><button data-act="defaults" type="button">F5 · ${t("bios.defaults")}</button>`;
    if (this.mode === "ez" && !classic) {
      this.el.innerHTML = `${close}<header class="bh"><b>UEFI · EZ</b><span>${esc(b.cpu?.name ?? "")}</span><span>${e.memMts} MT/s</span><span>${t("bios.win11")}: ${e.win11.ok ? "✓" : "✗"}</span></header>${this.ezHtml()}
      ${foot}<button data-act="ask" type="button" class="primary">F10 · ${t("bios.saveExit")}</button><button data-act="discard" type="button">Esc · ${t("bios.discard")}</button></footer>${dialog}`;
      return;
    }
    const mon = tab.id === "mon" ? this.monHtml() : "";
    if (!mon) (clearInterval(this.monTimer), (this.monTimer = 0));
    this.el.innerHTML = `${close}${head}${tabsHtml}<div class="bbody"><div class="brows">${rows}${mon}</div>${help}</div>
      ${foot}<button data-act="ask" type="button" class="primary">F10 · ${t("bios.saveExit")}</button><button data-act="discard" type="button">Esc · ${t("bios.discard")}</button></footer>${dialog}`;
  }

  // ---------------------------------------------------------------- hardware monitor (live)
  private target(): Thermal | null {
    return thermal(this.getBuild(), this.draft, this.load);
  }

  /** Starts the monitor clock: the temperature glides to its new value, the fan icon turns at its speed. */
  private startMon() {
    if (this.monTimer) return;
    this.shownC = this.target()?.tempC ?? 0;
    this.monTimer = window.setInterval(() => this.tickMon(), 250);
  }

  private tickMon() {
    const live = this.el.querySelector<HTMLElement>(".bmon-live");
    const tg = this.target();
    if (!live || !tg) return;
    this.shownC += (tg.tempC - this.shownC) * 0.2;
    if (Math.abs(tg.tempC - this.shownC) < 0.2) this.shownC = tg.tempC;
    live.innerHTML = this.liveHtml(tg);
    const icon = this.el.querySelector<SVGElement>(".bfan");
    if (icon) icon.style.animationDuration = `${(60 / Math.max(1, fanAt(this.draft.fan, this.shownC) * 1800 + 400)) * 8}s`;
  }

  private liveHtml(tg: Thermal) {
    const tc = Math.round(this.shownC);
    const fan = fanAt(this.draft.fan, this.shownC);
    const hot = tc >= 85 ? "hot" : tc >= 70 ? "warm" : "";
    const pct = (x: number) => Math.round(Math.max(0, Math.min(1, x)) * 100);
    const bar = (name: string, val: string, frac: number, cls = "") => `<div class="gauge ${cls}"><span>${name}</span><b>${val}</b><i style="width:${pct(frac)}%"></i></div>`;
    // Fan curve graph: x 20–100 °C, y 0–100 %.
    const X = (t: number) => 30 + ((t - 20) / 80) * 220, Y = (f: number) => 120 - f * 100;
    const pts = [20, ...FAN_CURVES[this.draft.fan].map((p) => p[0]), 100].map((t) => `${X(t).toFixed(1)},${Y(fanAt(this.draft.fan, t)).toFixed(1)}`).join(" ");
    const svg = `<svg class="bcurve" viewBox="0 0 272 140" role="img" aria-label="${esc(pick(l(`Fan eğrisi: ${tc} °C'de fan %${pct(fan)}`, `Fan curve: fan ${pct(fan)}% at ${tc} °C`)))}">
      <line x1="30" y1="120" x2="250" y2="120" class="ax"/><line x1="30" y1="20" x2="30" y2="120" class="ax"/>
      ${[40, 60, 80, 100].map((t) => `<text x="${X(t)}" y="134" class="tk" text-anchor="middle">${t}°</text>`).join("")}<text x="2" y="24" class="tk">100%</text><text x="8" y="122" class="tk">0%</text>
      <line x1="${X(THROTTLE_C)}" y1="20" x2="${X(THROTTLE_C)}" y2="120" class="lim"/><text x="${X(THROTTLE_C)}" y="14" class="tk lim-t" text-anchor="middle">${pick(l("sınır", "limit"))}</text>
      <polyline points="${pts}" class="cv"/>
      <circle cx="${X(Math.max(20, Math.min(100, this.shownC)))}" cy="${Y(fan)}" r="5" class="dot"/></svg>`;
    return `<div class="gauges">
        ${bar(pick(l("İşlemci sıcaklığı", "CPU temperature")), `${tc} °C`, (tc - 20) / 80, hot)}
        ${bar(pick(l("İşlemci gücü", "CPU power")), `${tg.cpuW} W`, tg.cpuW / 300)}
        ${bar(pick(l("Fan hızı", "Fan speed")), `%${pct(fan)} · ${Math.round(400 + 1400 * fan)} RPM`, fan)}
        ${bar(pick(l("Ses (tahmini)", "Noise (estimate)")), `${Math.round(18 + 24 * fan)} dB(A)`, fan)}
      </div>${svg}
      ${tg.throttle ? `<p class="warn">${esc(pick(l(`İşlemci ${THROTTLE_C} °C sınırına ulaştı ve saatini düşürüyor (thermal throttling). Daha güçlü soğutucu, daha hızlı fan veya daha düşük güç sınırı seçin.`, `The CPU reached its ${THROTTLE_C} °C limit and lowers its clock (thermal throttling). Choose a stronger cooler, a faster fan or a lower power limit.`)))}</p>` : ""}`;
  }

  private monHtml() {
    const tg = this.target();
    if (!tg) return `<section class="bmon"><p class="hint">${esc(pick(l("İzleme için işlemci ve soğutucu seçin.", "Choose a CPU and a cooler to see the monitor.")))}</p></section>`;
    this.startMon();
    return `<section class="bmon" aria-label="${esc(pick(l("Donanım izleme", "Hardware monitor")))}">
      <div class="bmon-head"><svg class="bfan" viewBox="-10 -10 20 20" aria-hidden="true">${[0, 72, 144, 216, 288].map((a) => `<path d="M0 0 C3 -2 6 -6 2 -9 C0 -6 -1 -3 0 0Z" transform="rotate(${a})"/>`).join("")}<circle r="2"/></svg>
        <div role="group" aria-label="${esc(pick(l("Yük", "Load")))}">${LOADS.map(([v, n]) => `<button type="button" data-load="${v}" aria-pressed="${this.load === v}" class="${this.load === v ? "on" : ""}">${esc(pick(n))}</button>`).join("")}</div></div>
      <div class="bmon-live" aria-live="off">${this.liveHtml(tg)}</div>
      <p class="hint">${esc(pick(l("Değerler öğretim modelidir (varsayım), ölçüm değildir: yönü gösterir.", "Values come from a teaching model (assumed), not measurements: they show the direction.")))}</p></section>`;
  }

  private ezHtml() {
    const b = this.getBuild();
    const e = effects(b, this.draft);
    const memItem = tabs(b)[0]!.items[0]!;
    const memLock = memItem.locked?.(b);
    const yes = (ok: boolean) => (ok ? "✓" : "✗");
    const order = BOOT_NAMES[this.draft.boot];
    return `<div class="ez">
      <div class="ezc"><h4>${pick(l("İşlemci", "CPU"))}</h4><p>${esc(b.cpu?.name ?? "-")}</p><p class="hint">${esc(pick(FAN_NAMES[this.draft.fan]))} · ${esc(pick(tabs(b)[0]!.items[1]!.options.find((o) => o.v === this.draft.power)!.label))}</p></div>
      <div class="ezc"><h4>${pick(l("Bellek", "Memory"))}</h4><p>${e.memMts} MT/s</p>
        <button type="button" data-ez="xmp" class="${this.draft.xmp ? "on" : ""}" aria-pressed="${this.draft.xmp}" ${memLock ? "disabled" : ""}>${esc(pick(memItem.label))}: ${pick(this.draft.xmp ? l("Açık", "On") : l("Kapalı", "Off"))}</button>
        ${memLock ? `<p class="hint">🔒 ${esc(pick(memLock))}</p>` : ""}</div>
      <div class="ezc"><h4>${pick(l("Önyükleme sırası", "Boot order"))}</h4><ol>${order.map((x) => `<li>${x}</li>`).join("")}</ol><button type="button" data-ez="boot">${pick(l("Sırayı değiştir", "Change order"))}</button></div>
      <div class="ezc"><h4>Windows 11</h4><ul class="ticks"><li>${yes(this.draft.tpm)} TPM 2.0</li><li>${yes(!this.draft.csm)} UEFI (CSM ${pick(l("kapalı", "off"))})</li><li>${yes(this.draft.secureBoot)} Secure Boot</li></ul>
        <button type="button" data-ez="win11">${pick(l("Windows 11 için ayarla", "Set up for Windows 11"))}</button></div>
      <div class="ezc ezfan"><h4>${pick(l("Fan profili", "Fan profile"))}</h4><div role="group">${(Object.keys(FAN_NAMES) as FanMode[]).map((f) => `<button type="button" data-fan="${f}" aria-pressed="${this.draft.fan === f}" class="${this.draft.fan === f ? "on" : ""}">${esc(pick(FAN_NAMES[f]))}</button>`).join("")}</div>${this.monHtml()}</div>
    </div>`;
  }

  private changes(items: Item[]): string[] {
    return items
      .filter((it) => this.draft[it.key] !== this.settings[it.key])
      .map((it) => {
        const o = (v: unknown) => pick(it.options.find((x) => x.v === v)?.label ?? { tr: String(v), en: String(v) });
        return `${pick(it.label)}: ${o(this.settings[it.key])} → ${o(this.draft[it.key])}`;
      });
  }

  private cycle(dir: 1 | -1) {
    const b = this.getBuild();
    const it = tabs(b)[this.tab]!.items[this.sel]!;
    if (it.locked?.(b)) return;
    const i = it.options.findIndex((o) => o.v === this.draft[it.key]);
    const next = it.options[(i + dir + it.options.length) % it.options.length]!;
    (this.draft as unknown as Record<string, unknown>)[it.key] = next.v;
  }

  private act(a: string) {
    if (a === "close") return this.finish();
    if (a === "mode") this.mode = this.mode === "ez" ? "adv" : "ez";
    else if (a === "theme") {
      this.theme = this.theme === "classic" ? "uefi" : "classic";
      try {
        localStorage.setItem(THEME_KEY, this.theme);
      } catch {
        /* storage off: the look lasts for this visit */
      }
    }
    else if (a === "setup") {
      clearInterval(this.timer);
      this.phase = "setup";
      this.draft = { ...this.settings };
    } else if (a === "retry") this.powerOn();
    else if (a === "flash") {
      this.flash.updated = true;
      this.powerOn();
      return;
    } else if (a === "ask") this.phase = "save";
    else if (a === "save") {
      Object.assign(this.settings, this.draft);
      this.onClose(this.settings);
      this.powerOn();
      return;
    } else if (a === "nosave") this.phase = "setup";
    else if (a === "discard") {
      this.draft = { ...this.settings };
      this.powerOn();
      return;
    } else if (a === "defaults") this.draft = { ...DEFAULTS };
    this.render();
  }

  private finish() {
    this.close();
    this.onClose(this.settings);
  }

  private click(e: MouseEvent) {
    const b = (e.target as HTMLElement).closest("button");
    if (!b) return;
    if (b.dataset.act) return this.act(b.dataset.act);
    if (b.dataset.load) this.load = Number(b.dataset.load);
    else if (b.dataset.fan) this.draft.fan = b.dataset.fan as FanMode;
    else if (b.dataset.ez === "xmp") this.draft.xmp = !this.draft.xmp;
    else if (b.dataset.ez === "boot") {
      const order = Object.keys(BOOT_NAMES) as BiosSettings["boot"][];
      this.draft.boot = order[(order.indexOf(this.draft.boot) + 1) % 2]!; // EZ offers the two useful orders
    } else if (b.dataset.ez === "win11") Object.assign(this.draft, { tpm: true, secureBoot: true, csm: false });
    else if (b.dataset.tab) {
      this.tab = Number(b.dataset.tab);
      this.sel = 0;
    } else if (b.dataset.item) {
      const i = Number(b.dataset.item);
      if (i === this.sel) this.cycle(1);
      this.sel = i;
    }
    this.render();
  }

  private key(e: KeyboardEvent) {
    const k = e.key;
    if (this.phase === "post" && (k === "Delete" || k === "F2")) return (e.preventDefault(), this.act("setup"));
    if (this.phase === "save") {
      if (k === "Enter" || k === "y") this.act("save");
      else if (k === "Escape" || k === "n") this.act("nosave");
      return e.preventDefault();
    }
    if (this.phase !== "setup") {
      if (k === "Escape") this.finish();
      return;
    }
    if (k === "F8") return (e.preventDefault(), this.act("theme"));
    if (k === "F7" && this.theme !== "classic") return (e.preventDefault(), this.act("mode"));
    if (this.mode === "ez" && this.theme !== "classic") {
      if (k === "F10") return (e.preventDefault(), this.act("ask"));
      if (k === "F5") return (e.preventDefault(), this.act("defaults"));
      if (k === "Escape") return this.act("discard");
      return;
    }
    const n = tabs(this.getBuild()).length;
    const items = tabs(this.getBuild())[this.tab]!.items.length;
    if (k === "ArrowRight") (this.tab = (this.tab + 1) % n), (this.sel = 0);
    else if (k === "ArrowLeft") (this.tab = (this.tab + n - 1) % n), (this.sel = 0);
    else if (k === "ArrowDown") this.sel = (this.sel + 1) % items;
    else if (k === "ArrowUp") this.sel = (this.sel + items - 1) % items;
    else if (k === "Enter" || k === " " || k === "+") this.cycle(1);
    else if (k === "-") this.cycle(-1);
    else if (k === "F10") return (e.preventDefault(), this.act("ask"));
    else if (k === "F5") return (e.preventDefault(), this.act("defaults"));
    else if (k === "Escape") return this.act("discard");
    else return;
    e.preventDefault();
    this.render();
  }
}
