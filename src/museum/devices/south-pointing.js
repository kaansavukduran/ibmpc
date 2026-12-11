import { mechanism, T } from "./mechanism.js";
import { content, headingAt } from "../q/south-pointing.js";
import { pointerWorld } from "../pre/engine/masterpieces.ts";

const deg = radians => Math.round(radians * 180 / Math.PI);
function read(n) {
  const p = headingAt(n);
  const drift = deg(pointerWorld(headingAt(n, 0.9)));
  const summary = T("Gövde","Body") + " " + n + "° · " + T("Ok","Pointer") + " " + deg(p.pointer) + "°";
  const report = [summary, T("Başlangıca göre sapma","Drift from start") + " · " + deg(pointerWorld(p)) + "°",
    T("Aktarım %90 olsaydı","With 90% compensation") + " · " + drift + "°"].join("\n");
  return { summary, report, drift, world: deg(pointerWorld(p)) };
}

export default mechanism({
  model: content, input: "cart", output: "pointer", min: -180, max: 180, increment: 15, read,
  pose: (q,n) => q.pose(n),
  views: { genel: { pos: [20,30,34], target: [0,6,0] }, ic: { pos: [0,40,15], target: [0,6,0] } },
  controls: [["−15°",n=>n-15],["+15°",n=>n+15],["0°",()=>0],["−90°",()=>-90],["+90°",()=>90],["180°",()=>180]],
  first: { text:T("Gövdeyi çevir. Kırmızı okun yönüne dikkat et.","Turn the body. Watch the red arrow."), target:"act:turn", value:15, check:s=>s.turns>0 },
  lessons: [
    { title:T("Yönü koru","Hold a bearing"), steps:[
      { text:T("Araçlar → Mekanizma ile +90° seç. Sol teker ilerlerken ok gövdeye göre geri döner.","Choose +90° in Tools → Mechanism. The left wheel advances as the pointer turns back relative to the body."),
        value:90,check:s=>s.position===90 && s.world===0 },
      { text:T("−90° seç. Bu kez sağ teker ilerler. Ok yine ilk yönünü gösterir.","Choose −90°. Now the right wheel advances. The arrow still faces its original direction."),
        value:-90,check:s=>s.position===-90 && s.world===0 },
    ] },
    { title:T("Oran hatası","Ratio error"), steps:[
      { text:T("180° seç. Yalnız %90 telafi edilirse sapmayı oku.","Choose 180°. Read the drift for 90% compensation."),
        value:180,check:s=>s.position===180 && s.drift===18, why:T("180° − 162° = 18°. Tekerler kayarsa hesap da şaşar.","180° − 162° = 18°. Wheel slip would also change the result.") },
    ], recap:T("Diferansiyel ilk yönü korur. İlk hizalamayı sen yaparsın.","The differential maintains the direction you set at the start.") },
  ],
});
