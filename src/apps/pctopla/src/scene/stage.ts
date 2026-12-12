// Renderer, camera, lights and the workbench. One stage per page.
import { THREE, M, box, group } from "./kit";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

export interface Stage {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  renderer: THREE.WebGLRenderer;
  /** Replace the object on the workbench. */
  setSubject(o: THREE.Object3D): void;
  /** Called with the part name (userData.part) of the clicked object; a drag does not count as a click. */
  onPick(cb: (part: string) => void): void;
  /** Called every frame with the time in seconds. */
  onFrame(cb: (t: number) => void): void;
  dispose(): void;
}

export function webglAvailable(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Low-detail mode (PLAN §15 v0.23): for weak phones. Kept in localStorage; a new stage reads it. */
export const LOW_KEY = "pctopla.lowDetail";
export function lowDetail(): boolean {
  try {
    return localStorage.getItem(LOW_KEY) === "1";
  } catch {
    return false;
  }
}
export function setLowDetail(on: boolean) {
  try {
    localStorage.setItem(LOW_KEY, on ? "1" : "0");
  } catch {
    /* private mode */
  }
}

export function createStage(host: HTMLElement): Stage {
  const low = lowDetail();
  // Low detail: no anti-aliasing, pixel ratio 1, no shadows, at most about 30 frames a second.
  const renderer = new THREE.WebGLRenderer({ antialias: !low, preserveDrawingBuffer: true });
  renderer.setPixelRatio(low ? 1 : Math.min(devicePixelRatio, 1.75));
  renderer.shadowMap.enabled = !low;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  // The museum page sets --scene-bg (paper tone); the standalone app keeps its dark stage.
  const bgVar = typeof getComputedStyle === "function" ? getComputedStyle(document.documentElement).getPropertyValue("--scene-bg").trim() : "";
  scene.background = new THREE.Color(bgVar || 0x15181c);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(40, 1, 1, 2000);
  camera.position.set(28, 38, 36);

  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(30, 60, 20);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const s = sun.shadow.camera;
  s.left = -40; s.right = 40; s.top = 40; s.bottom = -40;
  scene.add(sun, new THREE.HemisphereLight(0xdfe8ff, 0x2a2018, 0.4));

  // Workbench: desk and antistatic mat.
  const bench = group(box(140, 3, 90, M.desk, 0, -1.5, 0, 0.3), box(60, 0.3, 50, M.mat, 0, 0.15, 0, 0.2));
  scene.add(bench);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0, 0);
  controls.enableDamping = true;
  controls.minDistance = 12;
  controls.maxDistance = 160;
  controls.maxPolarAngle = Math.PI * 0.48;

  let subject: THREE.Object3D | null = null;
  const holder = new THREE.Group();
  holder.position.y = 0.3; // on top of the mat
  scene.add(holder);

  function resize() {
    const w = host.clientWidth || 1;
    const h = host.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  const pickers: ((part: string) => void)[] = [];
  const frames: ((t: number) => void)[] = [];
  const ray = new THREE.Raycaster();
  let down: { x: number; y: number } | null = null;
  const el = renderer.domElement;
  el.addEventListener("pointerdown", (e) => (down = { x: e.clientX, y: e.clientY }));
  el.addEventListener("pointerup", (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return;
    down = null;
    const rect = el.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1), camera);
    for (const hit of ray.intersectObjects(holder.children, true)) {
      let o: THREE.Object3D | null = hit.object;
      while (o && !o.userData.part) o = o.parent;
      if (o) {
        for (const cb of pickers) cb(o.userData.part as string);
        return;
      }
    }
  });

  let raf = 0;
  let last = 0;
  const loop = () => {
    raf = requestAnimationFrame(loop);
    // The opaque timeline covers the entire scene, including on phones.
    if (document.hidden || host.querySelector(":scope > .eras")) return;
    const t = performance.now() / 1000;
    if (low && t - last < 1 / 31) return;
    last = t;
    for (const cb of frames) cb(t);
    controls.update();
    renderer.render(scene, camera);
  };
  loop();

  return {
    scene,
    camera,
    controls,
    renderer,
    setSubject(o) {
      if (subject) holder.remove(subject);
      subject = o;
      holder.add(o);
    },
    onPick(cb) {
      pickers.push(cb);
    },
    onFrame(cb) {
      frames.push(cb);
    },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      renderer.dispose();
    },
  };
}
