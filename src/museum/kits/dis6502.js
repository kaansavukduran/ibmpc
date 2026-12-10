// MOS 6502 disassembler for the museum's CPU window (NES), with a plain explanation of each instruction.
// Only the 151 documented opcodes; anything else shows as a data byte.
export const hx = (v, w = 2) => v.toString(16).toUpperCase().padStart(w, "0");

// mode: imp acc imm zp zpx zpy abs abx aby ind izx izy rel
export const OPS = {};
const def = (mn, list) => list.split(" ").forEach((x) => { const [op, mode] = x.split(":"); OPS[parseInt(op, 16)] = [mn, mode]; });
def("ADC", "69:imm 65:zp 75:zpx 6D:abs 7D:abx 79:aby 61:izx 71:izy");
def("AND", "29:imm 25:zp 35:zpx 2D:abs 3D:abx 39:aby 21:izx 31:izy");
def("ASL", "0A:acc 06:zp 16:zpx 0E:abs 1E:abx");
def("BCC", "90:rel"); def("BCS", "B0:rel"); def("BEQ", "F0:rel"); def("BMI", "30:rel");
def("BNE", "D0:rel"); def("BPL", "10:rel"); def("BVC", "50:rel"); def("BVS", "70:rel");
def("BIT", "24:zp 2C:abs");
def("BRK", "00:imp");
def("CLC", "18:imp"); def("CLD", "D8:imp"); def("CLI", "58:imp"); def("CLV", "B8:imp");
def("CMP", "C9:imm C5:zp D5:zpx CD:abs DD:abx D9:aby C1:izx D1:izy");
def("CPX", "E0:imm E4:zp EC:abs"); def("CPY", "C0:imm C4:zp CC:abs");
def("DEC", "C6:zp D6:zpx CE:abs DE:abx"); def("DEX", "CA:imp"); def("DEY", "88:imp");
def("EOR", "49:imm 45:zp 55:zpx 4D:abs 5D:abx 59:aby 41:izx 51:izy");
def("INC", "E6:zp F6:zpx EE:abs FE:abx"); def("INX", "E8:imp"); def("INY", "C8:imp");
def("JMP", "4C:abs 6C:ind"); def("JSR", "20:abs");
def("LDA", "A9:imm A5:zp B5:zpx AD:abs BD:abx B9:aby A1:izx B1:izy");
def("LDX", "A2:imm A6:zp B6:zpy AE:abs BE:aby");
def("LDY", "A0:imm A4:zp B4:zpx AC:abs BC:abx");
def("LSR", "4A:acc 46:zp 56:zpx 4E:abs 5E:abx");
def("NOP", "EA:imp");
def("ORA", "09:imm 05:zp 15:zpx 0D:abs 1D:abx 19:aby 01:izx 11:izy");
def("PHA", "48:imp"); def("PHP", "08:imp"); def("PLA", "68:imp"); def("PLP", "28:imp");
def("ROL", "2A:acc 26:zp 36:zpx 2E:abs 3E:abx"); def("ROR", "6A:acc 66:zp 76:zpx 6E:abs 7E:abx");
def("RTI", "40:imp"); def("RTS", "60:imp");
def("SBC", "E9:imm E5:zp F5:zpx ED:abs FD:abx F9:aby E1:izx F1:izy");
def("SEC", "38:imp"); def("SED", "F8:imp"); def("SEI", "78:imp");
def("STA", "85:zp 95:zpx 8D:abs 9D:abx 99:aby 81:izx 91:izy");
def("STX", "86:zp 96:zpy 8E:abs"); def("STY", "84:zp 94:zpx 8C:abs");
def("TAX", "AA:imp"); def("TAY", "A8:imp"); def("TSX", "BA:imp"); def("TXA", "8A:imp"); def("TXS", "9A:imp"); def("TYA", "98:imp");
export const OPCODE_COUNT = Object.keys(OPS).length;

export const LEN = { imp: 1, acc: 1, imm: 2, zp: 2, zpx: 2, zpy: 2, rel: 2, izx: 2, izy: 2, abs: 3, abx: 3, aby: 3, ind: 3 };

