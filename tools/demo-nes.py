#!/usr/bin/env python3
"""Builds public/roms/muze-demo.nes: a tiny original NES program (NROM, 16 KB PRG + 8 KB CHR).
D-pad moves a ball, A changes the background colour, B puts it back. Written for the museum; no third-party code or art."""
import os, sys
OPS = {  # mnemonic: {mode: opcode}
 "sei":{"imp":0x78},"cld":{"imp":0xD8},"txs":{"imp":0x9A},"inx":{"imp":0xE8},"dex":{"imp":0xCA},"iny":{"imp":0xC8},"dey":{"imp":0x88},
 "rti":{"imp":0x40},"rts":{"imp":0x60},"clc":{"imp":0x18},"sec":{"imp":0x38},"pha":{"imp":0x48},"pla":{"imp":0x68},"tax":{"imp":0xAA},"tay":{"imp":0xA8},"txa":{"imp":0x8A},
 "lsr":{"acc":0x4A},"asl":{"acc":0x0A},
 "lda":{"imm":0xA9,"zp":0xA5,"abs":0xAD,"absx":0xBD,"absy":0xB9},"ldx":{"imm":0xA2,"zp":0xA6,"abs":0xAE},"ldy":{"imm":0xA0,"zp":0xA4},
 "sta":{"zp":0x85,"abs":0x8D,"absx":0x9D},"stx":{"zp":0x86,"abs":0x8E},"sty":{"zp":0x84},
 "inc":{"zp":0xE6},"dec":{"zp":0xC6},"rol":{"zp":0x26},"and":{"imm":0x29},"ora":{"imm":0x09},"cmp":{"imm":0xC9,"zp":0xC5},"cpx":{"imm":0xE0},"cpy":{"imm":0xC0},
 "adc":{"imm":0x69},"sbc":{"imm":0xE9},"bit":{"abs":0x2C},
 "bpl":{"rel":0x10},"bmi":{"rel":0x30},"bne":{"rel":0xD0},"beq":{"rel":0xF0},"bcc":{"rel":0x90},"bcs":{"rel":0xB0},
 "jmp":{"abs":0x4C},"jsr":{"abs":0x20},
}
SIZE = {"imp":1,"acc":1,"imm":2,"zp":2,"rel":2,"abs":3,"absx":3,"absy":3}

# zero page
BTN, BX, BY, COL, FRAME, PREV = 0x10, 0x11, 0x12, 0x13, 0x14, 0x15
COLORS_N = 8
src = []
def L(name): src.append(("label", name))
def I(op, mode="imp", arg=None): src.append((op, mode, arg))
def DB(*b): src.append(("db", list(b)))

L("reset")
I("sei"); I("cld"); I("ldx","imm",0x40); I("stx","abs",0x4017); I("ldx","imm",0xFF); I("txs"); I("inx")
I("stx","abs",0x2000); I("stx","abs",0x2001); I("stx","abs",0x4010)
L("vb1"); I("bit","abs",0x2002); I("bpl","rel","vb1")
# clear RAM page 2 (OAM) with $FF so unused sprites are off-screen, zero page with 0
I("lda","imm",0xFF); L("clr"); I("sta","absx",0x0200); I("inx"); I("bne","rel","clr")
I("lda","imm",0); L("clrz"); I("sta","absx",0x0000); I("inx"); I("bne","rel","clrz")
L("vb2"); I("bit","abs",0x2002); I("bpl","rel","vb2")
# palette
I("lda","imm",0x3F); I("sta","abs",0x2006); I("lda","imm",0x00); I("sta","abs",0x2006)
I("ldx","imm",0); L("pal"); I("lda","absx","palette"); I("sta","abs",0x2007); I("inx"); I("cpx","imm",32); I("bne","rel","pal")
# nametable 0: 960 tiles + 64 attribute bytes, all 0
I("lda","imm",0x20); I("sta","abs",0x2006); I("lda","imm",0x00); I("sta","abs",0x2006)
I("ldy","imm",4); I("lda","imm",0); I("ldx","imm",0)
L("nt"); I("sta","abs",0x2007); I("inx"); I("bne","rel","nt"); I("dey"); I("bne","rel","nt")
# top and bottom border rows (row 3 and row 26) of block tiles
for addr in (0x2060, 0x2340):
    I("lda","imm",addr>>8); I("sta","abs",0x2006); I("lda","imm",addr&0xFF); I("sta","abs",0x2006)
    I("ldx","imm",32); I("lda","imm",1); L(f"row{addr}"); I("sta","abs",0x2007); I("dex"); I("bne","rel",f"row{addr}")
