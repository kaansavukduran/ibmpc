// Small Intel 8080 disassembler for the CPU window: returns { len, text, op } for the instruction at addr.
const R = ["B", "C", "D", "E", "H", "L", "M", "A"];
const RP = ["B", "D", "H", "SP"];
const ALU = ["ADD", "ADC", "SUB", "SBB", "ANA", "XRA", "ORA", "CMP"];
const ALUI = ["ADI", "ACI", "SUI", "SBI", "ANI", "XRI", "ORI", "CPI"];
const CC = ["NZ", "Z", "NC", "C", "PO", "PE", "P", "M"];
const MISC = { 0x07: "RLC", 0x0f: "RRC", 0x17: "RAL", 0x1f: "RAR", 0x27: "DAA", 0x2f: "CMA", 0x37: "STC", 0x3f: "CMC",
  0xc9: "RET", 0xd9: "*RET", 0xe3: "XTHL", 0xeb: "XCHG", 0xe9: "PCHL", 0xf9: "SPHL", 0xf3: "DI", 0xfb: "EI", 0x76: "HLT" };

const hx = (v, n) => v.toString(16).toUpperCase().padStart(n, "0");

export function dis8080(mem, addr) {
  const op = mem[addr & 0xffff], b1 = mem[(addr + 1) & 0xffff], b2 = mem[(addr + 2) & 0xffff];
  const d8 = `${hx(b1, 2)}h`, a16 = `${hx(b1 | (b2 << 8), 4)}h`;
  const r = (s, len = 1) => ({ len, text: s, op });
  if (MISC[op]) return r(MISC[op]);
  if (op >= 0x40 && op < 0x80) return r(`MOV ${R[(op >> 3) & 7]},${R[op & 7]}`);
  if (op >= 0x80 && op < 0xc0) return r(`${ALU[(op >> 3) & 7]} ${R[op & 7]}`);
  const y = (op >> 3) & 7, p = (op >> 4) & 3, z = op & 7, q = (op >> 3) & 1;
  if (op < 0x40) {
    switch (z) {
      case 0: return r(op ? "*NOP" : "NOP");
      case 1: return q ? r(`DAD ${RP[p]}`) : r(`LXI ${RP[p]},${a16}`, 3);
      case 2: return [r("STAX B"), r("LDAX B"), r("STAX D"), r("LDAX D"), r(`SHLD ${a16}`, 3), r(`LHLD ${a16}`, 3), r(`STA ${a16}`, 3), r(`LDA ${a16}`, 3)][y];
      case 3: return r(`${q ? "DCX" : "INX"} ${RP[p]}`);
      case 4: return r(`INR ${R[y]}`);
      case 5: return r(`DCR ${R[y]}`);
      case 6: return r(`MVI ${R[y]},${d8}`, 2);
    }
  }
  switch (z) {
    case 0: return r(`R${CC[y]}`);
    case 1: return r(`POP ${p === 3 ? "PSW" : RP[p]}`);
    case 2: return r(`J${CC[y]} ${a16}`, 3);
    case 3: return op === 0xc3 ? r(`JMP ${a16}`, 3) : op === 0xcb ? r(`*JMP ${a16}`, 3) : op === 0xd3 ? r(`OUT ${d8}`, 2) : r(`IN ${d8}`, 2);
    case 4: return r(`C${CC[y]} ${a16}`, 3);
    case 5: return q ? r(`${op === 0xcd ? "CALL" : "*CALL"} ${a16}`, 3) : r(`PUSH ${p === 3 ? "PSW" : RP[p]}`);
    case 6: return r(`${ALUI[y]} ${d8}`, 2);
    default: return r(`RST ${y}`);
  }
}

