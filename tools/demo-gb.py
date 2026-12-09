#!/usr/bin/env python3
"""Builds public/roms/muze-demo.gb: a tiny original Game Boy program (32 KB, no mapper).
D-pad moves a ball, A cycles the palette and plays a note, B restores it. Written for the museum. The header's logo
area is left empty on purpose: the museum does not copy logos, and emulators that skip the boot ROM do not check it."""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
src = []  # items: bytes | ("label", name) | ("rel", name) | ("w", name)
def E(*b): src.extend(b)
def L(n): src.append(("label", n))
def JR(cond, n): E({"": 0x18, "nz": 0x20, "z": 0x28, "nc": 0x30, "c": 0x38}[cond]); src.append(("rel", n))
def JP(n): E(0xC3); src.append(("w", n))
def LDA_MEM(a): E(0xFA, a & 0xFF, a >> 8)
def LDMEM_A(a): E(0xEA, a & 0xFF, a >> 8)
def LDHL(v): E(0x21, v & 0xFF, v >> 8)
def LDBC(v): E(0x01, v & 0xFF, v >> 8)
def LDDE(n): E(0x11); src.append(("w", n))
def BIT(n, reg): E(0xCB, 0x40 | (n << 3) | reg)   # reg: b=0 c=1 d=2 e=3 h=4 l=5 a=7
B, C, D = 0, 1, 2

FONT = " o" + "MUZEDOABKRN:SI#"
from importlib import util
spec = util.spec_from_file_location("nesdemo_glyphs", os.path.join(os.path.dirname(__file__), "glyphs.py"))
g = util.module_from_spec(spec); spec.loader.exec_module(g)
tiles = bytearray()
for ch in FONT:
    for line in g.GLYPH[ch]:
        bits = int(line.replace("#", "1").replace(".", "0"), 2)
        tiles += bytes([bits, bits])          # colour 3 = darkest

def wait_ly(val, cond_out):
    lbl = f"ly{len(src)}"; L(lbl); LDA_MEM(0xFF44); E(0xFE, val); JR(cond_out, lbl)

L("start")
E(0xF3); E(0x31, 0xFE, 0xFF)                 # di; ld sp,$FFFE
wait_ly(144, "nz")                            # wait for vblank
E(0x3E, 0x00); LDMEM_A(0xFF40)                # LCD off
# copy tiles
LDHL(0x8000); LDDE("tiles"); LDBC(len(tiles))
L("cp"); E(0x1A, 0x22, 0x13, 0x0B, 0x78, 0xB1); JR("nz", "cp")
# clear BG map and OAM
LDHL(0x9800); LDBC(0x400)
L("clr"); E(0x3E, 0x00, 0x22, 0x0B, 0x78, 0xB1); JR("nz", "clr")
LDHL(0xFE00); LDBC(160)
L("clro"); E(0x3E, 0x00, 0x22, 0x0B, 0x78, 0xB1); JR("nz", "clro")
def text(row, col, s):
    LDHL(0x9800 + row * 32 + col)
    for ch in s: E(0x3E, FONT.index(ch), 0x22)
text(1, 0, "#" * 20); text(16, 0, "#" * 20)
text(4, 5, "MUZE DEMO"); text(12, 3, "A:RENK B:ESKI")
# sprite 0: ball
E(0x3E, 80 + 16); LDMEM_A(0xFE00); E(0x3E, 76 + 8); LDMEM_A(0xFE01); E(0x3E, 1); LDMEM_A(0xFE02); E(0x3E, 0); LDMEM_A(0xFE03)
E(0x3E, 0xE4); LDMEM_A(0xFF47); LDMEM_A(0xFF48)
E(0x3E, 0x00); LDMEM_A(0xC000)
# sound on: master switch, full volume both sides, every channel to both speakers; pulse 1 at 50% duty,
# volume 15 fading out
E(0x3E, 0x80); LDMEM_A(0xFF26); E(0x3E, 0x77); LDMEM_A(0xFF24); E(0x3E, 0xFF); LDMEM_A(0xFF25)
E(0x3E, 0x00); LDMEM_A(0xFF10); E(0x3E, 0x80); LDMEM_A(0xFF11); E(0x3E, 0xF3); LDMEM_A(0xFF12)
E(0x3E, 0x93); LDMEM_A(0xFF40)                # LCD on, BG + sprites, tiles at $8000

