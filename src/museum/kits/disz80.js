// Zilog Z80 disassembler for the museum's CPU window (plan F4.4), decoded by the same bit fields as z80.js,
// with a plain explanation of the common instructions in Turkish and English.
import { hx } from "./dis6502.js";

const R = ["B", "C", "D", "E", "H", "L", "(HL)", "A"];
const RP = ["BC", "DE", "HL", "SP"], RP2 = ["BC", "DE", "HL", "AF"];
const CC = ["NZ", "Z", "NC", "C", "PO", "PE", "P", "M"];
const ALU = ["ADD A,", "ADC A,", "SUB ", "SBC A,", "AND ", "XOR ", "OR ", "CP "];
const ROT = ["RLC", "RRC", "RL", "RR", "SLA", "SRA", "SLL", "SRL"];
const X0Z7 = ["RLCA", "RRCA", "RLA", "RRA", "DAA", "CPL", "SCF", "CCF"];
const BLI = [["LDI", "CPI", "INI", "OUTI"], ["LDD", "CPD", "IND", "OUTD"], ["LDIR", "CPIR", "INIR", "OTIR"], ["LDDR", "CPDR", "INDR", "OTDR"]];

/** peek(addr) -> byte. Returns { len, text, mn }. */
export function disZ80(peek, addr) {
  let a = addr;
  const b = () => peek((a++) & 0xffff) ?? 0;
  const w = () => { const lo = b(); return lo | (b() << 8); };
  const sd = (v) => (v << 24) >> 24;
  let op = b(), idx = "";
  while (op === 0xdd || op === 0xfd) { idx = op === 0xdd ? "IX" : "IY"; op = b(); }
  let d = 0, haveD = false;
  const hlName = () => idx || "HL";
  const reg = (r) => {
    if (r === 6) { if (idx) { if (!haveD) { d = sd(b()); haveD = true; } return `(${idx}${d < 0 ? "-" : "+"}$${hx(Math.abs(d))})`; } return "(HL)"; }
    if (idx && (r === 4 || r === 5)) return idx + (r === 4 ? "H" : "L");
    return R[r];
  };
  const rp = (p) => (p === 2 ? hlName() : RP[p]);
  const rp2 = (p) => (p === 2 ? hlName() : RP2[p]);
  let text;
  if (op === 0xcb) {
    if (idx) { d = sd(b()); haveD = true; }
    const o = b(), x = o >> 6, y = (o >> 3) & 7, z = o & 7;
    const t = idx ? reg(6) : R[z];
    text = x === 0 ? `${ROT[y]} ${t}` : `${["", "BIT", "RES", "SET"][x]} ${y},${t}`;
  } else if (op === 0xed) {
    const o = b(), x = o >> 6, y = (o >> 3) & 7, z = o & 7, p = y >> 1, q = y & 1;
    if (x === 1) {
      text = [
        () => (y === 6 ? "IN (C)" : `IN ${R[y]},(C)`), () => (y === 6 ? "OUT (C),0" : `OUT (C),${R[y]}`),
        () => `${q ? "ADC" : "SBC"} HL,${RP[p]}`, () => { const n = w(); return q ? `LD ${RP[p]},($${hx(n, 4)})` : `LD ($${hx(n, 4)}),${RP[p]}`; },
        () => "NEG", () => (y === 1 ? "RETI" : "RETN"), () => `IM ${[0, 0, 1, 2][y & 3]}`,
        () => ["LD I,A", "LD R,A", "LD A,I", "LD A,R", "RRD", "RLD", "NOP", "NOP"][y],
      ][z]();
    } else if (x === 2 && y >= 4 && z <= 3) text = BLI[y - 4][z];
    else text = `.DB $ED,$${hx(o)}`;
  } else {
    const x = op >> 6, y = (op >> 3) & 7, z = op & 7, p = y >> 1, q = y & 1;
    if (x === 1) text = op === 0x76 ? "HALT" : `LD ${(y === 6 || z === 6) && idx ? (y === 6 ? reg(6) : R[y]) : reg(y)},${(y === 6 || z === 6) && idx ? (z === 6 ? reg(6) : R[z]) : reg(z)}`;
    else if (x === 2) text = ALU[y] + reg(z);
    else if (x === 0) {
      text = [
        () => { if (y === 0) return "NOP"; if (y === 1) return "EX AF,AF'"; const e = sd(b()); const t = `$${hx((a + e) & 0xffff, 4)}`; return y === 2 ? `DJNZ ${t}` : y === 3 ? `JR ${t}` : `JR ${CC[y - 4]},${t}`; },
        () => (q ? `ADD ${hlName()},${rp(p)}` : `LD ${rp(p)},$${hx(w(), 4)}`),
        () => { if (p < 2) return q ? `LD A,(${RP[p]})` : `LD (${RP[p]}),A`; const n = `($${hx(w(), 4)})`; return p === 2 ? (q ? `LD ${hlName()},${n}` : `LD ${n},${hlName()}`) : q ? `LD A,${n}` : `LD ${n},A`; },
        () => `${q ? "DEC" : "INC"} ${rp(p)}`, () => `INC ${reg(y)}`, () => `DEC ${reg(y)}`,
        () => { const r = reg(y); return `LD ${r},$${hx(b())}`; }, () => X0Z7[y],
      ][z]();
    } else {
      text = [
        () => `RET ${CC[y]}`,
        () => (!q ? `POP ${rp2(p)}` : ["RET", "EXX", `JP (${hlName()})`, `LD SP,${hlName()}`][p]),
        () => `JP ${CC[y]},$${hx(w(), 4)}`,
        () => [() => `JP $${hx(w(), 4)}`, () => "CB", () => `OUT ($${hx(b())}),A`, () => `IN A,($${hx(b())})`, () => `EX (SP),${hlName()}`, () => "EX DE,HL", () => "DI", () => "EI"][y](),
        () => `CALL ${CC[y]},$${hx(w(), 4)}`,
        () => (!q ? `PUSH ${rp2(p)}` : p === 0 ? `CALL $${hx(w(), 4)}` : "?"),
        () => ALU[y] + `$${hx(b())}`,
        () => `RST $${hx(y * 8)}`,
      ][z]();
    }
  }
  return { len: (a - addr) & 0xffff || 1, text, mn: text.split(" ")[0] };
}

