// Generate small transparent views of the museum models with the project's own
// geometry and lighting. The timeline itself never needs to load Three.js.
import {chromium} from "playwright";
import {createServer} from "vite";
import {mkdir,writeFile} from "node:fs/promises";
import {DEVICES} from "../src/museum/catalog.js";

const server=await createServer({server:{host:"127.0.0.1",port:4483,hmr:false},logLevel:"error"});
await server.listen();
const browser=await chromium.launch({args:["--enable-unsafe-swiftshader"]});
try{
  await mkdir("public/models",{recursive:true});
  const page=await browser.newPage();
  await page.goto(server.resolvedUrls.local[0]);
  await page.evaluate(async()=>{
    const {Q_LOADERS}=await import("/src/museum/q/index.js");
    const THREE=await import("/node_modules/three/build/three.module.js");
    const {RoomEnvironment}=await import("/node_modules/three/examples/jsm/environments/RoomEnvironment.js");
    const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});
    renderer.setSize(480,320);
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    const scene=new THREE.Scene();
    scene.environment=new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),.04).texture;
    scene.environmentIntensity=.8;
    const sun=new THREE.DirectionalLight(0xfff1dc,2);
    sun.position.set(60,100,80);
    scene.add(sun,new THREE.HemisphereLight(0xfff4e0,0x2a2018,.85));
    window.picture=async id=>{
      const {parts,motions}=(await Q_LOADERS[id]()).content("tr");
      const base=new THREE.Group(),root=new THREE.Group(),P=new Map();
      scene.add(base);
      base.add(root);
      for(const def of parts){
        const obj=def.build();
        root.add(obj);
        P.set(def.id,{def,obj,home:obj.position.clone(),dir:new THREE.Vector3(...(def.explode||[0,0,0]))});
      }
      for(const motion of motions||[])motion.apply(0,{base,root,P,THREE});
      const camera=new THREE.OrthographicCamera(-1.5,1.5,1,-1,.01,10000);
      camera.position.set(1.1,1,1.6).normalize().multiplyScalar(4000);
      camera.lookAt(0,0,0);
      camera.updateMatrixWorld();
      root.updateWorldMatrix(true,true);
      const box=new THREE.Box3();
      root.traverse(obj=>{
        if(!obj.isMesh)return;
        obj.geometry.computeBoundingBox();
        box.union(obj.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(camera.matrixWorldInverse,obj.matrixWorld)));
      });
      const c=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3()),h=Math.max(size.y/2,size.x/3)*1.03;
      Object.assign(camera,{left:c.x-1.5*h,right:c.x+1.5*h,top:c.y+h,bottom:c.y-h});
      camera.updateProjectionMatrix();
      renderer.render(scene,camera);
      scene.remove(base);
      root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
      return renderer.domElement.toDataURL("image/webp",.88).split(",")[1];
    };
  });
  for(const {id} of DEVICES){
    const data=await page.evaluate(id=>window.picture(id),id);
    await writeFile("public/models/"+id+".webp",Buffer.from(data,"base64"));
    console.log(id);
  }
}finally{
  await browser.close();
  await server.close();
}
