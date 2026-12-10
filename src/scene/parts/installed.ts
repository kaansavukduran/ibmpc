// Parts that the guided assembly installs on the board, and the green target highlight.
// Board group frame: x along u (rear → front), z along v (top → bottom), y up; cm. Sizes are generic (ASSUMED)
// except where a record gives them (card length from the user's input).
import { THREE, M, box, cyl, group, mat, tag } from "../kit";
import type { BoardLayout } from "./board-layout";
import { centre, PCB_T } from "./motherboard";
import type { Install } from "../../assembly/guide";
import type { CoolerKind } from "../../data/classes";
import { from, tween } from "../anim";

export interface InstallOpts {
  cooler: CoolerKind;
  /** Card length in mm. */
  gpuLenMm: number;
}

const ramPcb = mat(0x1f5a3a, 0.55);
const ramSpreader = mat(0x2b2f36, 0.4, 0.6);
const gpuShroud = mat(0x26292e, 0.45, 0.3);
const fanBlade = mat(0x111214, 0.6);
const paste = mat(0x9aa0a6, 0.3, 0.2);
const plug = mat(0x161616, 0.7);
const cable = mat(0xe0c040, 0.6);

function fan(r: number, t: number) {
  const g = group(cyl(r, t, mat(0x202226, 0.6), 32), cyl(r * 0.3, t * 1.05, M.black, 24));
  for (let i = 0; i < 7; i++) {
    const b = box(r * 0.62, t * 0.3, r * 0.22, fanBlade, r * 0.55, 0, 0, 0.01);
    const pivot = new THREE.Group();
    pivot.rotation.y = (i / 7) * Math.PI * 2;
    pivot.add(b);
    g.add(pivot);
  }
  return g;
}

