// Sharp SM83 (the Game Boy's CPU, a cousin of the Intel 8080 and Zilog Z80) disassembler for the CPU window,
// with a plain explanation of each instruction. Operand notation: d8 / d16 = number, a8 / a16 = address, r8 = jump offset.
import { hx } from "./dis6502.js";
export { hx };

const R = ["B", "C", "D", "E", "H", "L", "(HL)", "A"];
const MAIN = {};
"00 NOP|01 LD BC,d16|02 LD (BC),A|03 INC BC|04 INC B|05 DEC B|06 LD B,d8|07 RLCA|08 LD (a16),SP|09 ADD HL,BC|0A LD A,(BC)|0B DEC BC|0C INC C|0D DEC C|0E LD C,d8|0F RRCA|10 STOP|11 LD DE,d16|12 LD (DE),A|13 INC DE|14 INC D|15 DEC D|16 LD D,d8|17 RLA|18 JR r8|19 ADD HL,DE|1A LD A,(DE)|1B DEC DE|1C INC E|1D DEC E|1E LD E,d8|1F RRA|20 JR NZ,r8|21 LD HL,d16|22 LD (HL+),A|23 INC HL|24 INC H|25 DEC H|26 LD H,d8|27 DAA|28 JR Z,r8|29 ADD HL,HL|2A LD A,(HL+)|2B DEC HL|2C INC L|2D DEC L|2E LD L,d8|2F CPL|30 JR NC,r8|31 LD SP,d16|32 LD (HL-),A|33 INC SP|34 INC (HL)|35 DEC (HL)|36 LD (HL),d8|37 SCF|38 JR C,r8|39 ADD HL,SP|3A LD A,(HL-)|3B DEC SP|3C INC A|3D DEC A|3E LD A,d8|3F CCF|C0 RET NZ|C1 POP BC|C2 JP NZ,a16|C3 JP a16|C4 CALL NZ,a16|C5 PUSH BC|C6 ADD A,d8|C7 RST $00|C8 RET Z|C9 RET|CA JP Z,a16|CC CALL Z,a16|CD CALL a16|CE ADC A,d8|CF RST $08|D0 RET NC|D1 POP DE|D2 JP NC,a16|D4 CALL NC,a16|D5 PUSH DE|D6 SUB d8|D7 RST $10|D8 RET C|D9 RETI|DA JP C,a16|DC CALL C,a16|DE SBC A,d8|DF RST $18|E0 LDH (a8),A|E1 POP HL|E2 LD ($FF00+C),A|E5 PUSH HL|E6 AND d8|E7 RST $20|E8 ADD SP,r8|E9 JP HL|EA LD (a16),A|EE XOR d8|EF RST $28|F0 LDH A,(a8)|F1 POP AF|F2 LD A,($FF00+C)|F3 DI|F5 PUSH AF|F6 OR d8|F7 RST $30|F8 LD HL,SP+r8|F9 LD SP,HL|FA LD A,(a16)|FB EI|FE CP d8|FF RST $38"
  .split("|").forEach((x) => { MAIN[parseInt(x.slice(0, 2), 16)] = x.slice(3); });
for (let i = 0x40; i < 0x80; i++) MAIN[i] = i === 0x76 ? "HALT" : `LD ${R[(i >> 3) & 7]},${R[i & 7]}`;
const ALU = ["ADD A,", "ADC A,", "SUB ", "SBC A,", "AND ", "XOR ", "OR ", "CP "];
for (let i = 0x80; i < 0xc0; i++) MAIN[i] = ALU[(i >> 3) & 7] + R[i & 7];
const ROT = ["RLC", "RRC", "RL", "RR", "SLA", "SRA", "SWAP", "SRL"];
const cb = (op) => (op < 0x40 ? `${ROT[op >> 3]} ${R[op & 7]}` : `${["BIT", "RES", "SET"][(op >> 6) - 1]} ${(op >> 3) & 7},${R[op & 7]}`);
export const OPCODE_COUNT = Object.keys(MAIN).length + 1 + 256; // + the CB prefix and its 256 instructions

