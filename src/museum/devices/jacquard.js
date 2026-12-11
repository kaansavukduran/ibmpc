import { mechanism, T } from "./mechanism.js";
import { content, cards, cloth } from "../q/jacquard.js";

const bits = row=>row.map(Number).join("");
const dev = mechanism({
  model:content, input:"reader",output:"cloth",min:0,max:7,increment:1,
  pose:(q,n)=>q.pose(n),
  read(n) {
    const row = bits(cards[n]), pattern = bits(cloth[n]);
    const summary = T("Kart","Card")+" "+(n+1)+"/8 · "+row;
    const report = summary+"\n"+T("1 delik, 0 kapalı","1 hole, 0 blank")+"\n"+T("İki tekrar","Two repeats")+" · "+pattern;
    return { row, pattern, summary, report };
  },
  views:{genel:{pos:[6,20,16],target:[0,1,0]},ic:{pos:[0,24,1],target:[0,1,0]}},
  controls:cards.map((_,i)=>[String(i+1),()=>i]),
  first:{text:T("İğne sırasını bir kart ilerlet. Yeşil karelerin kaydığı yöne bak.","Advance the needle bar by one card. Notice which way the green squares shift."),target:"act:turn",value:1,check:s=>s.turns>0},
  lessons:[
    { title:T("Delikten dokumaya","From hole to weave"),steps:[
      {text:T("Araçlar → Mekanizma içinde 1'i seç. İlk iki iğnenin indiğini gör.","Select 1 in Tools → Mechanism. Watch the first two needles drop."),value:0,check:s=>s.position===0 && s.row==="11001100"},
      {text:T("2'yi seç. Delikler bir sütun sağa kayar.","Select 2. The holes shift one column right."),value:1,check:s=>s.position===1 && s.row==="01100110"},
    ]},
    { title:T("Dimi desenini tekrarla","Repeat the twill"),steps:[
      {text:T("4'ü seç. Sağ uçtan taşan deliğin sola geçtiğini gör.","Select 4. See the last hole wrap around to the left."),value:3,check:s=>s.position===3 && s.pattern==="1001100110011001"},
      {text:T("5'i seç. Hangi önceki kartla aynı deseni veriyor?","Select 5. Which earlier card gives the same pattern?"),value:4,check:s=>s.position===4 && s.row===bits(cards[0])},
    ],recap:T("Dördüncü kaymadan sonra ilk desen geri gelir. İki tekrar 16 çözgüyü seçer.","After four shifts the pattern repeats. Two copies control 16 warp threads.")},
  ],
});
const {mount,update} = dev.panel;
dev.panel.mount = (el,os,ctx)=>{
  mount(el,os,ctx);
  const swatch = document.createElement("div");
  swatch.className = "loom-sample";
  swatch.setAttribute("role","img");
  swatch.setAttribute("aria-label",T("İki tekrarlı dimi dokuma. Seçili sıranın kodu yukarıda.","Twill sample repeated twice. The selected row code is shown above."));
  for(const row of cloth) {
    const strip = document.createElement("div");
    for(const up of row) {
      const cell = document.createElement("span");
      cell.className = up ? "warp" : "weft";
      strip.append(cell);
    }
    swatch.append(strip);
  }
  el.querySelector(".cw-ctl").after(swatch);
};
dev.panel.update = (el,os,ctx)=>{
  update(el,os,ctx);
  const swatch = el.querySelector(".loom-sample");
  if (Number(swatch.dataset.row)===os.state.position) return;
  swatch.dataset.row = os.state.position;
  [...swatch.children].forEach((strip,i)=>strip.classList.toggle("pick",i===os.state.position));
};
export default dev;
