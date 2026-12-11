// Deliberately bounded programs for two instruction-set demonstrations.
// PDP-8 addresses here use zero-page direct addressing. The program word,
// accumulator, memory and link are separate so DCA can clear AC after writing.
export function increment12(x) {
  const memory=new Uint16Array(4096);
  memory.set([0o7300,0o1010,0o1011,0o3012,0o7402]);
  memory[0o10]=x;memory[0o11]=1;
  let ac=0,link=0,pc=0;
  const trace=[];
  while(pc<5){
    const word=memory[pc++],addr=word&0o177;
    if(word===0o7402)break;
    if(word===0o7300)ac=link=0;
    else if((word>>9)===1){
      const sum=ac+memory[addr];
      link^=sum>>12;
      ac=sum&0o7777;
    }else if((word>>9)===3){
      memory[addr]=ac;ac=0;
    }
    trace.push({word,ac,link});
  }
  return {stored:memory[0o12],ac,link,trace};
}

// Intel 4004 LDM n, XCH R0, LDM 7, ADD R0, with carry initially clear.
export function addNibble(x) {
  let acc=0,r0=0,carry=0;
  const code=[0xd0|x,0xb0,0xd7,0x80];
  for(const op of code){
    if(op>>4===0xd)acc=op&15;
    else if(op===0xb0)[r0,acc]=[acc,r0];
    else if(op===0x80){
      const sum=acc+r0+carry;
      acc=sum&15;carry=sum>>4;
    }
  }
  return {acc,r0,carry,code};
}
const octal=n=>n.toString(8).padStart(4,"0");
export const minis={
  pdp8:{
    title:"DEC PDP-8",input:["12 anahtarlı ön panel","12-switch front panel"],core:["İşlem ve çekirdek bellek","Logic and core memory"],output:["Bağ ve bellek lambaları","Link and memory lamps"],
    feed:"switch",logic:"core",display:"lamps",example:4095,width:12,
    task:["On iki bitin sınırı","The twelve-bit limit"],
    steps:["Tüm anahtarları açarak 7777₈ gir. Sabit program bir ekler.","Set all switches to enter 7777₈. The fixed program adds one."],
    explanation:["TAD sonucunda 12 bit sıfırlanır ve bağ biti değişir. DCA sıfırı 0012₈ adresine yazar.",
      "TAD rolls the 12 bits to zero and toggles the link. DCA writes zero at 0012₈."],
    note:["1965 ailesi için masa modeli. CLA CLL, iki TAD, DCA ve HLT ile doğrudan adresleme. Sol lamba bağ bitidir. Tam komut kümesi ve ön panel çevrimleri yok.",
      "Desk model of the 1965 family. Direct addressing with CLA CLL, two TADs, DCA and HLT. Left lamp is the link. Full instruction set and panel cycles omitted."],
    run(n){
      const {stored,link}=increment12(n);
      return {trace:"TAD "+octal(n)+"₈ + 1 → DCA 0012₈\nL = "+link+" · M[0012] = "+octal(stored)+"₈",value:link*4096+stored};
    }
  },
  i4004:{
    title:"Intel 4004",input:["ROM komutları","ROM instructions"],core:["16 bacaklı işlemci","16-pin processor"],output:["Elde ve akümülatör","Carry and accumulator"],
    feed:"switch",logic:"chip",display:"lamps",example:9,
    task:["Dört bit ve elde","Four bits and carry"],
    steps:["1001 ile 9 gir. R0’a aktar ve 7 ile topla.","Enter 9 as 1001. Exchange into R0 and add 7."],
    explanation:["9 + 7 = 16. Dört bitlik akümülatör sıfır olur. Beşinci lamba elde bitidir.",
      "9 + 7 = 16. The four-bit accumulator wraps to zero. The fifth lamp is carry."],
    note:["4004’ün dört komut baytı örnek olarak yürütülür. Anahtarlar ROM sabitini seçer. Lamba dizisi ders göstergesidir. MCS-4 veri yolu zamanlaması yok.",
      "Executes four sample 4004 instruction bytes. Switches select the ROM literal. Lamps are teaching indicators. MCS-4 bus timing omitted."],
    run(n){
      const {code,acc,carry}=addNibble(n);
      return {trace:code.map(b=>b.toString(16).toUpperCase()).join(" ")+"\nCY = "+carry+" · A = "+acc,value:carry*16+acc};
    }
  },
};