/** peek(addr) -> byte or null. */
export function disSM83(peek, addr) {
  const op = peek(addr);
  if (op == null) return { len: 1, text: "DB $??", op };
  if (op === 0xcb) { const o2 = peek((addr + 1) & 0xffff) ?? 0; const t = cb(o2); return { len: 2, text: t, op, mn: t.split(" ")[0] }; }
  const tpl = MAIN[op];
  if (!tpl) return { len: 1, text: `DB $${hx(op)}`, op };
  const b1 = peek((addr + 1) & 0xffff) ?? 0, b2 = peek((addr + 2) & 0xffff) ?? 0, w = b1 | (b2 << 8);
  let len = 1, target;
  let text = tpl.replace(/d16|a16|d8|a8|r8/, (k) => {
    if (k === "d16" || k === "a16") { len = 3; target = w; return `$${hx(w, 4)}`; }
    len = 2;
    if (k === "a8") { target = 0xff00 | b1; return `$${hx(0xff00 | b1, 4)}`; }
    if (k === "r8") { const off = (b1 << 24) >> 24; if (tpl.startsWith("JR")) { target = (addr + 2 + off) & 0xffff; return `$${hx(target, 4)}`; } return String(off); }
    return `$${hx(b1)}`;
  });
  if (op === 0x10) len = 2; // STOP is followed by a zero byte
  return { len, text, op, mn: text.split(" ")[0], target };
}

// I/O registers a Game Boy programmer meets all the time
const IO = {
  0xff00: ["JOYP: tuş takımı", "JOYP: joypad"], 0xff0f: ["IF: bekleyen kesmeler", "IF: pending interrupts"], 0xffff: ["IE: açık kesmeler", "IE: enabled interrupts"],
  0xff40: ["LCDC: ekran denetimi", "LCDC: display control"], 0xff41: ["STAT: ekran durumu", "STAT: display status"], 0xff42: ["SCY: dikey kaydırma", "SCY: vertical scroll"],
  0xff43: ["SCX: yatay kaydırma", "SCX: horizontal scroll"], 0xff44: ["LY: şu an çizilen satır", "LY: the line being drawn"], 0xff46: ["DMA: sprite kopyalama", "DMA: sprite copy"],
  0xff47: ["BGP: arka plan paleti", "BGP: background palette"], 0xff48: ["OBP0: sprite paleti", "OBP0: sprite palette"],
  0xff10: ["NR10: ses kanalı 1", "NR10: sound channel 1"], 0xff11: ["NR11: ses kanalı 1", "NR11: sound channel 1"], 0xff12: ["NR12: ses kanalı 1 ses düzeyi", "NR12: channel 1 volume"],
  0xff13: ["NR13: ses kanalı 1 frekans", "NR13: channel 1 frequency"], 0xff14: ["NR14: ses kanalı 1 başlat", "NR14: channel 1 trigger"],
  0xff24: ["NR50: ana ses düzeyi", "NR50: master volume"], 0xff25: ["NR51: hoparlör seçimi", "NR51: speaker routing"], 0xff26: ["NR52: ses açma anahtarı", "NR52: sound on/off"],
};
const COND = { NZ: ["sonuç sıfır değilse (Z=0)", "if the result was not zero (Z=0)"], Z: ["sonuç sıfırsa (Z=1)", "if the result was zero (Z=1)"],
  NC: ["elde yoksa (C=0)", "if carry is clear (C=0)"], C: ["elde varsa (C=1)", "if carry is set (C=1)"] };
