// CRT tube: the emulator canvas drawn through a curved glass with scanlines, phosphor glow
// and the classic power-off collapse (picture -> line -> dot -> dark).
import * as THREE from "three";

const vert = /* glsl */ `
varying vec2 vUv;
varying vec3 vN;
varying vec3 vView;
void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vN = normalize(mat3(modelMatrix) * normal);
  vView = normalize(cameraPosition - wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const frag = /* glsl */ `
uniform sampler2D map;
uniform float uHasMap;
uniform vec2 uSize;      // emulator picture size in pixels
uniform float uSx;       // horizontal picture scale (collapse)
uniform float uSy;       // vertical picture scale (collapse)
uniform float uBright;   // beam brightness
uniform float uTime;
varying vec2 vUv;
varying vec3 vN;
varying vec3 vView;

vec2 barrel(vec2 uv) {
  vec2 c = uv * 2.0 - 1.0;
  c *= 1.0 + 0.03 * dot(c, c);
  return c * 0.5 + 0.5;
}

void main() {
  vec2 uv = barrel(vUv);
  // the raster is a little smaller than the glass, as on a real tube
  vec2 r = (uv - 0.5) / vec2(0.88 * uSx, 0.86 * uSy) + 0.5;
  float inside = step(0.0, r.x) * step(r.x, 1.0) * step(0.0, r.y) * step(r.y, 1.0);
  vec3 pic = uHasMap > 0.5 ? texture2D(map, vec2(r.x, r.y)).rgb : vec3(0.0);
  // scanlines follow the emulator's own line count
  float lines = max(uSize.y, 200.0);
  float scan = 0.78 + 0.22 * sin(r.y * lines * 3.14159 * 2.0);
  pic *= scan * 1.3;
  // soft edges of the raster
  vec2 e = smoothstep(vec2(0.0), vec2(0.012), r) * smoothstep(vec2(0.0), vec2(0.012), 1.0 - r);
  pic *= e.x * e.y * inside;
  // collapse: a line and a dot burn brighter
  float squeeze = (1.0 - uSy) * 2.0 + (1.0 - uSx);
  pic *= uBright * (1.0 + squeeze * 2.5);
  // phosphor glass: dark green-grey, vignette, faint glare from the room
  vec2 c = uv * 2.0 - 1.0;
  float vig = 1.0 - 0.35 * dot(c, c);
  vec3 glass = vec3(0.035, 0.045, 0.042) * vig;
  float fres = pow(1.0 - max(dot(normalize(vN), normalize(vView)), 0.0), 3.0);
  float glare = smoothstep(0.55, 0.0, length(vUv - vec2(0.25, 0.78))) * 0.06;
  vec3 col = glass + pic * vig + vec3(glare + fres * 0.08);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

export function makeCrtMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      map: { value: null },
      uHasMap: { value: 0 },
      uSize: { value: new THREE.Vector2(720, 400) },
      uSx: { value: 0.0 },
      uSy: { value: 0.0 },
      uBright: { value: 0 },
      uTime: { value: 0 },
    },
    vertexShader: vert,
    fragmentShader: frag,
  });
}

/** Curved glass: a subdivided plane bulged toward the viewer. */
export function makeCrtGeometry(w, h, bulge) {
  const g = new THREE.PlaneGeometry(w, h, 32, 24);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / (w / 2), y = p.getY(i) / (h / 2);
    p.setZ(i, bulge * (1 - 0.5 * x * x) * (1 - 0.5 * y * y) - bulge * 0.25);
  }
  g.computeVertexNormals();
  return g;
}

/**
 * Beam state follows the power with calm timing:
 * on  -> warm-up (dot grows to line, line opens to picture)
 * off -> picture squeezes to a line, the line to a dot, the dot fades.
 */
export class Beam {
  constructor(material) {
    this.m = material;
    this.on = false;
    this.t = 0; // seconds since last change
  }
  set(on) {
    if (on !== this.on) { this.on = on; this.t = 0; if (on) this.wasOn = true; }
  }
  update(dt) {
    this.t += dt;
    const u = this.m.uniforms;
    const t = this.t;
    const ease = (x) => 1 - Math.pow(1 - Math.min(Math.max(x, 0), 1), 3);
    if (this.on) {
      u.uBright.value = ease(t / 1.2);
      u.uSx.value = 0.004 + 0.996 * ease(t / 0.35);
      u.uSy.value = 0.004 + 0.996 * ease((t - 0.3) / 0.5);
    } else {
      u.uSy.value = Math.max(0.004, 1 - ease(t / 0.18));
      u.uSx.value = Math.max(0.004, 1 - ease((t - 0.18) / 0.25));
      u.uBright.value = this.wasOn ? Math.max(0, 1 - ease((t - 0.4) / 1.2)) : 0;
    }
    u.uTime.value += dt;
  }
}