/** peek(addr) -> byte or null (unknown, e.g. an I/O register that must not be read). */
export function dis6502(peek, addr) {
  const op = peek(addr);
  const e = op == null ? null : OPS[op];
  if (!e) return { len: 1, text: `.DB $${op == null ? "??" : hx(op)}`, op };
  const [mn, mode] = e, len = LEN[mode];
  const b1 = peek((addr + 1) & 0xffff) ?? 0, b2 = peek((addr + 2) & 0xffff) ?? 0, w = b1 | (b2 << 8);
  const o = {
    imp: "", acc: " A", imm: ` #$${hx(b1)}`, zp: ` $${hx(b1)}`, zpx: ` $${hx(b1)},X`, zpy: ` $${hx(b1)},Y`,
    abs: ` $${hx(w, 4)}`, abx: ` $${hx(w, 4)},X`, aby: ` $${hx(w, 4)},Y`, ind: ` ($${hx(w, 4)})`,
    izx: ` ($${hx(b1)},X)`, izy: ` ($${hx(b1)}),Y`, rel: ` $${hx((addr + 2 + ((b1 << 24) >> 24)) & 0xffff, 4)}`,
  }[mode];
  return { len, text: mn + o, op, mn, mode, target: mode === "rel" ? (addr + 2 + ((b1 << 24) >> 24)) & 0xffff : w };
}