L("main")
wait_ly(144, "nz")
# joypad: directions -> high nibble, buttons -> low nibble (1 = pressed)
E(0x3E, 0x20); LDMEM_A(0xFF00); LDA_MEM(0xFF00); LDA_MEM(0xFF00); E(0x2F, 0xE6, 0x0F, 0xCB, 0x37, 0x47)
E(0x3E, 0x10); LDMEM_A(0xFF00); LDA_MEM(0xFF00); LDA_MEM(0xFF00); LDA_MEM(0xFF00); E(0x2F, 0xE6, 0x0F, 0xB0, 0x47)
E(0x3E, 0x30); LDMEM_A(0xFF00)
for bit, addr, op, n in ((4, 0xFE01, 0x34, "r"), (5, 0xFE01, 0x35, "l"), (6, 0xFE00, 0x35, "u"), (7, 0xFE00, 0x34, "d")):
    BIT(bit, B); JR("z", "s" + n); LDHL(addr); E(op); L("s" + n)
# new presses = b & ~prev
LDA_MEM(0xC000); E(0x2F, 0xA0, 0x57)          # ld a,(prev); cpl; and b; ld d,a
E(0x78); LDMEM_A(0xC000)                      # prev = b
# A: next palette and a short note whose pitch follows the palette (frequency $600 + palette: 256-512 Hz)
BIT(0, D); JR("z", "na"); LDA_MEM(0xFF47); E(0x07, 0x07); LDMEM_A(0xFF47); LDMEM_A(0xFF13); E(0x3E, 0x86); LDMEM_A(0xFF14); L("na")
BIT(1, D); JR("z", "nb"); E(0x3E, 0xE4); LDMEM_A(0xFF47); L("nb")
# ball shade = opposite of the background shade: OBP0 colour 3 = (BGP colour 0) xor 3
LDA_MEM(0xFF47); E(0xE6, 0x03, 0xEE, 0x03, 0x0F, 0x0F); LDMEM_A(0xFF48)   # and 3; xor 3; rrca; rrca
wait_ly(144, "z")
JP("main")
L("tiles"); E(*tiles)

def assemble(base):
    labels, pc = {}, base
    for it in src:
        if isinstance(it, tuple):
            if it[0] == "label": labels[it[1]] = pc
            else: pc += 1 if it[0] == "rel" else 2
        else: pc += 1
    out, pc = bytearray(), base
    for it in src:
        if isinstance(it, tuple):
            if it[0] == "label": continue
            v = labels[it[1]]
            if it[0] == "rel": d = v - (pc + 1); assert -128 <= d <= 127, it; out.append(d & 0xFF); pc += 1
            else: out += bytes([v & 0xFF, v >> 8]); pc += 2
        else: out.append(it); pc += 1
    return out, labels

code, labels = assemble(0x150)
rom = bytearray(0x8000)
rom[0x100:0x104] = bytes([0x00, 0xC3, 0x50, 0x01])   # nop; jp $0150
title = b"MUZE DEMO"; rom[0x134:0x134 + len(title)] = title
rom[0x147] = 0x00; rom[0x148] = 0x00; rom[0x149] = 0x00; rom[0x14A] = 0x01
chk = 0
for a in range(0x134, 0x14D): chk = (chk - rom[a] - 1) & 0xFF
rom[0x14D] = chk
rom[0x150:0x150 + len(code)] = code
gs = sum(rom) & 0xFFFF; rom[0x14E] = gs >> 8; rom[0x14F] = gs & 0xFF
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), "..", "public", "roms", "muze-demo.gb")
open(out, "wb").write(rom)
print(out, len(code), "bytes of code")
