import { THREE, tag } from "../kit3d.js";
import { lang } from "../i18n.js";
import { bits, profiles, execute } from "../early.js";
import { forModel as model } from "../q/early.js";

const T=(tr,en)=>lang==="en"?en:tr;
export function forModel(id){
  const spec=profiles[id], q=model(id).content(lang);
  const width=spec.width??4;
  const masks=Array.from({length:width},(_,i)=>1<<(width-i-1));
  const state={input:0,answer:null,trace:""};
  const output=execute(id,spec.example).value;
  const fault=q.parts.find(p=>p.id==="core").without;
  const refresh=()=>q.pose(state.input,state.answer!==null);
  return {default:{
    signal:{task:T(...spec.task),example:spec.example},runsOpen:true,deskW:120,deskD:80,minDistance:9,
    views:{genel:{pos:[8,18,32],target:[0,3,0]},ic:{pos:[2,12,24],target:[0,3,0]}},
    simNote:q.note,simNoteEn:q.note,
    build(){
      const root=new THREE.Group(),parts={},studyParts={};
      for(const p of q.parts){
        const obj=p.build();root.add(obj);
        studyParts[p.id]=obj;
        tag(obj,p.id==="input"?{act:"advance"}:p.id==="core"?{act:"process"}:{part:p.id});
        if(p.id!=="base")parts[p.id]=obj;
      }
      refresh();
      return {root,studyParts,parts,outDir:q.outDir};
    },
    createOS(ctx){
      function clear(){
        state.answer=null;state.trace="";
        refresh();ctx.redraw();
      }
      function load(n){
        if(!Number.isInteger(n)||n<0||n>=2**width||ctx.missing("input"))return;
        state.input=n;clear();
        ctx.setStatus(T("Giriş ","Input ")+bits(n,width));
      }
      function process(){
        if(!ctx.on)return ctx.toast(T("Önce cihazı aç.","Power on first."));
        if(ctx.missing("core"))return ctx.toast(fault);
        if(ctx.missing("input")||ctx.missing("output"))return ctx.toast(T("Giriş ve çıkış birimlerini tak.","Refit the input and output units."));
        const {trace,value}=execute(id,state.input);
        state.trace=trace;state.answer=value;
        ctx.setStatus(trace+" → "+value);
        refresh();ctx.redraw();
      }
      return {state,load,process,off:clear,boot:clear,action(a){
        if(a==="advance")load((state.input+1)%2**width);
        if(a==="process")process();
      }};
    },
    panel:{
      label:"Giriş ve çıkış",labelEn:"Input and output",
      mount(el,os,{close}){
        el.innerHTML=`<header><b>${spec.title}</b><button class="x" aria-label="${T("Kapat","Close")}">×</button></header>
          <p>${T(...spec.steps)}</p><div class="cw-ctl">${masks.map(n=>`<button data-mask="${n}">${n}</button>`).join("")}</div>
          <output aria-live="polite"></output>
          <div class="cw-ctl"><button data-load>${T("Örnek","Example")} ${bits(spec.example,width)}</button>
          <button data-process>${T("İşle","Process")}</button><button data-reset>${T("Sıfırla","Reset")}</button></div>
          <p class="dim cw-note">${q.note}</p>`;
        el.querySelector(".x").onclick=close;
        el.querySelectorAll("[data-mask]").forEach(b=>{b.onclick=()=>os.load(state.input^Number(b.dataset.mask));});
        el.querySelector("[data-load]").onclick=()=>os.load(spec.example);
        el.querySelector("[data-process]").onclick=()=>os.process();
        el.querySelector("[data-reset]").onclick=()=>os.load(0);
      },
      update(el,os,{on}){
        const text=[T("Giriş ","Input ")+bits(state.input,width),state.trace,
          T("Çıkış ","Output ")+(state.answer===null?"—":state.answer+" · "+bits(state.answer,width+1))].filter(Boolean).join("\n");
        const out=el.querySelector("output");
        if(out.textContent!==text)out.textContent=text;
        el.querySelectorAll("[data-mask]").forEach(b=>{
          const pressed=Boolean(state.input&Number(b.dataset.mask));
          b.setAttribute("aria-pressed",String(pressed));
          const label=b.dataset.mask+" · "+Number(pressed);
          if(b.textContent!==label)b.textContent=label;
        });
        el.querySelector("[data-process]").disabled=!on;
      },
    },
    tour:q.parts.map(p=>({part:p.id,direction:p.explode,name:p.name,t:p.plain,out:p.id==="base"?null:p.without,effect:p.id==="core"?"dead":undefined})),
    lessons:[{title:T(...spec.task),steps:[
      {t:T("Araçlar → Giriş ve çıkış panelinde örneği yükle. ","Load the example in Tools → Input and output. ")+T(...spec.steps),
        check:s=>s.input===spec.example,doIt:os=>os.load(spec.example)},
      {t:T("İşle düğmesine bas. Çıkışı oku.","Press Process and read the output."),check:s=>s.answer===output&&s.input===spec.example,doIt:os=>os.process()},
    ],recap:T(...spec.explanation)}],
  }};
}
