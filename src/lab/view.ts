// Fault lab screen over the 3D scene: symptoms → checks → diagnosis → explanation.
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
  private wrong: string[] = [];
  private solvedCount = 0;
  closed = false;

  constructor(host: HTMLElement, first?: string) {
    this.lab = new Lab(first ?? Math.floor(Math.random() * FAULTS.length));
    this.el = document.createElement("div");
    this.el.className = "lab";
    this.el.tabIndex = 0;
    this.el.setAttribute("role", "dialog");
    this.el.setAttribute("aria-label", pick(l("Arıza laboratuvarı", "Fault lab")));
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
    this.wrong = [];
  }

  private click(e: MouseEvent) {
    const b = (e.target as HTMLElement).closest<HTMLElement>("[data-l]");
    if (!b) return;
    const [kind, arg] = b.dataset.l!.split(":");
    if (kind === "close") return this.close();
    if (kind === "check" && !this.lab.solved) {
      const id = arg as CheckId;
      if (!this.lab.done.includes(id)) this.log.push({ check: id, text: this.lab.check(id) });
    } else if (kind === "diag") {
      const v = this.el.querySelector<HTMLSelectElement>("#lab-diag")!.value;
      if (!v) return;
      if (this.lab.diagnose(v)) this.solvedCount++;
      else if (!this.wrong.includes(v)) this.wrong.push(v);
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
      .map((id) => `<button type="button" data-l="check:${id}" class="${this.lab.done.includes(id) ? "used" : ""}" ${this.lab.solved ? "disabled" : ""}>${esc(pick(CHECKS[id].label))}</button>`)
      .join("");
    const log = this.log.length
      ? `<ol class="llog">${this.log.map((x) => `<li class="${x.check === f.reveal ? "hit" : ""}"><b>${esc(pick(CHECKS[x.check].label))}:</b> ${esc(pick(x.text))}</li>`).join("")}</ol>`
      : `<p class="note">${pick(l("Henüz kontrol yok. Belirtilere bakın ve en olası nedenden başlayın.", "No check yet. Read the symptoms and start with the most likely cause."))}</p>`;
    const opts = FAULTS.map((x) => `<option value="${x.id}" ${this.wrong.includes(x.id) ? "disabled" : ""}>${esc(pick(x.title))}</option>`).join("");
    const result = this.lab.solved
      ? `<div class="okbox"><h3>${pick(l("Doğru tanı", "Correct diagnosis"))}: ${esc(pick(f.title))}</h3>
          <p><b>${pick(l("Onarım", "Fix"))}:</b> ${esc(pick(f.fix))}</p><p><b>${pick(l("Neden", "Why"))}:</b> ${esc(pick(f.why))}</p>
          <p class="note">${pick(l(`Kontrol sayısı: ${this.lab.done.length}. Yanlış tanı: ${this.wrong.length}.`, `Checks used: ${this.lab.done.length}. Wrong diagnoses: ${this.wrong.length}.`))}</p>
          <button type="button" class="primary" data-l="next">${pick(l("Yeni arıza", "New fault"))}</button></div>`
      : `<div class="diag"><label>${pick(l("Tanınız", "Your diagnosis"))}<select id="lab-diag"><option value="">—</option>${opts}</select></label>
          <button type="button" class="primary" data-l="diag">${pick(l("Tanıyı ver", "Give diagnosis"))}</button>
          ${this.wrong.length ? `<p class="bad">${pick(l("Bu tanı belirtilerle veya kontrollerle uyuşmuyor. Bir kontrol daha yapın.", "This diagnosis does not match the symptoms or checks. Run one more check."))}</p>` : ""}</div>`;
    this.el.innerHTML = `<button class="bios-x" data-l="close" type="button" aria-label="${pick(l("Kapat", "Close"))}">×</button>
      <div class="lab-in">
        <h2>${pick(l("Arıza laboratuvarı", "Fault lab"))} <span class="tag">${pick(l(`çözülen: ${this.solvedCount}`, `solved: ${this.solvedCount}`))}</span></h2>
        <p class="note">${pick(l("Bu PC'de gizli bir arıza var. Belirtileri okuyun, kontrol yapın, sonra tanı verin. LED ve bip anlamları karta göre değişir; kartın kılavuzuna bakın.", "This PC has a hidden fault. Read the symptoms, run checks, then give a diagnosis. LED and beep meanings differ by board; see the board's manual."))}</p>
        <h3>${pick(l("Belirtiler", "Symptoms"))}</h3>${symptoms}
        <h3>${pick(l("Kontroller", "Checks"))}</h3><div class="lchecks">${checks}</div>${log}
        ${result}
      </div>`;
  }
}
