// Cutaway teaching models in centimetres. Each part owns its moving children so the
// assembly transform stays independent of the mechanism's instantaneous pose.
import * as THREE from "three";

export const TAU = 2 * Math.PI;
export const bronze = 0xc98b43, brass = 0xeaba62, iron = 0x576064, wood = 0x824628, ink = 0x29231e;
export function group(...children) {
  const g = new THREE.Group();
  if (children.length) g.add(...children);
  return g;
}
export function solid(geometry, color, x, y, z) {
  const m = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
    color, roughness: color === wood ? 0.75 : 0.39, metalness: color === wood ? 0 : 0.56,
  }));
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}
export const box = (w,h,d,c,x=0,y=0,z=0) => solid(new THREE.BoxGeometry(w,h,d),c,x,y,z);
export const cylinder = (r,h,c,x=0,y=0,z=0) => solid(new THREE.CylinderGeometry(r,r,h,48),c,x,y,z);

// Straight-sided tooth profile with clearance at the root. Phase is measured in tooth pitches.
export function gear(teeth, module, y, phase = 0, color = brass) {
  const pitch = teeth * module / 2;
  const outline = new THREE.Shape();
  for (let i = 0; i < teeth; i++) {
    for (const [f, depth] of [[-0.34,-1.12],[-0.12,0.86],[0.12,0.86],[0.34,-1.12]]) {
      const a = TAU * (i + phase + f) / teeth, r = pitch + depth * module;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (!i && f === -0.34) outline.moveTo(x,z);
      else outline.lineTo(x,z);
    }
  }
  outline.closePath();
  for (let i = 0; i < 6; i++) {
    const a = TAU * i / 6, hole = new THREE.Path();
    hole.absarc(Math.cos(a)*pitch*0.62, Math.sin(a)*pitch*0.62, pitch*0.19, 0, TAU, true);
    outline.holes.push(hole);
  }
  const geo = new THREE.ExtrudeGeometry(outline, { depth: 0.32, bevelEnabled: false, curveSegments: 6 });
  geo.rotateX(-Math.PI / 2);
  return solid(geo, color, 0, y, 0);
}

// Fabrication notes refer to the classroom replica, never to an original artefact.
export function replica(lang, joins, connects, stock, steps, check) {
  const en = lang === "en";
  return { mode: "diy", joins, connects, materials: [stock], steps, check,
    source: { where: [en ? "Stationery and model shops for the classroom replica" : "Maket malzemeleri için kırtasiye ve hobi mağazaları"] },
    tools: [en ? "Ruler and pencil" : "Cetvel ve kalem", en ? "Cutting mat and craft knife" : "Kesim altlığı ve maket bıçağı"],
    safety: en ? "An adult should cut the parts on a mat." : "Kesim işini bir yetişkin altlık üzerinde yapsın." };
}

// Bilingual part sheets for the workbench. 'build' keeps the joint transform
// inside the outer group moved by both disassembly viewers.
export function workbench(lang, title, stock) {
  const parts = [], joints = {};
  function add(id, name, plain, mass, color, explode, stage, connects, steps, check, build) {
    parts.push({ id, name, plain, group:title, mass, color, explode, stage, order:parts.length,
      make:replica(lang, steps.at(-1), connects, stock, steps, check),
      build() {
        joints[id] = build();
        return group(joints[id]);
      },
    });
  }
  return { parts, joints, add };
}