export function buildPart(inst: Install, L: BoardLayout, o: InstallOpts): THREE.Object3D {
  const r = L.rects.find((x) => x.id === inst.at);
  if (!r) throw new Error("unknown board feature " + inst.at);
  const c = centre(L, r);
  const y0 = PCB_T + c.h;
  let obj: THREE.Object3D;
  switch (inst.part) {
    case "cpu":
      // 4 × 4 cm package: green substrate and steel heat spreader.
      obj = group(box(3.8, 0.12, 3.8, M.pcbGreen, 0, 0.06, 0, 0.02), box(3.2, 0.3, 3.2, M.steel, 0, 0.27, 0, 0.08));
      obj.position.set(c.x, PCB_T + 0.12, c.z);
      // Load lever: hinged at one end; it starts raised and drops after the CPU lands (see animateIn).
      {
        const lever = new THREE.Group();
        lever.name = "lever";
        lever.position.set(c.w / 2 + 0.2, -0.04, c.d * 0.45);
        lever.add(box(0.14, 0.14, c.d * 0.9, M.steel, 0, 0, -c.d * 0.45, 0.03), box(0.14, 0.14, 0.7, M.steel, 0.3, 0, -c.d * 0.9, 0.03));
        obj.add(lever);
      }
      break;
    case "ram": {
      // Module standing in the slot: 13.3 cm long (z), 3.1 cm tall, with a heat spreader.
      const h = 3.1;
      obj = group(box(0.1, h, 13.3, ramPcb, 0, h / 2, 0, 0.02), box(0.34, h * 0.9, 13.1, ramSpreader, 0, h * 0.55, 0, 0.05));
      obj.position.set(c.x, y0 - 0.5, c.z);
      // Slot latches at both ends: open (tilted out) until the module is in, then they snap shut.
      for (const sgn of [-1, 1]) {
        const latch = new THREE.Group();
        latch.name = "latch";
        latch.userData.sgn = sgn;
        latch.position.set(0, 0, sgn * 6.9);
        latch.add(box(0.5, 1.3, 0.35, mat(0xe8e8e4, 0.55), 0, 0.65, sgn * 0.1, 0.05));
        obj.add(latch);
      }
      break;
    }
    case "ssd":
      // M.2 2280: 8 × 2.2 cm.
      obj = group(box(8, 0.08, 2.2, M.pcbGreen, 0, 0.04, 0, 0.01), box(2.2, 0.12, 1.6, M.chip, -1.5, 0.12, 0, 0.02), box(2.2, 0.12, 1.6, M.chip, 1.5, 0.12, 0, 0.02));
      obj.position.set(c.x, PCB_T + 0.25, c.z);
      break;
    case "paste":
      obj = cyl(0.45, 0.08, paste, 20);
      obj.position.set(c.x, PCB_T + 0.6, c.z);
      break;
    case "cooler":
      obj = cooler(o.cooler);
      obj.position.set(c.x, PCB_T + 0.6, c.z);
      break;
    case "fanplug":
      obj = group(box(c.w * 0.9, 0.5, c.d * 0.9, plug, 0, 0.25, 0, 0.03), box(0.2, 0.2, 3, cable, 0, 0.6, -1.5, 0.05));
      obj.position.set(c.x, y0, c.z);
      break;
    case "epsplug":
    case "atxplug":
      obj = group(box(c.w * 1.05, 1.2, c.d * 1.02, plug, 0, 0.6, 0, 0.06), box(c.w * 0.8, 0.5, c.d * 0.9, mat(0x222222, 0.8), 0, 1.45, 0, 0.1));
      obj.position.set(c.x, y0 - 0.3, c.z);
      break;
    case "fpplug":
      obj = box(c.w, 0.6, c.d * 1.1, mat(0x3a3a3a, 0.7), 0, 0.3, 0, 0.03);
      obj.position.set(c.x, y0, c.z);
      break;
    case "gpu": {
      // The card stands on the slot: length along x from the slot's rear end, 11.5 cm tall, shroud below (+z).
      const len = o.gpuLenMm / 10;
      const H = 11.5;
      const g = group(
        box(len, H, 0.16, M.pcbGreen, len / 2, H / 2, 0, 0.02),
        box(len - 1, H - 1, 4, gpuShroud, len / 2 + 0.3, H / 2 + 0.3, 2.1, 0.4),
        box(0.12, H + 1, 2.2, M.steel, -0.06, H / 2 + 0.5, 1.1, 0.02), // bracket
      );
      const sock = box(2.4, 0.7, 1.2, plug, len * 0.78, H + 0.3, 1.6, 0.05);
      sock.name = "gpupower";
      g.add(sock);
      const n = len > 28 ? 3 : 2;
      for (let i = 0; i < n; i++) {
        const f = fan(Math.min(4.6, (len - 2) / (2 * n)), 0.4);
        f.rotation.x = Math.PI / 2;
        f.position.set(1.5 + ((len - 2) / n) * (i + 0.5), H / 2 + 0.3, 4.15);
        g.add(f);
      }
      g.position.set(c.x - c.w / 2, y0 - 0.5, c.z);
      obj = g;
      break;
    }
    default:
      obj = new THREE.Group(); // case parts are built by case.ts
  }
  // Clicking an installed part counts as clicking the board feature under it.
  return tag(obj, inst.at, { installed: inst.part });
}

