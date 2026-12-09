// Course screen over the 3D scene: lesson list with progress → lesson (goal, steps, real-life note, question, practice).
import { pick } from "../i18n";
import type { L } from "../data/schema";
import { CHAPTERS, LESSONS, loadProgress, saveProgress, type Action } from "./lessons";

const l = (tr: string, en: string): L => ({ tr, en });
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const store = () => (typeof localStorage === "undefined" ? undefined : localStorage);

const ACTION_LABEL: Record<Exclude<Action, "none">, L> = {
  guide: l("Rehberli toplamada dene", "Try it in the guided build"),
  bios: l("BIOS'ta dene", "Try it in the BIOS"),
  bench: l("Benchmark'ta dene", "Try it in the benchmark"),
  lab: l("Arıza laboratuvarında dene", "Try it in the fault lab"),
};

export class CourseView {
  private el: HTMLDivElement;
  private done = loadProgress(store());
  private open: number | null = null;
  closed = false;

  constructor(host: HTMLElement, private onAction: (a: string) => void) {
    this.el = document.createElement("div");
    this.el.className = "course";
    this.el.tabIndex = 0;
    this.el.setAttribute("role", "dialog");
    this.el.setAttribute("aria-label", pick(l("Kurs", "Course")));
    this.el.addEventListener("click", (e) => this.click(e));
    this.el.addEventListener("keydown", (e) => e.key === "Escape" && (this.open === null ? this.close() : ((this.open = null), this.render())));
    host.append(this.el);
    this.render();
    this.el.focus();
  }

  /** Opening a lesson marks it as seen: there is no test. */
  private openLesson(i: number) {
    this.open = i;
    this.done.add(LESSONS[i]!.id);
    saveProgress(store(), this.done);
  }

  close() {
    this.closed = true;
    this.el.remove();
  }

  private click(e: MouseEvent) {
    const b = (e.target as HTMLElement).closest<HTMLElement>("[data-c]");
    if (!b) return;
    const [k, arg] = b.dataset.c!.split(":");
    if (k === "close") return this.close();
    if (k === "open") this.openLesson(Number(arg));
    else if (k === "back") this.open = null;
    else if (k === "next" && this.open !== null) this.openLesson((this.open + 1) % LESSONS.length);
    else if (k === "act" || k === "show") {
      this.close();
      return this.onAction(k === "show" ? `show:${arg}` : (arg as string));
    }
    this.render();
    if (!this.el.contains(document.activeElement)) this.el.focus({ preventScroll: true });
  }

  private render() {
    const head = `<button class="bios-x" data-c="close" type="button" aria-label="${pick(l("Kapat", "Close"))}">×</button>`;
    if (this.open === null) {
      const chapters = Object.entries(CHAPTERS)
        .map(([n, title]) => {
          const ls = LESSONS.map((x, i) => [x, i] as const).filter(([x]) => x.chapter === Number(n));
          return `<section class="chap"><h3>${n}. ${esc(pick(title))}</h3><ol>${ls
            .map(([x, i]) => `<li><button type="button" data-c="open:${i}" class="lesson ${this.done.has(x.id) ? "done" : ""}">${this.done.has(x.id) ? "✓ " : ""}${esc(pick(x.title))}</button></li>`)
            .join("")}</ol></section>`;
        })
        .join("");
      this.el.innerHTML = `${head}<div class="course-in"><h2>${pick(l("Kurs", "Course"))} <span class="tag">${this.done.size} / ${LESSONS.length}</span></h2>
        <p class="note">${pick(l("Her ders: hedef, adımlar, gerçekte nasıl olduğu, 3B gösterim ve uygulamada deneme. Sınav yok. Açtığın dersler ✓ ile işaretlenir.", "Each lesson: goal, steps, how it is in real life, a 3D view and a try in the app. No test. Lessons you open get a ✓."))}</p>${chapters}</div>`;
      return;
    }
    const ls = LESSONS[this.open]!;
    const show = ls.show ? `<button type="button" class="primary" data-c="show:${ls.show}">${pick(l("3B'de göster", "Show in 3D"))}</button>` : "";
    this.el.innerHTML = `${head}<div class="course-in">
      <p><button type="button" data-c="back">← ${pick(l("Ders listesi", "Lesson list"))}</button></p>
      <h2>${ls.chapter}. ${esc(pick(CHAPTERS[ls.chapter]!))}: ${esc(pick(ls.title))}</h2>
      <p><b>${pick(l("Hedef", "Goal"))}:</b> ${esc(pick(ls.goal))}</p>
      <ol class="steps">${ls.steps.map((s) => `<li>${esc(pick(s))}</li>`).join("")}</ol>
      <p class="real"><b>${pick(l("Gerçekte", "In real life"))}:</b> ${esc(pick(ls.real))}</p>
      <div class="row">${show}${ls.action !== "none" ? `<button type="button" data-c="act:${ls.action}">${esc(pick(ACTION_LABEL[ls.action]))}</button>` : ""}<button type="button" data-c="next">${pick(l("Sonraki ders", "Next lesson"))} →</button></div>
    </div>`;
  }
}
