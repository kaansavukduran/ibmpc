// A byte travelling across a teaching board. Hardware labels identify a
// reference configuration. The visible probes are museum instrumentation.
export const micros={
 kim1:[1976,"KIM-1","MOS 6502","1 KB","6530","KIM-1",0x2a,"hex",
   "Tuş takımıyla girilen bir baytı iki onaltılık basamak halinde oku.","Read a keypad byte as two hexadecimal digits."],
 apple1:[1976,"Apple I","MOS 6502","4 KB","6820 PIA","Apple_I",0x41,"ascii",
   "Terminale giden A harfinin yedi bitlik kodunu izle.","Trace the seven-bit code for A on its way to a terminal."],
 atari800:[1979,"Atari 400 / 800","MOS 6502","8 KB","ANTIC / CTIA","Atari_8-bit_computers",0xa5,"pixels",
   "ANTIC ekran verisini bellekten okur. Tek renkli bir satırda bitleri izle.","ANTIC reads display data from memory. Trace bits in one monochrome row."],
 vic20:[1980,"VIC-20","MOS 6502","5 KB","VIC-I","VIC-20",0x03,"screen",
   "Ekran belleğinde bir karakter kodu seç. VIC-I bu kodla karakter desenini bulur.","Choose a screen code. The VIC-I uses it to find the character pattern."],
 zx81:[1981,"ZX81","Z80","1 KB","ULA","ZX81",38,"zx",
   "ZX81’de A harfinin kodu 38’dir. En düşük bit değişince karakteri izle.","A has code 38 on the ZX81. Watch how changing the low bit changes the glyph."],
 bbcmicro:[1981,"BBC Micro","MOS 6502","32 KB","Video ULA","BBC_Micro",170,"pixels",
   "Model B örneğinde MODE 0 satırının sekiz noktasını bir baytla göster.","Display eight dots of a MODE 0 row from one byte in the Model B example."],
 pc9801:[1982,"NEC PC-9801","µPD8086","128 KB","µPD7220","PC-98",75,"ascii",
   "16 bit işlemcili sistemde metin kodunun tek baytlık bölümünü izle.","Isolate one text-code byte in a system with a 16-bit processor."],
 msx:[1983,"MSX","Z80","32 KB","TMS9918A","MSX",77,"ascii",
   "MSX1 örneğinde karakter kodunun video belleğine gidişini izle.","Follow a character code into video memory in this MSX1 example."],
 cpc464:[1984,"Amstrad CPC 464","Z80","64 KB","Gate Array","Amstrad_CPC",204,"pixels",
   "MODE 2’de bir baytın sekiz tek renkli pikseli belirleyişini izle.","Watch one byte specify eight monochrome pixels in MODE 2."]
};
export function microCard(id,en){
 const [year,name,cpu,ram,io,ref,,,tr,english]=micros[id];
 return {id,year,name,kind:"pc",verified:false,sources:[["Wikipedia · "+name,"https://en.wikipedia.org/wiki/"+ref]],
   specs:[cpu,ram+" RAM",io],story:en?english:tr};
}
export function readByte(mode,n){
 if(mode==="ascii")return n>=32&&n<=126?String.fromCharCode(n):"·";
 if(mode==="screen")return n>=1&&n<=26?String.fromCharCode(64+n):"·";
 if(mode==="zx")return n>=38&&n<=63?String.fromCharCode(27+n):"·";
 if(mode==="pixels")return n.toString(2).padStart(8,"0").replaceAll("0","□").replaceAll("1","■");
 return n.toString(16).toUpperCase().padStart(2,"0");
}
