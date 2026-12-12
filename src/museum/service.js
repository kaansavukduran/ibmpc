// Describe access separately from the educational explode animation.
// Different capacities in the player may represent factory configurations.
const replaceable=["dynatac","gridpad","simon","nokia9000","htcdream"];
const sealed=["iphone","ipad","ipadpro"];
export function service(id,en){
  const T=(tr,eng)=>en?eng:tr;
  if(id==="rpi4")return T("microSD değiştirilebilir. İşlemci ve RAM lehimli.","Removable microSD. Soldered processor and RAM.");
  if(id==="gridpad")return T("Çıkarılabilir pil paketi ve bellek kartı.","Removable battery pack and memory card.");
  if(id==="newton")return T("Pil ve PCMCIA kartı değiştirilebilir.","Replaceable batteries and PCMCIA card.");
  if(id==="palm")return T("İki AAA pil değiştirilebilir. RAM, pil gücüne bağlıdır.","Two replaceable AAA cells. RAM depends on battery power.");
  if(id==="htcdream")return T("Pil ve microSD değişir. Dahili flaş lehimli.","Replaceable battery and microSD. Internal flash is soldered.");
  if(replaceable.includes(id))return T("Pil paketi değiştirilebilir. Kart onarımı servis gerektirir.","Replaceable battery pack. Board repairs require service.");
  if(sealed.includes(id))return T("Pil için servis gerekir. Depolama kapasitesi fabrikada belirlenir.","Battery service required. Storage capacity is set at the factory.");
  if(id==="iphone18")return T("Kavramsal kesit. Servis düzeni doğrulanmadı.","Concept cutaway. Service layout unverified.");
  if(["switch","switch2"].includes(id))return (id==="switch2"?"microSD Express":"microSD")+T(" oyun alanını genişletir. Kayıtlar ana ünitede."," expands game storage. Saves stay on the main unit.");
  if(["steamdeck","deckoled"].includes(id))return T("microSD takılabilir. Dahili M.2 SSD için servis gerekir.","Expandable via microSD. Internal M.2 SSD replacement requires service.");
  return "";
}
