// "Parts up close" screen: a part in 3D with numbered markers, an exploded view and a "working" animation.
// Teaching only: nothing is scored.
import { pick } from "../i18n";
import type { L } from "../data/schema";
import { THREE } from "../scene/kit";
import { createStage, webglAvailable, type Stage } from "../scene/stage";
import { MODELS, type Built, type PartModel } from "./models";

const l = (tr: string, en: string): L => ({ tr, en });
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const SEL = new THREE.Color(0x2f7bff);

export class ExploreView {
  private el: HTMLDivElement;
  private host: HTMLDivElement;
  private marks: HTMLDivElement;
  private info: HTMLDivElement;
  private stage: Stage | null = null;
  private model!: PartModel;
  private b!: Built;
  private base = new Map<string, THREE.Vector3>();
  private sel: string | null = null;
  private explodeTo = 0;
  private k = 0;
  private working = false;
  private wk = 0;
  private dots: { flow: number; mesh: THREE.Mesh; phase: number }[] = [];
  private dotGroup = new THREE.Group();
  private last = 0;
  closed = false;

  constructor(parent: HTMLElement, first = "ssd") {
    this.el = document.createElement("div");
    this.el.className = "explore";
    this.el.tabIndex = 0;
    this.el.setAttribute("role", "dialog");
    this.el.setAttribute("aria-label", pick(l("Parçaları yakından tanı", "Parts up close")));
    this.el.innerHTML = `<button class="bios-x" data-x="close" type="button" aria-label="${pick(l("Kapat", "Close"))}">×</button>
      <nav class="xtabs">${MODELS.map((m) => `<button type="button" data-x="part:${m.id}">${esc(pick(m.title))}</button>`).join("")}</nav>
      <div class="xmain"><div class="x3d"><div class="xmarks"></div></div><div class="xinfo" aria-live="polite"></div></div>`;
    this.host = this.el.querySelector(".x3d")!;
    this.marks = this.el.querySelector(".xmarks")!;
    this.info = this.el.querySelector(".xinfo")!;
    this.el.addEventListener("click", (e) => this.click(e));
    this.el.addEventListener("keydown", (e) => e.key === "Escape" && this.close());
    parent.append(this.el);
    if (!webglAvailable()) {
      this.info.textContent = pick(l("Bu tarayıcıda 3B çizim yok.", "This browser cannot draw 3D."));
      return;
    }
    this.stage = createStage(this.host);
    this.stage.controls.minDistance = 2;
    this.stage.onPick((id) => this.select(id));
    this.stage.onFrame((t) => this.frame(t));
    this.stage.scene.add(this.dotGroup);
    this.show(first);
    this.el.focus();
  }

  close() {
    this.closed = true;
    this.stage?.dispose();
    this.el.remove();
  }

  private show(id: string) {
    this.model = MODELS.find((m) => m.id === id) ?? MODELS[0]!;
    this.b = this.model.build();
    this.base.clear();
    for (const c of this.b.comps) this.base.set(c.id, c.obj.position.clone());
    this.sel = null;
    this.k = this.explodeTo = this.wk = 0;
    this.stage!.setSubject(this.b.root);
    this.fit();
    this.makeDots();
    this.marks.innerHTML = this.b.comps.map((c, i) => `<button type="button" class="xmark" data-x="sel:${c.id}" title="${esc(pick(c.label))}">${i + 1}</button>`).join("");
    for (const b of this.el.querySelectorAll<HTMLElement>(".xtabs button")) b.classList.toggle("on", b.dataset.x === "part:" + this.model.id);
    this.renderInfo();
  }

  /** Frame the whole part: keep the model's view direction, set the distance from its size. */
  private fit() {
    const cam = this.stage!.camera;
    const sphere = new THREE.Box3().setFromObject(this.b.root).getBoundingSphere(new THREE.Sphere());
    const center = sphere.center.clone();
    center.y += 0.3; // the stage lifts the subject onto the mat
    const dir = this.b.camera.clone().sub(this.b.target).normalize();
    const vfov = THREE.MathUtils.degToRad(cam.fov) / 2;
    const hfov = Math.atan(Math.tan(vfov) * Math.max(0.5, cam.aspect));
    const dist = (sphere.radius * 1.08) / Math.sin(Math.min(vfov, hfov));
    cam.position.copy(center).addScaledVector(dir, dist);
    this.stage!.controls.target.copy(center);
    this.stage!.controls.maxDistance = Math.max(this.stage!.controls.maxDistance, dist * 2.5);
  }

