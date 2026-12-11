import { minis } from "./minis.js";
// Fixed teaching programs. A trace records the input, an intermediate result
// and the output. These do not accept machine code or reproduce full machines.
export const profiles={
  ...minis,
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
  colossus:{
    title:"Colossus",input:["Kâğıt şerit","Paper tape"],core:["Karşılaştırma tüpleri","Comparison valves"],output:["Eşleşme sayacı","Match counter"],
    feed:"film",logic:"tube",display:"dial",example:11,
    task:["Eşleşen darbeler","Matching pulses"],
    steps:["1011 şeridini seç. Sabit desen 1010.","Select tape 1011. The fixed pattern is 1010."],
    explanation:["Dört konumun üçü aynı. Sayaç yalnızca eşleşen darbelerde ilerler.","Three of four positions agree. The counter advances only on matching pulses."],
    note:["Dört darbelik karşılaştırma örneği. Özgün makinenin şerit hızı ve devreleri modellenmez.",
      "A four-pulse comparison exercise. Original tape speed and circuitry are omitted."],
    run(n){
      const matches=bits(n).split("").map((b,i)=>Number(b==="1010"[i]));
      return {trace:bits(n)+" ≟ 1010 → "+matches.join(""),value:matches.reduce((a,b)=>a+b,0)};
    }
  },
  eniac:{
    title:"ENIAC",input:["Sabit ayarı","Constant setting"],core:["Onluk akümülatör","Decimal accumulator"],output:["Birler sayacı","Units counter"],
    feed:"switch",logic:"tube",display:"dial",example:8,
    task:["Onluk taşma","Decimal overflow"],
    steps:["1000 ile 8 gir. Sabit 7 eklenecek.","Enter 8 as 1000. The fixed addend is 7."],
    explanation:["8 + 7 = 15. Birler 5, elde 1 olur.","8 + 7 = 15. The units digit is 5 and the carry is 1."],
    note:["Dört giriş anahtarı ders arayüzüdür. Onluk toplamın yalnızca birler hanesi kadrana gider. Tam pano ve kablolar gösterilmez.",
      "The four switches are teaching controls. The dial shows only the decimal units digit. Full panels and wiring are omitted."],
    run(n){const sum=n+7;return {trace:n+" + 7 = "+sum+" → "+Math.floor(sum/10)+" × 10 + "+sum%10,value:sum%10};}
  },
  baby:{
    title:"Manchester Baby",input:["Bellek anahtarları","Memory switches"],core:["Akümülatör","Accumulator"],output:["Bellek izleri","Memory traces"],
    feed:"switch",logic:"tube",display:"crt",example:3,
    task:["Saklı program","Stored program"],
    steps:["0011 ile X adresine 3 yaz. Komutlar LDN X ve STO Y.","Store 3 at X with 0011. The instructions are LDN X and STO Y."],
    explanation:["LDN akümülatöre −3 yükler. STO değeri Y’ye yazar. Alttaki beş bit 11101 olur.",
      "LDN loads −3 into the accumulator. STO writes it to Y. The low five bits are 11101."],
    note:["Saklı iki komutun etkisi hesaplanır. Çıkış, 32 bitlik sözcüğün düşük beş bitinin işaretsiz değeridir. Bellek izi şematiktir.",
      "Two stored instructions are evaluated. The output is the unsigned low five bits of the 32-bit word. Schematic memory trace."],
    run(n){
      const memory={X:n,Y:0};
      let acc=0;
      for(const [op,key] of [["LDN","X"],["STO","Y"]]){
        if(op==="LDN")acc=-memory[key];
        if(op==="STO")memory[key]=acc;
      }
      return {trace:"LDN X → STO Y · Y = "+memory.Y,value:memory.Y&31};
    }
  },
  edsac:{
    title:"EDSAC",input:["Şerit okuyucu","Tape reader"],core:["Toplayıcı","Adder"],output:["Çıkış göstergesi","Readout"],
    feed:"film",logic:"tube",display:"lamps",example:6,
    task:["Topla ve sakla","Add and store"],
    steps:["0110 ile 6 gir. A, A, T dizisini izle.","Enter 6 with 0110. Follow the A, A, T sequence."],
    explanation:["A komutları 6 ve 3 ekler. T toplamı saklar ve akümülatörü temizler.","Two A orders add 6 and 3. T stores the total and clears the accumulator."],
    note:["İki toplama ve bir saklama işlemi. Çıkış için beş ders lambası kullanılır. Gecikme hattı ve yazıcı gösterilmez.",
      "Two additions and a transfer. Five teaching lamps display the output. Delay lines and teleprinter are omitted."],
    run(n){
      const memory=[n,3,0];
      let acc=0;
      for(const [op,addr] of [["A",0],["A",1],["T",2]]){
        if(op==="A")acc+=memory[addr];
        if(op==="T"){memory[addr]=acc;acc=0;}
      }
      return {trace:"A "+n+" → A 3 → T · ACC = "+acc,value:memory[2]};
    }
  },
};
export function bits(n,width=4){return n.toString(2).padStart(width,"0");}
export function execute(id,n){
  if(!Object.hasOwn(profiles,id)||!Number.isInteger(n)||n<0||n>=2**(profiles[id].width??4))throw new RangeError("Unknown machine or invalid input");
  return profiles[id].run(n);
}
