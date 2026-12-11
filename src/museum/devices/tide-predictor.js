import { mechanism, T } from "./mechanism.js";
import { content, tideAt, beatDays } from "../q/tide-predictor.js";
import { TIDE } from "../pre/engine/masterpieces.ts";

const dev = mechanism({
  model:content,input:"M2",output:"sum",min:0,max:360,increment:1,
  pose:(q,n)=>q.pose(n),
  read(n) {
    const {level,terms} = tideAt(n);
    const summary = n+T(" saat"," h")+" · "+T("Toplam","Sum")+" "+level.toFixed(2)+" m";
    const report = [summary,terms.map((v,i)=>TIDE[i].id+" "+v.toFixed(2)).join(" · "),
      T("M2 ve S2 vuru periyodu ","M2 and S2 beat period ")+beatDays.toFixed(2)+T(" gün"," days")].join("\n");
    return {summary,report,level};
  },
  controls:[["−1",n=>n-1],["+1",n=>n+1],...[0,6,12,24,177,354].map(n=>[n+T(" sa"," h"),()=>n])],
  views:{genel:{pos:[5,13,33],target:[0,5,0]},ic:{pos:[0,5.3,30],target:[0,5.3,0]}},
  first:{text:T("Soldaki M2 çarkına dokun. Bir saat ilerle.","Tap the leftmost M2 wheel to advance one hour."),target:"act:turn",value:1,check:s=>s.turns>0},
  lessons:[
    { title:T("Beş hareketi topla","Add five motions"),steps:[
      {text:T("Araçlar → Mekanizma ile 0 saati seç. Bütün pimler üstteyken toplamı oku.","Select 0 h in Tools → Mechanism. Read the sum with all pins at the top."),value:0,check:s=>s.position===0 && Math.abs(s.level-2.35)<1e-8},
      {text:T("6 saati seç. Gösterge sıfırın altına iner.","Select 6 h. The pointer drops below zero."),value:6,check:s=>s.position===6 && s.level<0},
      {text:T("24 saati seç. Başlangıç seviyesi neden geri gelmedi?","Select 24 h. Why has the initial height not returned?"),value:24,check:s=>s.position===24,
        why:T("M2 bir turu 12,4206 saatte tamamlar. S2 aynı turu 12 saatte bitirir.","One M2 period takes 12.4206 hours. An S2 period takes 12 hours.")},
    ]},
    { title:T("Ay ve Güneş","Moon and Sun"),steps:[
      {text:T("177 saati seç. M2 ile S2 neredeyse ters fazdadır.","Select 177 h. M2 and S2 are nearly out of phase."),value:177,check:s=>s.position===177},
      {text:T("354 saati seç. M2 ve S2 tekrar aynı faza yaklaşır.","Select 354 h. M2 and S2 approach alignment again."),value:354,check:s=>s.position===354},
    ],recap:T("İki bileşen yaklaşık 14,77 günde yeniden hizalanır. Diğer üçünün de aynı anda hizalanması gerekmez.","These two components realign in about 14.77 days. The other three need not align at the same time.")},
  ],
});
const { mount, update }=dev.panel;
const y = level=>50-level*19;
dev.panel.mount = (el,os,ctx)=>{
  mount(el,os,ctx);
  const points = Array.from({length:721},(_,i)=>i/2+","+y(tideAt(i/2).level)).join(" ");
  el.querySelector("output").insertAdjacentHTML("afterend",`<svg viewBox="0 0 360 112" width="100%" role="img" aria-label="${T("On beş günlük örnek gelgit eğrisi","Illustrative fifteen-day tide curve")}">
    <path d="M0 50H360" stroke="currentColor" opacity=".45"/>
    <polyline points="${points}" stroke="currentColor" fill="none" stroke-width="1.6"/>
    <circle class="sample" r="5" fill="#d25834"/>
    <text y="110" fill="currentColor" font-size="13">0</text><text x="360" y="110" text-anchor="end" fill="currentColor" font-size="13">360 h</text></svg>`);
};
dev.panel.update = (el,os,ctx)=>{
  update(el,os,ctx);
  const dot=el.querySelector(".sample");
  dot.setAttribute("cx",os.state.position);
  dot.setAttribute("cy",y(os.state.level));
};
export default dev;
