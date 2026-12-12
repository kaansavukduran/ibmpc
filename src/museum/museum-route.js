// The five apps retain their detailed saves. Read only completion markers.
import { loadProgress } from "../shared/progress.ts";
import { doneLessons } from "./paths.js";

const read=key=>{
  try{return JSON.parse(localStorage.getItem(key))||{};}catch{return {};}
};
export function museumRoute(en){
  const p=loadProgress().done;
  const T=(tr,english)=>en?english:tr;
  const gear=id=>!!p.gears?.[id] || doneLessons(id).includes(1);
  const ibm=read("ibmpc-kurs-v2");
  const stops=[
    [gear("pascaline"),"./device.html?d=pascaline&ders=1","Pascaline",
      T("Birler basamağından onlar basamağına elde aktar.","Carry from units to tens.")],
    [gear("jacquard"),"./device.html?d=jacquard&ders=1","Jacquard",
      T("Her sırayı bir delikli kartla seç.","Select each row with a punched card.")],
    [gear("difference-engine"),"./device.html?d=difference-engine&ders=1",T("Fark Makinesi","Difference Engine"),
      T("Bir sonraki kareyi toplama ile bul.","Use addition to find the next square.")],
    [doneLessons("altair").includes(2),"./device.html?d=altair&ders=2","Altair 8800",
      T("Komutları ön panelden belleğe gir.","Enter instructions into memory from the panel.")],
    [Array.isArray(ibm.done)&&ibm.done.includes("boot"),"./ibm-pc.html","IBM PC 5150",
      T("Sistem disketiyle DOS’u başlat.","Boot DOS from the system disk.")],
    [read("atolye-built")["1993"],"./lab.html?era=1993#builder",T("Atölye · 1993","Workshop · 1993"),
      T("Uyumlu parçaları seç ve POST’u geç.","Select compatible parts and pass POST.")],
    [p.pctopla?.["reference-compact"],"./pc-topla.html?build=compact","Mini-ITX",
      T("Anakartı, gücü ve depolamayı bağla.","Connect the motherboard, power and storage.")],
    [p.terminal?.["linux:m1.l1"]||read("terminal-kadikoy.v1").done?.["linux:m1.l1"],
      "./terminal.html?lesson=linux:m1.l1","Terminal Kadıköy",
      T("Komut satırında pwd ve ls ile dosyalarını bul.","Use pwd and ls to locate your files.")]
  ];
  const count=stops.filter(s=>s[0]).length;
  return `<details class="m-path m-route"${count===stops.length?" data-done":""}>
    <summary><span>${T("Hesaplamanın tarihi · beş bölüm","History of computing · five sections")}</span>
    <span class="m-pcount">${count} / ${stops.length}</span></summary>
    <ol>${stops.map(([ok,url,name,info])=>`<li${ok?' class="ok"':""}><a href="${url}"><b>${ok?"✓ ":""}${name}</b> <span>${info}</span></a></li>`).join("")}</ol>
  </details>`;
}
