import { restoreBench, solveBench, SIZES } from "./pre/engine/bench.ts";

// The diagram and 3D viewer share pitch diameters, phases and shaft order.
// SVG uses a downwards y axis, so positive angles read clockwise here.
function diagram({wheels,width},label){
  const half=Math.max(...wheels.map(w=>w.radius))+9;
  const gears=wheels.map(({x,radius,teeth,angle},i)=>{
    const pts=[];
    for(let j=0;j<teeth;j++)for(const [phase,depth] of [[-.34,-3.36],[-.12,2.58],[.12,2.58],[.34,-3.36]]){
      const a=2*Math.PI*(j+phase+i%2*.5)/teeth;
      pts.push([(radius+depth)*Math.cos(a),(radius+depth)*Math.sin(a)].map(v=>v.toFixed(2)).join(","));
    }
    return `<g transform="translate(${x} 0)">
      <g transform="rotate(${angle*180/Math.PI})">
        <polygon points="${pts.join(" ")}" fill="${i===0?"var(--cga)":i===wheels.length-1?"#d9a55b":"var(--paper-2)"}"/>
        <path d="M0 ${-radius*.56} V${-radius+4}" stroke-width="3"/>
      </g><text text-anchor="middle" y="4" stroke="none" fill="${i===wheels.length-1?"#21180f":"currentColor"}">${teeth}</text>
    </g>`;
  }).join("");
  return `<svg viewBox="-7 ${-half} ${width+14} ${2*half}" role="img" aria-label="${label}" stroke="currentColor" stroke-width="1.3" font-size="12" font-weight="600">${gears}</svg>`;
}

export function mountBench(el,store,T){
  let state=restoreBench(store.get("gears",null));
  const label=T("Dişli tezgâhı","Gear bench");
  el.innerHTML=`<h2>${label}</h2>
    <p class="l-dim">${T("Giriş solda, çıkış sağda. Diş sayılarını seç. Bir ara çark ekleyince yön nasıl değişir?",
    "Input on the left, output on the right. Choose tooth counts. What happens to the direction when you add an idler?")}</p>
    <div class="gb-controls"><label>${T("Çark sayısı","Gears")} <select id="gear-count">${[2,3,4,5].map(n=>`<option>${n}</option>`).join("")}</select></label>
      <div id="gear-sizes"></div>
      <label>${T("Son mil","Last shaft")} <select id="gear-gap">
        <option value="-9">${T("9 mm yakın","9 mm closer")}</option><option value="0">${T("Hizalı","Aligned")}</option>
        <option value="9">${T("9 mm uzak","9 mm farther")}</option>
      </select></label></div>
    <div id="gear-drawing"></div>
    <output aria-live="polite" id="gear-report"></output>
    <div class="gb-controls"><button class="m-go" id="gear-turn">${T("⅛ tur çevir","Turn ⅛")}</button>
      <button class="l-chip" id="gear-align">${T("Milleri hizala","Align shafts")}</button>
      <button class="l-chip" id="gear-reset">${T("İlk düzene dön","Reset train")}</button>
      <a id="gear-parts">${T("Parçalar ve yapım","Parts and making")} →</a></div>
    <p class="l-dim" id="gear-save"></p>`;
  const get=id=>el.querySelector("#gear-"+id);
  function update(){
    const result=solveBench(state);
    const {ratio,jammed,wheels}=result;
    const desc=jammed?T("Kilitlendi. Son iki çark çakışıyor. Milleri hizala.","Jammed. The last two gears overlap. Align the shafts."):
      ratio===null?T("Çıkış boşta. Son çark uzakta. Milleri hizala.","Output disconnected. The last gear is too far away. Align the shafts."):
      T("Çıkış / giriş ","Output / input ")+Math.abs(ratio).toFixed(3)+" × · "+
        (ratio>0?T("aynı yön","same direction"):T("ters yön","opposite direction"));
    const angle=w=>Math.round(w.angle*180/Math.PI*10)/10+"°";
    const report=desc+" · "+angle(wheels[0])+" → "+angle(wheels.at(-1));
    get("report").textContent=report;
    get("drawing").innerHTML=diagram(result,label+" · "+state.teeth.join(" → ")+" · "+report);
    get("turn").disabled=jammed||state.eighths>=80;
    get("align").disabled=state.offset===0;
    get("parts").hidden=ratio===null;
    get("parts").href="./parca.html?d=first-gears&teeth="+state.teeth.join(",");
    try{
      store.set("gears",state);
      get("save").textContent=T("Bu tarayıcıya kaydedildi. Modül 3 mm.","Saved in this browser. Module 3 mm.");
    }catch{
      get("save").textContent=T("Tarayıcı kaydı kapalı.","Browser storage unavailable.");
    }
    if(state.eighths===80)get("save").textContent+=" "+T("10 tur tamamlandı. Yeniden başlat.","10 turns complete. Reset to start again.");
  }
  function setup(){
    get("count").value=state.teeth.length;
    get("gap").value=state.offset;
    get("sizes").innerHTML=state.teeth.map((z,i)=>`<label>${i+1}
      <select data-index="${i}" aria-label="${T("Diş sayısı","Teeth")} · ${i+1}">
      ${SIZES.map(n=>`<option ${n===z?"selected":""}>${n}</option>`).join("")}</select></label>`).join("");
    update();
  }
  get("count").onchange=e=>{
    const last=state.teeth.pop();
    const n=Number(e.target.value)-1;
    while(state.teeth.length<n)state.teeth.push(20);
    state.teeth.length=n;
    state.teeth.push(last);
    state.eighths=0;
    setup();
  };
  get("sizes").onchange=e=>{state.teeth[Number(e.target.dataset.index)]=Number(e.target.value);state.eighths=0;update();};
  get("gap").onchange=e=>{state.offset=Number(e.target.value);state.eighths=0;update();};
  get("turn").onclick=()=>{state.eighths++;update();};
  get("align").onclick=()=>{state.offset=0;state.eighths=0;setup();};
  get("reset").onclick=()=>{state=restoreBench(null);setup();};
  setup();
}