const G = {
  LD: ["Kopyala: sağdaki değeri soldakine yaz.", "Copy: the right-hand value goes into the left."],
  ADD: ["Topla, sonucu soldakine yaz.", "Add and put the result on the left."],
  ADC: ["Elde bayrağıyla birlikte topla.", "Add together with the carry flag."],
  SUB: ["A'dan çıkar.", "Subtract from A."], SBC: ["Elde bayrağıyla birlikte çıkar.", "Subtract together with the carry flag."],
  AND: ["A ile bit bit VE.", "Bitwise AND with A."], OR: ["A ile bit bit VEYA.", "Bitwise OR with A."], XOR: ["A ile özel VEYA (XOR A, A'yı sıfırlar).", "Exclusive OR with A (XOR A clears A)."],
  CP: ["A ile karşılaştır: sonuç yalnız bayraklara gider.", "Compare with A: only the flags change."],
  INC: ["Bir artır.", "Add one."], DEC: ["Bir azalt.", "Subtract one."],
  JP: ["Bu adrese atla.", "Jump to this address."], JR: ["Yakına atla (göreli).", "Jump nearby (relative)."],
  DJNZ: ["B'yi bir azalt; sıfır değilse atla. Hazır döngü komutu.", "Decrease B; jump if it is not zero. A ready-made loop."],
  CALL: ["Alt programı çağır: dönüş adresi yığına gider.", "Call a subroutine: the return address goes on the stack."],
  RET: ["Alt programdan dön.", "Return from the subroutine."],
  RST: ["ROM'daki sabit bir adresi çağır. Spectrum'da RST $10, A'daki karakteri ekrana yazar.", "Call a fixed ROM address. On the Spectrum, RST $10 prints the character in A."],
  PUSH: ["Yığına koy.", "Push onto the stack."], POP: ["Yığından al.", "Pop from the stack."],
  HALT: ["Bir kesme gelene kadar bekle.", "Wait until an interrupt comes."], NOP: ["Hiçbir şey yapma.", "Do nothing."],
  EX: ["İki değeri yer değiştir.", "Swap two values."], EXX: ["BC, DE, HL'yi yedek takımla değiştir.", "Swap BC, DE, HL with the spare set."],
  LDIR: ["HL'den DE'ye BC bayt kopyala: tek komutta blok taşıma.", "Copy BC bytes from HL to DE: a block move in one instruction."],
  BIT: ["Bir biti sına: sonuç Z bayrağına.", "Test one bit: the result goes to Z."], SET: ["Bir biti 1 yap.", "Set one bit."], RES: ["Bir biti 0 yap.", "Clear one bit."],
  DI: ["Kesmeleri kapat.", "Disable interrupts."], EI: ["Kesmeleri aç.", "Enable interrupts."],
  IN: ["Bir giriş kapısından oku (klavye, kaset).", "Read an input port (keyboard, tape)."], OUT: ["Bir çıkış kapısına yaz (çerçeve rengi, ses).", "Write an output port (border colour, sound)."],
};
export function glossZ80(x, en) {
  const g = G[x.mn];
  return g ? g[en ? 1 : 0] : en ? "A Z80 instruction." : "Bir Z80 komutu.";
}