// What each instruction does, in plain words. {o} is the operand as written.
const G = {
  LDA: ["A yazmacına {o} değerini yükle.", "Load {o} into register A."],
  LDX: ["X yazmacına {o} değerini yükle.", "Load {o} into register X."],
  LDY: ["Y yazmacına {o} değerini yükle.", "Load {o} into register Y."],
  STA: ["A'daki değeri {o} adresine yaz.", "Store A at address {o}."],
  STX: ["X'teki değeri {o} adresine yaz.", "Store X at address {o}."],
  STY: ["Y'deki değeri {o} adresine yaz.", "Store Y at address {o}."],
  ADC: ["A'ya {o} ve elde bayrağını ekle.", "Add {o} and the carry flag to A."],
  SBC: ["A'dan {o} çıkar (elde yoksa 1 daha).", "Subtract {o} from A (and 1 more if carry is clear)."],
  AND: ["A ile {o} arasında bit bit VE: ikisinde de 1 olan bitler kalır.", "Bitwise AND of A and {o}: only bits set in both stay."],
  ORA: ["A ile {o} arasında bit bit VEYA: birinde 1 olan bit 1 olur.", "Bitwise OR of A and {o}: a bit set in either becomes 1."],
  EOR: ["A ile {o} arasında özel VEYA: farklı olan bitler 1 olur.", "Exclusive OR of A and {o}: bits that differ become 1."],
  CMP: ["A'yı {o} ile karşılaştır: sonuç bayraklara yazılır, A değişmez.", "Compare A with {o}: the result goes to the flags, A stays."],
  CPX: ["X'i {o} ile karşılaştır.", "Compare X with {o}."],
  CPY: ["Y'yi {o} ile karşılaştır.", "Compare Y with {o}."],
  BIT: ["{o} adresindeki bitleri A ile sına; sadece bayraklar değişir.", "Test the bits at {o} against A; only the flags change."],
  INC: ["{o} adresindeki değeri 1 artır.", "Add 1 to the value at {o}."],
  DEC: ["{o} adresindeki değeri 1 azalt.", "Subtract 1 from the value at {o}."],
  INX: ["X'i 1 artır.", "Add 1 to X."], INY: ["Y'yi 1 artır.", "Add 1 to Y."],
  DEX: ["X'i 1 azalt.", "Subtract 1 from X."], DEY: ["Y'yi 1 azalt.", "Subtract 1 from Y."],
  ASL: ["{o} bitlerini sola kaydır: 2 ile çarpmak gibi.", "Shift the bits of {o} left: like multiplying by 2."],
  LSR: ["{o} bitlerini sağa kaydır: 2'ye bölmek gibi.", "Shift the bits of {o} right: like dividing by 2."],
  ROL: ["{o} bitlerini elde üzerinden sola döndür.", "Rotate the bits of {o} left through the carry."],
  ROR: ["{o} bitlerini elde üzerinden sağa döndür.", "Rotate the bits of {o} right through the carry."],
  JMP: ["{o} adresine atla: program oradan devam eder.", "Jump to {o}: the program continues there."],
  JSR: ["{o} adresindeki alt programı çağır; dönüş adresi yığına yazılır.", "Call the subroutine at {o}; the return address goes on the stack."],
  RTS: ["Alt programdan dön: dönüş adresi yığından okunur.", "Return from a subroutine: the return address comes off the stack."],
  RTI: ["Kesmeden dön (örneğin her karenin başındaki NMI'dan).", "Return from an interrupt (for example the NMI at the start of each frame)."],
  BEQ: ["Son sonuç sıfırsa (Z=1) {o} adresine dallan.", "Branch to {o} if the last result was zero (Z=1)."],
  BNE: ["Son sonuç sıfır değilse (Z=0) {o} adresine dallan.", "Branch to {o} if the last result was not zero (Z=0)."],
  BCC: ["Elde yoksa (C=0) {o} adresine dallan.", "Branch to {o} if carry is clear (C=0)."],
  BCS: ["Elde varsa (C=1) {o} adresine dallan.", "Branch to {o} if carry is set (C=1)."],
  BMI: ["Sonuç eksiyse (N=1) {o} adresine dallan.", "Branch to {o} if the result was negative (N=1)."],
  BPL: ["Sonuç artıysa (N=0) {o} adresine dallan.", "Branch to {o} if the result was positive (N=0)."],
  BVC: ["Taşma yoksa (V=0) {o} adresine dallan.", "Branch to {o} if there was no overflow (V=0)."],
  BVS: ["Taşma varsa (V=1) {o} adresine dallan.", "Branch to {o} on overflow (V=1)."],
  CLC: ["Elde bayrağını sıfırla.", "Clear the carry flag."], SEC: ["Elde bayrağını 1 yap.", "Set the carry flag."],
  CLI: ["Kesmelere izin ver.", "Allow interrupts."], SEI: ["Kesmeleri kapat.", "Block interrupts."],
  CLD: ["Ondalık kipi kapat (NES'in 6502'sinde bu kip zaten yok).", "Leave decimal mode (the NES's 6502 has no decimal mode anyway)."],
  SED: ["Ondalık kipi aç (NES'te etkisiz).", "Enter decimal mode (no effect on the NES)."],
  CLV: ["Taşma bayrağını sıfırla.", "Clear the overflow flag."],
  TAX: ["A'yı X'e kopyala.", "Copy A to X."], TAY: ["A'yı Y'ye kopyala.", "Copy A to Y."],
  TXA: ["X'i A'ya kopyala.", "Copy X to A."], TYA: ["Y'yi A'ya kopyala.", "Copy Y to A."],
  TSX: ["Yığın göstergesini X'e kopyala.", "Copy the stack pointer to X."], TXS: ["X'i yığın göstergesine kopyala.", "Copy X to the stack pointer."],
  PHA: ["A'yı yığına it.", "Push A onto the stack."], PLA: ["Yığından A'ya çek.", "Pull A from the stack."],
  PHP: ["Bayrakları yığına it.", "Push the flags onto the stack."], PLP: ["Bayrakları yığından çek.", "Pull the flags from the stack."],
  BRK: ["Yazılımla kesme: program durur ve kesme yordamına gider.", "Software interrupt: the program jumps to the interrupt routine."],
  NOP: ["Hiçbir şey yapma (2 saat çevrimi bekle).", "Do nothing (wait 2 clock cycles)."],
};
// Addresses a NES programmer meets all the time
const IO = { 0x2000: "PPUCTRL", 0x2001: "PPUMASK", 0x2002: "PPUSTATUS", 0x2005: "PPUSCROLL", 0x2006: "PPUADDR", 0x2007: "PPUDATA", 0x4014: "OAMDMA", 0x4015: "APU", 0x4016: "JOY1", 0x4000: "APU kare 1", 0x4001: "APU kare 1", 0x4002: "APU kare 1", 0x4003: "APU kare 1" };
const IO_EN = { "APU kare 1": "APU pulse 1" };

export function gloss6502(d, en) {
  if (!d.mn) return en ? "Not an instruction: probably data." : "Komut değil: büyük olasılıkla veri.";
  let o = d.text.slice(d.mn.length).trim();
  if (d.mode === "imm") o = `${o} (${parseInt(o.slice(2), 16)})`;
  if (d.mode === "acc") o = "A";
  let s = (G[d.mn] || ["", ""])[en ? 1 : 0].replace("{o}", o || "");
  const io = IO[d.target];
  if (io && ["abs", "abx", "aby"].includes(d.mode)) s = s.replace(/\.$/, "") + (en ? ` (${IO_EN[io] || io}: a NES hardware register).` : ` (${io}: NES donanım yazmacı).`);
  return s;
}
