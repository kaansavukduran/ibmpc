import * as THREE from "three";

// One extra render on part changes. Reuse the renderer and geometry without
// re-running the builders (those also initialise the moving joints).
export function partPreview(renderer,model,part,canvas,background) {
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(background);
  scene.environment=model.environment;
  scene.environmentIntensity=model.environmentIntensity;
  for(const light of model.children.filter(o=>o.isLight)){
    const clone=light.clone();
    clone.castShadow=false;
    scene.add(clone);
  }
  const camera=new THREE.OrthographicCamera(-1,1,1,-1,.01,10000);
  camera.position.set(1.2,1.25,1.65).normalize().multiplyScalar(4000);
  camera.lookAt(0,0,0);
  camera.updateMatrixWorld();
  const box=new THREE.Box3();
  part.obj.updateWorldMatrix(true,true);
  const meshes=part.meshes.map(source=>{
    const material=source.userData.real.clone();
    material.opacity=material.userData.glass??1;
    material.transparent=material.opacity<1;
    material.depthWrite=true;
    const m=new THREE.Mesh(source.geometry,material);
    m.matrixAutoUpdate=false;
    m.matrix.copy(source.matrixWorld);
    scene.add(m);
    if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();
    const view=new THREE.Matrix4().multiplyMatrices(camera.matrixWorldInverse,m.matrix);
    box.union(m.geometry.boundingBox.clone().applyMatrix4(view));
    return m;
  });
  const aspect=canvas.width/canvas.height;
  const c=box.getCenter(new THREE.Vector3()), size=box.getSize(new THREE.Vector3());
  const h=Math.max(size.y,size.x/aspect,.01)*.56;
  Object.assign(camera,{left:c.x-h*aspect,right:c.x+h*aspect,bottom:c.y-h,top:c.y+h});
  camera.updateProjectionMatrix();
  const source=renderer.domElement, dpr=renderer.getPixelRatio();
  const height=Math.floor(Math.min(source.height,source.width/aspect,canvas.height));
  const width=Math.floor(height*aspect);
  const viewport=renderer.getViewport(new THREE.Vector4());
  renderer.setViewport(0,0,width/dpr,height/dpr);
  renderer.render(scene,camera);
  canvas.getContext("2d").drawImage(source,0,source.height-height,width,height,0,0,canvas.width,canvas.height);
  renderer.setViewport(viewport);
  for(const mesh of meshes)mesh.material.dispose();
}