  private makeDots() {
    this.dotGroup.clear();
    this.dots = [];
    const holderY = 0.3; // the stage lifts the subject onto the mat
    this.dotGroup.position.y = holderY;
    const r = Math.max(0.06, this.b.camera.length() / 120);
    this.b.flows.forEach((f, fi) => {
      const m = new THREE.MeshBasicMaterial({ color: f.color });
      for (let i = 0; i < 7; i++) {
        const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), m);
        mesh.visible = false;
        this.dotGroup.add(mesh);
        this.dots.push({ flow: fi, mesh, phase: i / 7 });
      }
    });
  }

  private select(id: string) {
    this.sel = this.sel === id ? null : id;
    for (const c of this.b.comps) {
      c.obj.traverse((m) => {
        if (!(m instanceof THREE.Mesh)) return;
        const mm = m.material as THREE.MeshStandardMaterial;
        if (!mm.emissive) return;
        if (m.userData.e0 === undefined) m.userData.e0 = [mm.emissive.getHex(), mm.emissiveIntensity];
        const on = c.id === this.sel;
        m.userData.selected = on;
        if (on) (mm.emissive.copy(SEL), (mm.emissiveIntensity = 0.7));
        else (mm.emissive.setHex(m.userData.e0[0]), (mm.emissiveIntensity = m.userData.e0[1]));
      });
    }
    this.renderInfo();
  }

  private click(e: MouseEvent) {
    const a = (e.target as HTMLElement).closest<HTMLElement>("[data-x]")?.dataset.x;
    if (!a) return;
    const [k, arg] = a.split(":");
    if (k === "close") return this.close();
    if (k === "part") this.show(arg!);
    else if (k === "sel") this.select(arg!);
    else if (k === "explode") {
      this.explodeTo = this.explodeTo ? 0 : 1;
      if (this.explodeTo) this.working = false;
      this.renderInfo();
    } else if (k === "work") {
      this.working = !this.working;
      if (this.working) this.explodeTo = 0;
      this.renderInfo();
    } else if (k === "spin") {
      this.stage!.controls.autoRotate = !this.stage!.controls.autoRotate;
      this.renderInfo();
    }
  }

  private frame(t: number) {
    const dt = Math.min(0.05, this.last ? t - this.last : 0);
    this.last = t;
    // Exploded view: ease towards the target.
    this.k += (this.explodeTo - this.k) * Math.min(1, dt * 5);
    const e = this.k * this.k * (3 - 2 * this.k);
    for (const c of this.b.comps) c.obj.position.copy(this.base.get(c.id)!).addScaledVector(c.explode, e);
    // Working: fans turn, chips glow, flows run.
    this.wk += ((this.working ? 1 : 0) - this.wk) * Math.min(1, dt * 2.5);
    for (const s of this.b.spinners) s.rotation.y += dt * 14 * this.wk;
    this.b.tick?.(t, this.wk);
    for (const g of this.b.glows) {
      if (g.userData.selected) continue;
      const mm = g.material as THREE.MeshStandardMaterial;
      mm.emissiveIntensity = this.working ? 0.35 + 0.25 * Math.sin(t * 3 + g.position.x) : 0;
    }
    const showFlow = this.working && this.k < 0.05;
    for (const d of this.dots) {
      d.mesh.visible = showFlow;
      if (!showFlow) continue;
      const path = this.b.flows[d.flow]!.path;
      const u = (t * 0.35 + d.phase) % 1;
      d.mesh.position.copy(along(path, u));
    }
    this.placeMarks();
  }

  private placeMarks() {
    const cam = this.stage!.camera;
    const w = this.host.clientWidth;
    const h = this.host.clientHeight;
    const btns = this.marks.children;
    const e = this.k * this.k * (3 - 2 * this.k);
    this.b.comps.forEach((c, i) => {
      const p = c.anchor.clone().addScaledVector(c.explode, e);
      p.y += 0.3;
      p.project(cam);
      const el = btns[i] as HTMLElement | undefined;
      if (!el) return;
      const vis = p.z < 1 && Math.abs(p.x) < 1.05 && Math.abs(p.y) < 1.05;
      el.style.display = vis ? "" : "none";
      el.style.transform = `translate(${((p.x + 1) / 2) * w - 12}px, ${((1 - p.y) / 2) * h - 12}px)`;
      el.classList.toggle("on", c.id === this.sel);
    });
  }

  private renderInfo() {
    const m = this.model;
    const c = this.b.comps.find((x) => x.id === this.sel);
    const list = this.b.comps.map((x, i) => `<li><button type="button" data-x="sel:${x.id}" class="${x.id === this.sel ? "on" : ""}"><b>${i + 1}</b> ${esc(pick(x.label))}</button></li>`).join("");
    const flows = this.working ? `<ul class="xflows">${this.b.flows.map((f) => `<li><i style="background:#${f.color.toString(16).padStart(6, "0")}"></i>${esc(pick(f.label))}</li>`).join("")}</ul>` : "";
    this.info.innerHTML = `<h2>${esc(pick(m.title))}</h2><p>${esc(pick(m.intro))}</p>
      <p class="xwhere"><b>${pick(l("Bilgisayarda", "In the PC"))}:</b> ${esc(pick(m.where))}</p>
      <div class="xbtns">
        <button type="button" data-x="explode" class="${this.explodeTo ? "on" : ""}">${this.explodeTo ? pick(l("Birleştir", "Put together")) : pick(l("Parçalarına ayır", "Take apart"))}</button>
        <button type="button" data-x="work" class="${this.working ? "on" : ""}">${this.working ? pick(l("Durdur", "Stop")) : pick(l("Çalışırken göster", "Show it working"))}</button>
        <button type="button" data-x="spin" class="${this.stage?.controls.autoRotate ? "on" : ""}">${pick(l("Döndür", "Turn"))}</button>
      </div>${flows}
      ${c ? `<div class="xsel"><h3>${esc(pick(c.label))}</h3><p>${esc(pick(c.text))}</p></div>` : `<p class="note">${pick(l("Bir numaraya veya parçanın bir bölümüne tıklayın. Sürükleyerek çevirin, tekerlekle yaklaşın.", "Click a number or a part of the model. Drag to turn, wheel to zoom."))}</p>`}
      <ol class="xlist">${list}</ol>`;
  }
}

/** Point at fraction u (0–1) along a polyline, by length. */
export function along(path: THREE.Vector3[], u: number): THREE.Vector3 {
  const seg: number[] = [];
  let total = 0;
  for (let i = 1; i < path.length; i++) {
    const d = path[i]!.distanceTo(path[i - 1]!);
    seg.push(d);
    total += d;
  }
  let s = u * total;
  for (let i = 0; i < seg.length; i++) {
    if (s <= seg[i]! || i === seg.length - 1) return path[i]!.clone().lerp(path[i + 1]!, seg[i]! ? Math.min(1, s / seg[i]!) : 0);
    s -= seg[i]!;
  }
  return path[0]!.clone();
}
