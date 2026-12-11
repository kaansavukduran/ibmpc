// Fixed teaching programs. A trace records the input, an intermediate result
// and the output. These do not accept machine code or reproduce full machines.
export const profiles={
  hollerith:{
    title:"Hollerith", input:["Delikli kart","Punched card"], core:["Kontaklar","Contacts"], output:["Sayaç","Counter"],
    feed:"card", logic:"pins", display:"dial", example:13,
    task:["Dört kayıt","Four records"],
    steps:["Karttaki dört sütundan üçünü del. Örnek giriş 1101.","Punch three of the four columns. Try 1101."],
    explanation:["Her delik bir kontağı kapatır. Dört kaydın üçünde işaret varsa toplam 3 olur.",
      "Each hole closes a contact. A mark in three of four records gives a total of 3."],
    note:["1890 sayımından esinlenen dört kayıtlık tek alan örneği. Özgün kart yerleşimi ve elektrik devresi gösterilmez.",
      "A one-field, four-record exercise inspired by the 1890 census. Original card layout and circuitry omitted."],
    run(n){
      const pulses=bits(n).split("").map(Number);
      return {trace:pulses.join(" + "),value:pulses.reduce((a,b)=>a+b,0)};
    }
  },
  z3:{
    title:"Zuse Z3", input:["Program filmi","Program film"], core:["Röle dizisi","Relay bank"], output:["Sonuç lambaları","Result lamps"],
    feed:"film",logic:"relay",display:"lamps",example:5,
    task:["Rölelerle iki katı","Double with relays"],
    steps:["Girişi 0101 yap. Şerit aynı değeri iki kez toplatacak.","Set 0101. The tape will add the value to itself."],
    explanation:["5 + 5 = 10. İkili gösterimde 0101 bir basamak sola kayarak 1010 olur.",
      "5 + 5 = 10. In binary 0101 moves one place left to become 1010."],
    note:["Sabit bir toplama komutu, dört bitlik tamsayı girişi ve beş sonuç lambası. Z3’ün 22 bitlik kayan nokta aritmetiği modellenmez.",
      "Fixed addition, four-bit integer input and five lamps. The Z3’s 22-bit floating-point arithmetic is omitted."],
    run(n){return {trace:bits(n)+" + "+bits(n),value:n+n};}
  },
};
export function bits(n,width=4){return n.toString(2).padStart(width,"0");}
export function execute(id,n){
  if(!Object.hasOwn(profiles,id)||!Number.isInteger(n)||n<0||n>15)throw new RangeError("Unknown machine or invalid input");
  return profiles[id].run(n);
}
