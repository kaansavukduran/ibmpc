// BIOS screen over the 3D scene: power on → POST (debug LEDs) → setup (tabs, help, F10 dialog) → boot result.
// Generic UEFI look: no maker's logo, colours or layout.
import { pick, t } from "../i18n";
import type { Build } from "../engine/compat";
import { DEFAULTS, effects, post, postLines, tabs, type BiosSettings, type DebugLed, type Item } from "./model";

type Phase = "post" | "fail" | "setup" | "save" | "boot";
const LEDS: DebugLed[] = ["CPU", "DRAM", "VGA", "BOOT"];
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export class BiosView {
  private el: HTMLDivElement;
  private phase: Phase = "post";
  private tab = 0;
  private sel = 0;
  private draft: BiosSettings;
  private timer = 0;
  private postStep = 0;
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
    this.phase = "post";
    this.postStep = 0;
    clearInterval(this.timer);
    const res = post(this.getBuild(), this.flash.updated);
    this.timer = window.setInterval(() => {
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
    const b = this.getBuild();
    const close = `<button class="bios-x" data-act="close" type="button" aria-label="${t("bios.close")}">×</button>`;
    if (this.phase === "post" || this.phase === "fail" || this.phase === "boot") {
      const res = post(b, this.flash.updated);
      const lines = this.phase === "post" ? postLines(b, this.settings).slice(0, Math.max(0, this.postStep - 1)) : this.phase === "boot" ? postLines(b, this.settings) : [];
      let body = `<div class="post"><div class="mark">UEFI</div><pre>${esc(lines.join("\n"))}</pre>`;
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
    const head = `<header class="bh"><b>UEFI Setup</b><span>${esc(b.cpu?.name ?? "")}</span><span>${e.memMts} MT/s</span><span>${t("bios.win11")}: ${e.win11.ok ? "✓" : "✗"}</span></header>`;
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
    this.el.innerHTML = `${close}${head}${tabsHtml}<div class="bbody"><div class="brows">${rows}</div>${help}</div>
      <footer class="bf"><button data-act="defaults" type="button">F5 · ${t("bios.defaults")}</button><button data-act="ask" type="button" class="primary">F10 · ${t("bios.saveExit")}</button><button data-act="discard" type="button">Esc · ${t("bios.discard")}</button></footer>${dialog}`;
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
    if (a === "setup") {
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
    if (b.dataset.tab) {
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