// One-line plain explanation of an instruction, Turkish and English.
const GLOSS = {
  MOV: ["bir yazmaçtaki değeri diğerine kopyala", "copy one register into another"],
  MVI: ["yazmaca sabit bir sayı koy", "put a constant into a register"],
  LDA: ["bellekteki baytı A'ya oku", "read a memory byte into A"],
  STA: ["A'yı belleğe yaz", "write A to memory"],
  LDAX: ["BC/DE'nin gösterdiği baytı A'ya oku", "read the byte BC/DE points at into A"],
  STAX: ["A'yı BC/DE'nin gösterdiği yere yaz", "write A where BC/DE points"],
  LXI: ["yazmaç çiftine 16 bitlik sayı koy", "load a 16-bit number into a register pair"],
  LHLD: ["bellekten HL'ye 16 bit oku", "read 16 bits from memory into HL"],
  SHLD: ["HL'yi belleğe yaz", "write HL to memory"],
  ADD: ["A'ya ekle", "add to A"], ADC: ["A'ya eldeyle ekle", "add to A with carry"],
  SUB: ["A'dan çıkar", "subtract from A"], SBB: ["A'dan ödünçle çıkar", "subtract from A with borrow"],
  ANA: ["A ile VE (AND)", "AND with A"], XRA: ["A ile özel VEYA (XOR)", "XOR with A"],
  ORA: ["A ile VEYA (OR)", "OR with A"], CMP: ["A ile karşılaştır (sonucu bayraklara yaz)", "compare with A (result goes to flags)"],
  ADI: ["A'ya sabit ekle", "add a constant to A"], SUI: ["A'dan sabit çıkar", "subtract a constant from A"],
  ANI: ["A ile sabiti VE'le", "AND A with a constant"], ORI: ["A ile sabiti VEYA'la", "OR A with a constant"],
  XRI: ["A ile sabiti XOR'la", "XOR A with a constant"], CPI: ["A'yı sabitle karşılaştır", "compare A with a constant"],
  ACI: ["A'ya sabiti eldeyle ekle", "add a constant to A with carry"], SBI: ["A'dan sabiti ödünçle çıkar", "subtract a constant with borrow"],
  INR: ["1 artır", "add 1"], DCR: ["1 azalt", "subtract 1"], INX: ["yazmaç çiftini 1 artır", "add 1 to a register pair"],
  DCX: ["yazmaç çiftini 1 azalt", "subtract 1 from a register pair"], DAD: ["yazmaç çiftini HL'ye ekle", "add a register pair to HL"],
  JMP: ["şu adrese atla", "jump to an address"], CALL: ["alt programı çağır (dönüş adresi yığına)", "call a subroutine (return address on the stack)"],
  RET: ["alt programdan dön", "return from a subroutine"], PUSH: ["yığına koy", "push onto the stack"], POP: ["yığından al", "pop from the stack"],
  HLT: ["dur: işlemci bekler", "halt: the processor waits"], NOP: ["hiçbir şey yapma", "do nothing"],
  XCHG: ["DE ile HL'yi değiştir", "swap DE and HL"], IN: ["giriş kapısından oku (ön panelde anahtarlar)", "read an input port (the sense switches on the panel)"],
  OUT: ["çıkış kapısına yaz", "write an output port"], CMA: ["A'nın bitlerini ters çevir", "invert the bits of A"],
  RLC: ["A'yı sola döndür", "rotate A left"], RAL: ["A'yı eldeyle sola döndür", "rotate A left through carry"],
  RAR: ["A'yı eldeyle sağa döndür", "rotate A right through carry"], RST: ["sabit adresteki kısa alt programı çağır", "call a fixed short routine"],
  DI: ["kesmeleri kapat", "disable interrupts"], EI: ["kesmeleri aç", "enable interrupts"], DAA: ["A'yı ondalık düzelt", "decimal-adjust A"],
  STC: ["elde bayrağını 1 yap", "set the carry flag"], CMC: ["elde bayrağını ters çevir", "flip the carry flag"],
  PCHL: ["HL'deki adrese atla", "jump to the address in HL"], SPHL: ["HL'yi yığın göstergesine koy", "copy HL into SP"],
  XTHL: ["HL ile yığının tepesini değiştir", "swap HL with the top of the stack"], RRC: ["A'yı sağa döndür", "rotate A right"],
};
export function gloss(text, en) {
  const m = text.replace("*", "").split(" ")[0];
  let g = GLOSS[m];
  if (!g && /^J/.test(m)) g = ["koşul doğruysa atla", "jump if the condition holds"];
  if (!g && /^C/.test(m)) g = ["koşul doğruysa çağır", "call if the condition holds"];
  if (!g && /^R/.test(m)) g = ["koşul doğruysa dön", "return if the condition holds"];
  return g ? g[en ? 1 : 0] : "";
}
export { hx };
