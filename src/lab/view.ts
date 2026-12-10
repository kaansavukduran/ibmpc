// Fault examples over the 3D scene: symptoms → checks → cause → fix. Teaching only: no diagnosis to pick, no score.
import { pick } from "../i18n";
import type { L } from "../data/schema";
import { CHECKS, FAULTS, Lab, type CheckId } from "./faults";

const l = (tr: string, en: string): L => ({ tr, en });
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const LEDS = ["CPU", "DRAM", "VGA", "BOOT"] as const;

export class LabView {
  private el: HTMLDivElement;
  private lab: Lab;
  private log: { check: CheckId; text: L }[] = [];
  /** 0: symptoms only · 1: the check that finds the cause · 2: fix and reason. */
  private step = 0;
  closed = false;

  constructor(host: HTMLElement, first?: string, private on3d?: (faultId: string) => void) {
    this.lab = new Lab(first ?? Math.floor(Math.random() * FAULTS.length));
    this.el = document.createElement("div");
    this.el.className = "lab";
    this.el.tabIndex = 0;
    this.el.setAttribute("role", "dialog");
    this.el.setAttribute("aria-label", pick(l("Arıza örnekleri", "Fault examples")));
    this.el.addEventListener("click", (e) => this.click(e));
    this.el.addEventListener("keydown", (e) => e.key === "Escape" && this.close());
    host.append(this.el);
    this.render();
    this.el.focus();
  }

  close() {
    this.closed = true;
    this.el.remove();
  }

  private next() {
    let i = Math.floor(Math.random() * FAULTS.length);
    if (FAULTS[i] === this.lab.fault) i = (i + 1) % FAULTS.length; // never the same fault twice in a row
    this.lab = new Lab(i);
    this.log = [];
    this.step = 0;
  }

  private click(e: MouseEvent) {
    const b = (e.target as HTMLElement).closest<HTMLElement>("[data-l]");
    if (!b) return;
    const [kind, arg] = b.dataset.l!.split(":");
    if (kind === "close") return this.close();
    if (kind === "show3d") {
      const id = this.lab.fault.id;
      this.close();
      return this.on3d?.(id);
    }
    if (kind === "check") {
      const id = arg as CheckId;
      if (!this.lab.done.includes(id)) this.log.push({ check: id, text: this.lab.check(id) });
      if (id === this.lab.fault.reveal) this.step = Math.max(this.step, 1);
    } else if (kind === "step") {
      if (this.step === 0) {
        const id = this.lab.fault.reveal;
        if (!this.lab.done.includes(id)) this.log.push({ check: id, text: this.lab.check(id) });
      }
      this.step = Math.min(2, this.step + 1);
    } else if (kind === "next") this.next();
    this.render();
    if (!this.el.contains(document.activeElement)) this.el.focus({ preventScroll: true });
  }

  private render() {
    const f = this.lab.fault;
    const s = f.symptoms;
    const yes = pick(l("evet", "yes"));
    const no = pick(l("hayır", "no"));
    const leds = `<div class="leds">${LEDS.map((x) => `<span class="led ${x === s.led ? "on" : ""}">${x}</span>`).join("")}</div>`;
    const symptoms = `<ul class="sym">
      <li>${pick(l("Kartta bekleme ışığı", "Standby light on the board"))}: <b>${s.standby ? yes : no}</b></li>
      <li>${pick(l("Düğmeden sonra fanlar dönüyor", "Fans spin after the button"))}: <b>${s.fans ? yes : no}</b></li>
      <li>${pick(l("Hata ayıklama LED'i", "Debug LED"))}: ${leds}</li>
      <li>${pick(l("Ekran", "Screen"))}: <b>${esc(pick(s.screen))}</b></li>
      ${s.extra ? `<li>${esc(pick(s.extra))}</li>` : ""}
    </ul>`;
    const checks = (Object.keys(CHECKS) as CheckId[])
      .map((id) => `<button type="button" data-l="check:${id}" class="${this.lab.done.includes(id) ? "used" : ""}">${esc(pick(CHECKS[id].label))}</button>`)
      .join("");
    const log = this.log.length
      ? `<ol class="llog">${this.log.map((x) => `<li class="${x.check === f.reveal ? "hit" : ""}"><b>${esc(pick(CHECKS[x.check].label))}:</b> ${esc(pick(x.text))}</li>`).join("")}</ol>`
      : `<p class="note">${pick(l("Henüz kontrol yok. Bir kontrole tıklayın veya \"Nedenini göster\"e basın.", "No check yet. Click a check or press \"Show the cause\"."))}</p>`;
    const result =
      this.step < 2
        ? `<div class="row"><button type="button" class="primary" data-l="step">${this.step === 0 ? pick(l("Nedenini göster", "Show the cause")) : pick(l("Onarımı göster", "Show the fix"))}</button><button type="button" data-l="next">${pick(l("Başka örnek", "Another example"))}</button></div>`
        : `<div class="okbox"><h3>${pick(l("Neden", "Cause"))}: ${esc(pick(f.title))}</h3>
          <p><b>${pick(l("Onarım", "Fix"))}:</b> ${esc(pick(f.fix))}</p><p><b>${pick(l("Neden böyle", "Why"))}:</b> ${esc(pick(f.why))}</p>
          <button type="button" class="primary" data-l="next">${pick(l("Başka örnek", "Another example"))}</button></div>`;
    this.el.innerHTML = `<button class="bios-x" data-l="close" type="button" aria-label="${pick(l("Kapat", "Close"))}">×</button>
      <div class="lab-in">
        <h2>${pick(l("Arıza örnekleri", "Fault examples"))}</h2>
        <p class="note">${pick(l("Bu PC'de bir arıza var. Belirtilere bakın. İsterseniz kontrollere tıklayıp kendiniz arayın; \"Nedenini göster\" doğru kontrolü sizin için yapar. LED ve bip anlamları karta göre değişir.", "This PC has a fault. Look at the symptoms. You can click checks to search yourself; \"Show the cause\" runs the right check for you. LED and beep meanings differ by board."))}</p>
        ${this.on3d ? `<p><button type="button" class="primary" data-l="show3d">${pick(l("Bu arızayı 3B sahnede göster", "Show this fault in the 3D scene"))}</button></p>` : ""}
        <h3>${pick(l("Belirtiler", "Symptoms"))}</h3>${symptoms}
        <h3>${pick(l("Kontroller", "Checks"))}</h3><div class="lchecks">${checks}</div>${log}
        ${result}
      </div>`;
  }
}
