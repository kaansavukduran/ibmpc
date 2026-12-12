// Measurements are user inputs, not evidence of an actual prototype.
export function clearance({pin,sleeve,washer,bore,rod}) {
  return {head:sleeve+washer-pin,diameter:bore-rod};
}
export function wheelGauge(el,en) {
  const T=(a,b)=>en?b:a;
  const fields=[
    ["pin",T("Pimin açık boyu","Exposed pin"),28],
    ["sleeve",T("Kovan boyu","Sleeve length"),30],
    ["washer",T("Pul kalınlığı","Washer thickness"),1],
    ["bore",T("Kovan iç çapı","Sleeve bore"),4.9],
    ["rod",T("Pim çapı","Pin diameter"),4]
  ];
  const box=document.createElement("details");
  box.className="gauge";
  box.innerHTML=`<summary>${T("Kendi ölçülerimle dene","Try my measurements")} · mm</summary>
    <p>${T("Örnek ölçüleri kendi malzemene göre değiştir. Bu hesap yalpa ve sürtünmeyi içermez.","Replace sample values with your measurements. Wobble and friction are not modelled.")}</p>
    ${fields.map(([key,name,value])=>`<label>${name}<input inputmode="decimal" name="${key}" value="${value}"></label>`).join("")}<output></output>`;
  function update(){
    const vals=Object.fromEntries([...box.querySelectorAll("input")].map(i=>[i.name,Number(i.value.replace(",","."))]));
    const out=box.querySelector("output");
    if(!Object.values(vals).every(n=>Number.isFinite(n)&&n>0)){
      out.textContent=T("Ölçüleri milimetre cinsinden gir.","Enter positive dimensions in mm.");return;
    }
    const {head,diameter}=clearance(vals);
    const mm=v=>v.toLocaleString(en?"en":"tr",{maximumFractionDigits:3})+" mm";
    out.textContent=[T("Üst boşluk ","Top gap ")+mm(head),T("Çap farkı ","Diameter difference ")+mm(diameter),
      head<=0?T("Pim tablaya dayanır. Daha uzun kovan dene.","The pin touches the plate. Try a longer sleeve."):"",
      diameter<=0?T("Kovan sıkışır. İç çapı büyüt.","The sleeve binds. Increase its bore."):"",
      vals.pin<=vals.washer?T("Pim kovana ulaşmıyor.","The pin does not reach the sleeve."):""].filter(Boolean).join(" · ");
  }
  box.addEventListener("input",update);
  update();
  el.append(box);
}