const G = {
  NOP: ["Hiçbir şey yapma.", "Do nothing."], HALT: ["Bir kesme gelene kadar dur (pil tasarrufu).", "Wait until an interrupt arrives (saves battery)."],
  STOP: ["Çok düşük güç kipine geç.", "Enter very-low-power mode."], DI: ["Kesmeleri kapat.", "Block interrupts."], EI: ["Kesmelere izin ver.", "Allow interrupts."],
  LD: ["{s} değerini {d} içine kopyala.", "Copy {s} into {d}."], LDH: ["{s} değerini {d} içine kopyala (üst sayfa: $FF00-$FFFF).", "Copy {s} into {d} (high page: $FF00-$FFFF)."],
  INC: ["{d} değerini 1 artır.", "Add 1 to {d}."], DEC: ["{d} değerini 1 azalt.", "Subtract 1 from {d}."],
  ADD: ["{d} değerine {s} ekle.", "Add {s} to {d}."], ADC: ["A'ya {s} ve elde bayrağını ekle.", "Add {s} and the carry flag to A."],
  SUB: ["A'dan {d} çıkar.", "Subtract {d} from A."], SBC: ["A'dan {s} ve eldeyi çıkar.", "Subtract {s} and the carry from A."],
  AND: ["A ile {d} arasında bit bit VE.", "Bitwise AND of A and {d}."], OR: ["A ile {d} arasında bit bit VEYA.", "Bitwise OR of A and {d}."],
  XOR: ["A ile {d} arasında özel VEYA (XOR A, A'yı sıfırlamanın kısa yolu).", "Exclusive OR of A and {d} (XOR A is the short way to clear A)."],
  CP: ["A'yı {d} ile karşılaştır: sonuç bayraklara yazılır, A değişmez.", "Compare A with {d}: the result goes to the flags, A stays."],
  CPL: ["A'nın bütün bitlerini ters çevir.", "Flip every bit of A."], SCF: ["Elde bayrağını 1 yap.", "Set the carry flag."], CCF: ["Elde bayrağını ters çevir.", "Flip the carry flag."],
  DAA: ["A'yı ondalık (BCD) sayıya düzelt: skor göstergeleri için.", "Adjust A to a decimal (BCD) number: for score displays."],
  JP: ["{t} adresine atla.", "Jump to {t}."], JR: ["{t} adresine kısa atla.", "Jump a short way to {t}."], CALL: ["{t} adresindeki alt programı çağır.", "Call the subroutine at {t}."],
  RET: ["Alt programdan dön.", "Return from a subroutine."], RETI: ["Kesmeden dön ve kesmeleri yeniden aç.", "Return from an interrupt and allow interrupts again."],
  RST: ["Sabit {d} adresindeki kısa alt programı çağır.", "Call the short routine at fixed address {d}."],
  PUSH: ["{d} çiftini yığına it.", "Push the pair {d} onto the stack."], POP: ["Yığından {d} çiftine çek.", "Pull the pair {d} from the stack."],
  RLCA: ["A'yı sola döndür.", "Rotate A left."], RRCA: ["A'yı sağa döndür.", "Rotate A right."], RLA: ["A'yı elde üzerinden sola döndür.", "Rotate A left through the carry."], RRA: ["A'yı elde üzerinden sağa döndür.", "Rotate A right through the carry."],
  RLC: ["{d} bitlerini sola döndür.", "Rotate the bits of {d} left."], RRC: ["{d} bitlerini sağa döndür.", "Rotate the bits of {d} right."],
  RL: ["{d} bitlerini elde üzerinden sola döndür.", "Rotate {d} left through the carry."], RR: ["{d} bitlerini elde üzerinden sağa döndür.", "Rotate {d} right through the carry."],
  SLA: ["{d} bitlerini sola kaydır: 2 ile çarpmak gibi.", "Shift {d} left: like multiplying by 2."], SRA: ["{d} bitlerini sağa kaydır, işaret biti kalır.", "Shift {d} right, keeping the sign bit."],
  SRL: ["{d} bitlerini sağa kaydır: 2'ye bölmek gibi.", "Shift {d} right: like dividing by 2."], SWAP: ["{d} içindeki iki dörtlü biti (nibble) yer değiştir.", "Swap the two 4-bit halves (nibbles) of {d}."],
  BIT: ["{s} içindeki {d}. biti sına: 0 ise Z=1.", "Test bit {d} of {s}: Z=1 if it is 0."], RES: ["{s} içindeki {d}. biti 0 yap.", "Clear bit {d} of {s}."], SET: ["{s} içindeki {d}. biti 1 yap.", "Set bit {d} of {s}."],
};

export function glossSM83(d, en) {
  if (!d.mn || d.text.startsWith("DB")) return en ? "Not an instruction: probably data." : "Komut değil: büyük olasılıkla veri.";
  const k = en ? 1 : 0;
  let ops = d.text.slice(d.mn.length).trim().split(",");
  let cond = "";
  if (["JP", "JR", "CALL", "RET"].includes(d.mn) && COND[ops[0]]) { cond = COND[ops[0]][k]; ops = ops.slice(1); }
  const [dst = "", src = ""] = ops;
  const t = ops[ops.length - 1] || "";
  let s = (G[d.mn] || ["", ""])[k].replace("{d}", dst).replace("{s}", src).replace("{t}", t);
  if (cond) s = s.replace(/\.$/, "") + `, ${cond}.`;
  const io = IO[d.target];
  if (io) s = s.replace(/\.$/, "") + ` (${io[k]}).`;
  return s;
}