# text lines: table of (ppu addr hi, lo, len, tiles...)
def text(addr, s):
    I("lda","imm",addr>>8); I("sta","abs",0x2006); I("lda","imm",addr&0xFF); I("sta","abs",0x2006)
    for ch in s:
        I("lda","imm",FONT.index(ch)); I("sta","abs",0x2007)
FONT = " #o" + "MUZEDOABKRN:SI"
text(0x2000 + 8*32 + 11, "MUZE DEMO")
text(0x2000 + 20*32 + 8, "A:RENK  B:ESKI")
# start position
I("lda","imm",124); I("sta","zp",BX); I("lda","imm",116); I("sta","zp",BY)
I("lda","imm",0); I("sta","abs",0x2005); I("sta","abs",0x2005)
I("lda","imm",0x80); I("sta","abs",0x2000); I("lda","imm",0x1E); I("sta","abs",0x2001)

L("main")
I("lda","zp",FRAME); L("wait"); I("cmp","zp",FRAME); I("beq","rel","wait")
# read pad 1 into BTN: A B Select Start Up Down Left Right (bit 7..0)
I("lda","zp",BTN); I("sta","zp",PREV)
I("lda","imm",1); I("sta","abs",0x4016); I("lda","imm",0); I("sta","abs",0x4016)
I("ldx","imm",8); L("rd"); I("lda","abs",0x4016); I("lsr","acc"); I("rol","zp",BTN); I("dex"); I("bne","rel","rd")
def btn(mask, lbl, body):
    I("lda","zp",BTN); I("and","imm",mask); I("beq","rel",lbl); body(); L(lbl)
btn(0x08, "nu", lambda: I("dec","zp",BY))
btn(0x04, "nd", lambda: I("inc","zp",BY))
btn(0x02, "nl", lambda: I("dec","zp",BX))
btn(0x01, "nr", lambda: I("inc","zp",BX))
# A pressed this frame (edge): next colour; B: colour 0
I("lda","zp",PREV); I("and","imm",0x80); I("bne","rel","na")
I("lda","zp",BTN); I("and","imm",0x80); I("beq","rel","na")
I("inc","zp",COL); I("lda","zp",COL); I("cmp","imm",COLORS_N); I("bne","rel","na"); I("lda","imm",0); I("sta","zp",COL)
L("na")
I("lda","zp",BTN); I("and","imm",0x40); I("beq","rel","nb"); I("lda","imm",0); I("sta","zp",COL); L("nb")
# sprite 0 = ball (tile 2) at BX,BY
I("lda","zp",BY); I("sta","abs",0x0200); I("lda","imm",2); I("sta","abs",0x0201); I("lda","imm",0); I("sta","abs",0x0202); I("lda","zp",BX); I("sta","abs",0x0203)
I("jmp","abs","main")

L("nmi")
I("pha"); I("txa"); I("pha")
I("lda","imm",0); I("sta","abs",0x2003); I("lda","imm",2); I("sta","abs",0x4014)
I("lda","abs",0x2002); I("lda","imm",0x3F); I("sta","abs",0x2006); I("lda","imm",0); I("sta","abs",0x2006)
I("ldx","zp",COL); I("lda","absx","bgs"); I("sta","abs",0x2007)
I("lda","imm",0x80); I("sta","abs",0x2000); I("lda","imm",0); I("sta","abs",0x2005); I("sta","abs",0x2005)
I("inc","zp",FRAME)
I("pla"); I("tax"); I("pla"); I("rti")
L("irq"); I("rti")
L("palette"); DB(0x0F,0x30,0x21,0x16, 0x0F,0x30,0x21,0x16, 0x0F,0x30,0x21,0x16, 0x0F,0x30,0x21,0x16,
               0x0F,0x28,0x16,0x30, 0x0F,0x28,0x16,0x30, 0x0F,0x28,0x16,0x30, 0x0F,0x28,0x16,0x30)
