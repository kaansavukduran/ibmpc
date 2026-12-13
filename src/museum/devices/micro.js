import { micros,readByte } from "../micro.js";
import { microModel } from "../q/micro.js";
import { lang } from "../i18n.js";
import { group,tag } from "../kit3d.js";

export function forMicro(id) {
 const T=(tr,en)=>lang==="en"?en:tr;
 const [,title,cpu,,io,,sample,mode,tr,eng]=micros[id];
 const q=microModel(id).content(lang);
 const state={position:0,stored:null,result:""};
 const bits=n=>n.toString(2).padStart(8,"0");
 const choices=[[T("Yaz","Write")+" · "+sample,()=>1],[T("Oku","Read"),()=>2],[T("Son biti değiştir","Flip last bit"),()=>3]];
 const step=(n,t)=>({t,choices,check:s=>s.position===n,doIt:os=>os.set(n)});
 return {default:{
   signal:{task:T(tr,eng),byte:true},runsOpen:true,deskW:120,deskD:80,minDistance:9,
   views:{genel:{pos:[0,24,14],target:[0,0,0]},ic:{pos:[1,19,6],target:[0,0,0]}},
   simNote:q.note,simNoteEn:q.note,
   build(){
     const root=group(),parts={},studyParts={};
     for(const d of q.parts){
       const obj=d.build();root.add(obj);
        studyParts[d.id]=obj;
       if(d.id!=="board"){parts[d.id]=obj;tag(obj,{part:d.id});}
     }
     return {root,studyParts,parts};
   },
   createOS(ctx){
     function clear(){Object.assign(state,{position:0,stored:null,result:""});q.display(0);}
     function set(n){
       if(!ctx.on)return ctx.toast(T("Önce kartı aç.","Switch on the board first."));
       if(q.parts.slice(1).some(p=>ctx.missing(p.id)))return ctx.toast(T("Önce karttaki parçaları yerine tak.","Refit the groups first."));
       if(n===1||state.stored===null)state.stored=sample;
       if(n===3)state.stored^=1;
       state.position=n;
       state.result=n===1?"RAM":readByte(mode,state.stored);
       q.display(state.stored);
       ctx.setStatus(bits(state.stored)+" → "+state.result);
       ctx.redraw();
     }
     return {state,set,boot:clear,off:clear};
   },
   tour:q.parts.map(p=>({part:p.id,direction:p.explode,name:p.name,t:p.plain,out:p.id==="board"?null:p.without,effect:"dead"})),
   lessons:[{title:T("Bir baytın yolu","The path of a byte"),steps:[
     step(1,T("Yaz’a dokun. ","Tap Write. ")+cpu+" → RAM · "+bits(sample)),
     step(2,T("Oku’ya dokun. ","Tap Read. ")+T(tr,eng)+" "+io+" → "+readByte(mode,sample)),
     step(3,T("Son biti değiştir. Sağdaki ışık ile çıkışı birlikte izle.","Flip the last bit. Observe the right lamp and output together."))],
     recap:title+" · "+bits(sample)+" → "+readByte(mode,sample)+"   /   "+bits(sample^1)+" → "+readByte(mode,sample^1)}]
 }};
}
