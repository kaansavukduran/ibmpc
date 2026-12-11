import { mechanism, T } from "./mechanism.js";
import { forModel as kit, reckoning, models } from "../q/reckoner.js";
import { DEVICES } from "../catalog.js";

export function forModel(id) {
  const k = reckoning(id,0).k;
  const dev = mechanism({
    model:kit(id).content,input:"crank",output:"crank",min:0,max:6,increment:1,
    pose:(q,n)=>q.pose(n),
    read(n) {
      const state = reckoning(id,n);
      const summary = T("Toplam","Total")+" "+state.total+" · "+T("Tur","Turns")+" "+state.revolutions+"/"+state.turns;
      const column = state.shift ? T("Onlar","Tens") : T("Birler","Units");
      const report = [summary,k+" × 23 · "+column+" · +"+k*(state.shift?10:1),
        n===3 ? T("Sırada basamak kaydırma var.","Shift one place next.") :
        n===6 ? k+" × 23 = "+state.total : T("Bir sonraki adım bir tam tur.","Next step is one full turn.")].join("\n");
      return {...state,summary,report};
    },
    controls:[[T("Sıfırla","Reset"),()=>0],[T("Adım","Step"),n=>n+1],
      [T("3 tur","3 turns"),()=>3],[T("3 tur + kaydır","3 turns + shift"),()=>4],[T("Sonuç","Result"),()=>6]],
    views:{genel:{pos:[10,12,15],target:[0,2.6,0]},ic:{pos:[1,8,14],target:[0,2,0]}},
    first:{text:T("Kolu bir tur çevir. Etkin dişleri say.","Turn the crank once. Count the active teeth."),value:1,target:"act:turn",check:s=>s.revolutions>0},
    lessons:[
      {title:T("Tekrarlı toplama","Repeated addition"),steps:[
        {text:T("Araçlar → Mekanizma içinde 3 tur seç. Birler hanesinin katkısını bul.","Select 3 turns in Tools → Mechanism. Read the contribution from the units."),value:3,check:s=>s.total===3*k && !s.shift},
        {text:T("Adım ile taşıyıcıyı sola kaydır. Toplam henüz değişmez.","Choose Step to shift the carriage left. The total stays put."),value:4,check:s=>s.shift===1 && s.total===3*k},
      ]},
      {title:k+" × 23",steps:[
        {text:T("3 tur + kaydır ile onlar basamağına geç.","Choose 3 turns + shift to select tens."),value:4,check:s=>s.position===4},
        {text:T("Adım ile bir tur çevir. Bu turda eklenen sayı ","Choose Step to turn once. This adds ")+10*k+".",value:5,check:s=>s.total===13*k},
        {text:T("Adım ile son turu tamamla.","Choose Step once more to finish the last turn."),value:6,check:s=>s.total===23*k && s.revolutions===5},
      ],recap:k+" × 3 + "+k+" × 20 = "+k*23},
    ],
  });
  const mount = dev.panel.mount;
  dev.panel.mount = (el,os,ctx)=>{
    mount(el,os,ctx);
    const nav = document.createElement("nav");
    nav.className = "cw-ctl";
    nav.setAttribute("aria-label",T("Diğer hesap makineleri","Other calculators"));
    for(const model of models.filter(m=>m!==id)) {
      const d = DEVICES.find(d=>d.id===model);
      const a = document.createElement("a");
      a.href = "./device.html?d="+model;
      a.textContent = d.year+" · "+T(d.name,d.nameEn);
      nav.append(a);
    }
    el.append(nav);
  };
  return { default:dev };
}