L("bgs"); DB(0x0F,0x01,0x09,0x06,0x0C,0x04,0x08,0x00)

def assemble(base=0xC000):
    labels, pc = {}, base
    for it in src:
        if it[0]=="label": labels[it[1]]=pc
        elif it[0]=="db": pc+=len(it[1])
        else: pc+=SIZE[it[1]]
    out, pc = bytearray(), base
    for it in src:
        if it[0]=="label": continue
        if it[0]=="db": out+=bytes(it[1]); pc+=len(it[1]); continue
        op, mode, arg = it
        code = OPS[op][mode]; v = labels[arg] if isinstance(arg,str) else arg
        if mode in ("imp","acc"): out.append(code)
        elif mode=="rel":
            d = v-(pc+2); assert -128<=d<=127, (op,arg,d); out+=bytes([code, d&0xFF])
        elif mode in ("imm","zp"): assert 0<=v<256,(op,v); out+=bytes([code,v])
        else: out+=bytes([code,v&0xFF,v>>8])
        pc+=SIZE[mode]
    return out, labels

prg, labels = assemble()
prg = prg + bytes(0x4000 - 6 - len(prg))
prg += bytes([labels["nmi"]&0xFF, labels["nmi"]>>8, labels["reset"]&0xFF, labels["reset"]>>8, labels["irq"]&0xFF, labels["irq"]>>8])
assert len(prg)==0x4000

GLYPH = {
 " ": ["........"]*8,
 "#": ["########","#.#.#.#.",".#.#.#.#","########","#.#.#.#.",".#.#.#.#","########","........"],
 "o": ["..####..",".######.","##.#####","########","########","########",".######.","..####.."],
 "M": ["#.....#.","##...##.","#.#.#.#.","#..#..#.","#.....#.","#.....#.","#.....#.","........"],
 "U": ["#.....#.","#.....#.","#.....#.","#.....#.","#.....#.","#.....#.",".#####..","........"],
 "Z": ["#######.",".....#..","....#...","...#....","..#.....",".#......","#######.","........"],
 "E": ["#######.","#.......","#.......","######..","#.......","#.......","#######.","........"],
 "D": ["#####...","#....#..","#.....#.","#.....#.","#.....#.","#....#..","#####...","........"],
 "O": [".#####..","#.....#.","#.....#.","#.....#.","#.....#.","#.....#.",".#####..","........"],
 "A": ["..###...",".#...#..","#.....#.","#######.","#.....#.","#.....#.","#.....#.","........"],
 "B": ["######..","#.....#.","#.....#.","######..","#.....#.","#.....#.","######..","........"],
 "K": ["#....#..","#...#...","#..#....","###.....","#..#....","#...#...","#....#..","........"],
 "R": ["######..","#.....#.","#.....#.","######..","#...#...","#....#..","#.....#.","........"],
 "N": ["#.....#.","##....#.","#.#...#.","#..#..#.","#...#.#.","#....##.","#.....#.","........"],
 "S": [".######.","#.......","#.......",".#####..","......#.","......#.","######..","........"],
 "I": [".#####..","...#....","...#....","...#....","...#....","...#....",".#####..","........"],
 ":": ["........","...##...","...##...","........","...##...","...##...","........","........"],
}
chr_ = bytearray(0x2000)
for i, ch in enumerate(FONT):
    rows = GLYPH[ch]
    for r, line in enumerate(rows):
        bits = int(line.replace("#","1").replace(".","0"), 2)
        chr_[i*16 + r] = bits          # plane 0 -> colour 1 (white)
        if ch == "#": chr_[i*16 + 8 + r] = bits  # border uses colour 3
    # sprite table copy (pattern table 0 used for both)
hdr = b"NES\x1a" + bytes([1,1,0,0]) + bytes(8)
out = sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(__file__), "..", "public", "roms", "muze-demo.nes")
os.makedirs(os.path.dirname(out), exist_ok=True)
open(out,"wb").write(hdr+prg+chr_)
print(out, len(hdr+prg+chr_), "bytes, code", hex(labels["palette"]-0xC000))
