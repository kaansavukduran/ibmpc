// Small tween system for the install animations: a part floats down into its place, latches close, a lever drops.
// Time in seconds (performance.now() / 1000, the same clock the stage passes to onFrame).
import { THREE } from "./kit";

interface Tw {
  o: THREE.Object3D;
  t0: number;
  dur: number;
  p0: THREE.Vector3;
  p1: THREE.Vector3;
  q0: THREE.Quaternion;
  q1: THREE.Quaternion;
  s0: THREE.Vector3;
  s1: THREE.Vector3;
  done?: () => void;
  /** Extra per-frame callback with the eased progress. */
  tick?: (e: number) => void;
}

const list: Tw[] = [];
const now = () => performance.now() / 1000;
const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

export interface Pose {
  p?: THREE.Vector3;
  r?: THREE.Euler;
  s?: THREE.Vector3;
}

/** Users who ask the system for less motion get short animations (the end pose is the same). */
const SLOW = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches ? 0.15 : 1;

/** Move o from its current pose to `to` over dur seconds, after delay. */
export function tween(o: THREE.Object3D, to: Pose, dur = 0.6, delay = 0, done?: () => void) {
  dur *= SLOW;
  delay *= SLOW;
  for (let i = list.length - 1; i >= 0; i--) if (list[i]!.o === o) list.splice(i, 1);
  list.push({
    o, t0: now() + delay, dur,
    p0: o.position.clone(), p1: to.p?.clone() ?? o.position.clone(),
    q0: o.quaternion.clone(), q1: to.r ? new THREE.Quaternion().setFromEuler(to.r) : o.quaternion.clone(),
    s0: o.scale.clone(), s1: to.s?.clone() ?? o.scale.clone(),
    done,
  });
}

/** Put o at `from` now, then tween back to where it was. */
export function from(o: THREE.Object3D, f: Pose, dur = 0.6, delay = 0, done?: () => void) {
  const to: Pose = { p: o.position.clone(), r: o.rotation.clone(), s: o.scale.clone() };
  if (f.p) o.position.copy(f.p);
  if (f.r) o.rotation.copy(f.r);
  if (f.s) o.scale.copy(f.s);
  tween(o, to, dur, delay, done);
}

/** Advance all tweens; call every frame. */
export function step(t = now()) {
  for (let i = list.length - 1; i >= 0; i--) {
    const w = list[i]!;
    if (t < w.t0) continue;
    const k = Math.min(1, (t - w.t0) / w.dur);
    const e = ease(k);
    w.o.position.lerpVectors(w.p0, w.p1, e);
    w.o.quaternion.slerpQuaternions(w.q0, w.q1, e);
    w.o.scale.lerpVectors(w.s0, w.s1, e);
    w.tick?.(e);
    if (k >= 1) {
      list.splice(i, 1);
      w.done?.();
    }
  }
}

/** Call fn(k) with k going 0 → 1 over dur seconds (for things that are not a pose, such as a growing cable). */
export function run(fn: (k: number) => void, dur = 0.8, delay = 0) {
  const o = new THREE.Object3D();
  fn(0);
  tween(o, {}, dur, delay, () => fn(1));
  list[list.length - 1]!.tick = fn;
}

/** True while any tween runs (tests and the guide can wait for it). */
export const busy = () => list.length > 0;

/** Finish every tween at once (used before a scene rebuild). */
export function finishAll() {
  step(Infinity);
}