function cooler(k: CoolerKind): THREE.Object3D {
  const fin = M.alu;
  switch (k) {
    case "stock":
      return group(cyl(4.2, 1.6, fin, 32, 0, 0.8, 0), fan(4, 1.6).translateY(2.4));
    case "low-profile":
      return group(box(9, 2.8, 9, fin, 0, 1.4, 0, 0.1), fan(4.4, 1.5).translateY(3.6));
    case "tower":
    case "dual-tower": {
      const dual = k === "dual-tower";
      const g = group(box(4, 0.8, 4, M.copper, 0, 0.4, 0, 0.1));
      for (const zz of dual ? [-3, 3] : [0]) {
        const stack = group();
        for (let i = 0; i < 24; i++) stack.add(box(12, 0.06, dual ? 5 : 6, fin, 0, 3 + i * 0.5, zz, 0.01));
        g.add(stack);
      }
      const f = fan(5.8, 2.5);
      f.rotation.x = Math.PI / 2;
      f.position.set(0, 9, dual ? 0 : 4.3);
      g.add(f);
      return g;
    }
    default:
      // AIO pump block with two tubes.
      return group(cyl(3.4, 3.2, M.black, 32, 0, 1.6, 0), cyl(2.6, 0.1, mat(0x5d6cff, 0.3, 0, { emissive: 0x2233aa, emissiveIntensity: 0.6 }), 32, 0, 3.25, 0), cyl(0.5, 6, M.rubber, 12, -1.2, 5, 2.6), cyl(0.5, 6, M.rubber, 12, 1.2, 5, 2.6));
  }
}

/** Install animation: the part floats down into place; levers and latches close after it lands. */
export function animateIn(obj: THREE.Object3D, part: Install["part"]) {
  const p = obj.position.clone();
  obj.userData.home = p.clone();
  const up = (dy: number) => p.clone().add(new THREE.Vector3(0, dy, 0));
  switch (part) {
    case "cpu": {
      from(obj, { p: up(5) }, 0.7);
      const lever = obj.getObjectByName("lever");
      if (lever) from(lever, { r: new THREE.Euler(-1.45, 0, 0) }, 0.5, 0.9);
      break;
    }
    case "ram":
      from(obj, { p: up(7) }, 0.8);
      for (const l of obj.children.filter((c) => c.name === "latch")) from(l, { r: new THREE.Euler(l.userData.sgn * 0.7, 0, 0) }, 0.25, 0.85);
      break;
    case "ssd": {
      // M.2 goes into the slot at about 30 degrees (connector end first), then is pressed flat and screwed.
      const angled = new THREE.Euler(0, 0, 0.52);
      const inSlot = up(2.0);
      obj.position.copy(inSlot).add(new THREE.Vector3(-2.5, 1.4, 0));
      obj.rotation.copy(angled);
      tween(obj, { p: inSlot }, 0.5, 0, () => tween(obj, { p, r: new THREE.Euler(0, 0, 0) }, 0.45, 0.15));
      break;
    }
    case "paste":
      from(obj, { s: new THREE.Vector3(0.01, 0.01, 0.01) }, 0.5);
      break;
    case "cooler":
      from(obj, { p: up(10) }, 0.9);
      break;
    case "gpu":
      from(obj, { p: up(12) }, 0.9);
      break;
    default:
      from(obj, { p: up(3) }, 0.45);
  }
}

/** Removal animation: the part lifts away, then done() takes it out of the scene. */
export function animateOut(obj: THREE.Object3D, done: () => void) {
  tween(obj, { p: obj.position.clone().add(new THREE.Vector3(0, 8, 0)), s: new THREE.Vector3(0.6, 0.6, 0.6) }, 0.5, 0, done);
}

const hlMat = new THREE.MeshBasicMaterial({ color: 0x3ddc84, transparent: true, opacity: 0.35, depthWrite: false });

/** Translucent green boxes over the board features to click. They do not catch clicks. */
export function buildHighlight(L: BoardLayout, ids: string[]): THREE.Group {
  const g = new THREE.Group();
  for (const id of ids) {
    const r = L.rects.find((x) => x.id === id);
    if (!r) continue;
    const c = centre(L, r);
    const m = new THREE.Mesh(new THREE.BoxGeometry(c.w + 0.4, c.h + 0.6, c.d + 0.4), hlMat);
    m.position.set(c.x, PCB_T + (c.h + 0.6) / 2, c.z);
    m.raycast = () => {};
    g.add(m);
  }
  return g;
}

/** Pulse the highlight; call every frame. */
export function pulseHighlight(t: number) {
  hlMat.opacity = 0.18 + 0.22 * (0.5 + 0.5 * Math.sin(t * 4));
}
