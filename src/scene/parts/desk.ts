// Things on the desk around the case: the monitor with a live screen, and its cable.
// Sizes are generic (ASSUMED): a 27" 16:9 monitor (about 60 × 34 cm picture).
import { THREE, M, box, group, mat, tag } from "../kit";

const W = 60, H = 34;
const PX = 768, PY = 432;

export function buildMonitor(): THREE.Group {
  const canvas = document.createElement("canvas");
  canvas.width = PX;
  canvas.height = PY;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  screen.position.set(0, 30, 1.05);
  screen.name = "screen";
  const g = group(
    box(W + 1.6, H + 1.6, 2, mat(0x15171a, 0.5), 0, 30, 0, 0.4),
    box(W - 8, H - 8, 3, mat(0x22252a, 0.6), 0, 30, -2.2, 1),
    box(5, 22, 2, M.alu, 0, 12, -4, 0.6),
    box(26, 1, 18, M.alu, 0, 0.5, -2, 0.5),
    screen,
  );
  g.userData.canvas = canvas;
  g.userData.tex = tex;
  setScreen(g, { kind: "off" });
  return tag(g, "monitor");
}

export type Screen =
  | { kind: "off" }
  | { kind: "nosignal" }
  | { kind: "post"; lines: string[]; hint: string; progress: number };

/** Draw the monitor's picture. */
export function setScreen(mon: THREE.Object3D, s: Screen) {
  const c = mon.userData.canvas as HTMLCanvasElement | undefined;
  const ctx = c?.getContext("2d");
  if (!c || !ctx) return;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, PX, PY);
  if (s.kind === "nosignal") {
    ctx.fillStyle = "#1b3a6b";
    ctx.fillRect(PX / 2 - 170, PY / 2 - 40, 340, 80);
    ctx.fillStyle = "#e8eef8";
    ctx.font = "600 30px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("No signal / Sinyal yok", PX / 2, PY / 2 + 10);
  } else if (s.kind === "post") {
    ctx.fillStyle = "#d8dde3";
    ctx.font = "22px ui-monospace, Menlo, Consolas, monospace";
    ctx.textAlign = "left";
    const n = Math.ceil(s.lines.length * s.progress);
    s.lines.slice(0, n).forEach((t, i) => ctx.fillText(t, 36, 56 + i * 34));
    if (s.progress >= 1) {
      ctx.fillStyle = "#8cc4ff";
      ctx.fillText(s.hint, 36, PY - 36);
    }
  }
  (mon.userData.tex as THREE.CanvasTexture).needsUpdate = true;
}

/** Monitor cable: from the output on the case's back to the monitor's back (scene frame). */
export function monitorCable(from: THREE.Vector3, to: THREE.Vector3): THREE.Mesh {
  const mid = from.clone().lerp(to, 0.5);
  mid.y = 2;
  const curve = new THREE.CatmullRomCurve3([from, from.clone().add(new THREE.Vector3(-4, 0, 0)), mid, to.clone().add(new THREE.Vector3(0, -6, -4)), to], false, "centripetal");
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 60, 0.35, 8, false), mat(0x111111, 0.8));
  m.raycast = () => {};
  m.name = "monitorcable";
  return m;
}
