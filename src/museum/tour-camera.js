import { Box3, Vector3, MathUtils } from "three";

// Use the strip between the toolbar and the tour card as the viewfinder.
export function tourViewport(camera, canvas, active) {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!active) {
    camera.clearViewOffset();
    return;
  }
  const top = document.querySelector(".bar").getBoundingClientRect().bottom;
  const bottom = document.querySelector("#tour").getBoundingClientRect().top;
  camera.setViewOffset(w,h,0,(h-top-bottom)/2,w,h);
}

// Frame the whole path once, including the lift. Never target a transient
// position sampled during removal or a part the learner has already left.
export function partView(camera, obj, positions, heading, minDistance) {
  obj.updateWorldMatrix(true,true);
  const bounds = new Box3().setFromObject(obj);
  const origin = obj.getWorldPosition(new Vector3());
  if (bounds.isEmpty()) bounds.setFromCenterAndSize(origin,new Vector3(4,4,4));
  const path = bounds.clone();
  for (const p of positions) {
    const delta = obj.parent.localToWorld(p.clone()).sub(origin);
    path.union(bounds.clone().translate(delta));
  }
  const target = path.getCenter(new Vector3());
  const top = document.querySelector(".bar").getBoundingClientRect().bottom;
  const bottom = document.querySelector("#tour").getBoundingClientRect().top;
  const fraction = Math.max(0.15,(bottom-top)/document.querySelector("#scene").clientHeight);
  const half = Math.atan(Math.tan(MathUtils.degToRad(camera.fov/2))*Math.min(camera.aspect,fraction));
  const distance = Math.max(minDistance,path.getSize(new Vector3()).length()*0.55/Math.sin(half));
  return {pos:target.clone().addScaledVector(heading.normalize(),distance),target,t0:performance.now()};
}
