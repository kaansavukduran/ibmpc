// CPU window for consoles with real emulation (NES: MOS 6502, Game Boy: Sharp SM83). Shows the emulated
// processor's real registers, flags, the next instruction with a plain explanation, a disassembly and memory.
import { dis6502, gloss6502, hx } from "./dis6502.js";
import { disSM83, glossSM83 } from "./dissm83.js";
import { disZ80, glossZ80 } from "./disz80.js";
import { assemble6502 } from "./asm6502.js";
import { assembleZ80 } from "./asmz80.js";

// Example programs for the assembly box (plan F5.2): each prints a greeting through the machine's own ROM routine
// (a museum trap) and then returns, so the run ends back at the prompt. Text in the user's language.
const hello6502 = ({ org, out, note, hi }) => (T) => `; ${T("Ekrana yazı yazan ilk program", "A first program that prints text")}
; ${note(T)}
${out[0]} = ${out[1]}
        ORG ${org}
        LDX #0              ; ${T("X: kaçıncı harfteyiz", "X: which letter we are on")}
LOOP    LDA MSG,X           ; ${T("harfi A'ya al", "fetch the letter into A")}
        BEQ DONE            ; ${T("0 bayt: metin bitti", "a 0 byte: the text is over")}
${hi ? `        ORA #$80            ; ${T("Apple II harfleri üst bit 1 ile yazılır", "Apple II characters are written with the top bit set")}
` : ""}        JSR ${out[0]}          ; ${T("ROM'daki yazdırma yordamı", "the ROM's print routine")}
        INX
        BNE LOOP
DONE    RTS                 ; ${T("geri dön", "return")}
MSG     .TEXT "${T("MERHABA DUNYA", "HELLO WORLD")}"
        DB 0
`;
const helloZ80 = ({ org, out, note }) => (T) => `; ${T("Ekrana yazı yazan ilk program (Z80)", "A first program that prints text (Z80)")}
; ${note(T)}
        ORG ${org}
        LD HL,MSG           ; ${T("HL metnin başını gösterir", "HL points at the start of the text")}
LOOP    LD A,(HL)           ; ${T("harfi A'ya al", "fetch the letter into A")}
        OR A                ; ${T("0 mı? (bayrakları ayarlar)", "is it 0? (sets the flags)")}
        JR Z,DONE           ; ${T("0 bayt: metin bitti", "a 0 byte: the text is over")}
        ${out.padEnd(19)} ; ${T("ROM'daki yazdırma yordamı", "the ROM's print routine")}
        INC HL              ; ${T("sonraki harf", "next letter")}
        JR LOOP
DONE    RET                 ; ${T("BASIC'e dön", "back to BASIC")}
MSG     DEFM "${T("MERHABA DUNYA", "HELLO WORLD")}"
        DB 0
`;
const ASM = {
  z80: { fn: assembleZ80, src: helloZ80({ org: "32768", out: "RST $10", note: (T) => T("Çalıştır, BASIC'teki PRINT USR 32768 ile aynı işi yapar.", "Run does the same as PRINT USR 32768 in BASIC.") }) },
  z80t: { fn: assembleZ80, src: helloZ80({ org: "$7000", out: "CALL $0033", note: (T) => T("Program 28672'ye ($7000) yüklenir; CALL $0033 ROM'un ekrana karakter yazan yordamıdır.", "The program loads at 28672 ($7000); CALL $0033 is the ROM routine that puts a character on the screen.") }) },
  a2: { fn: assemble6502, src: hello6502({ org: "$0300", out: ["COUT", "$FDED"], hi: true, note: (T) => T("Derle ve yükle, sonra Çalıştır: monitör açılır ve program $0300'den başlar.", "Assemble and load, then Run: the monitor opens and the program starts at $0300.") }) },
  c64: { fn: assemble6502, src: hello6502({ org: "$C000", out: ["CHROUT", "$FFD2"], note: (T) => T("Çalıştır, BASIC'teki SYS 49152 ile aynı işi yapar.", "Run does the same as SYS 49152 in BASIC.") }) },
  pet: { fn: assemble6502, src: hello6502({ org: "826", out: ["CHROUT", "$FFD2"], note: (T) => T("Program ikinci kaset tamponuna (826) yüklenir; Çalıştır = SYS 826.", "The program loads into the second tape buffer (826); Run = SYS 826.") }) },
};

const CPUS = {
  "6502": {
    name: "MOS 6502 (Ricoh 2A03)", dis: dis6502, gloss: gloss6502,
    regs: [["A", 2], ["X", 2], ["Y", 2]], wide: [["PC", 4]], sp: (v) => `01${hx(v.SP, 2)}`, flags: ["N", "V", "D", "I", "Z", "C"],
    rows: [[0x0000, "Sıfır sayfa ($0000): oyunun en sık kullandığı değişkenler", "Zero page ($0000): the game's busiest variables"], [0x0010]],
    note: ["Bu gerçek emülasyon: yazmaçlar emüle edilen 6502'nin kendisinden okunur. Değişen yazmaçlar camgöbeği yanar. Bayraklar: N eksi, V taşma, D ondalık, I kesme kapalı, Z sıfır, C elde. NES saniyede yaklaşık 1,79 milyon saat çevrimi çalışır; bir görüntü karesi yaklaşık 29.780 çevrimdir.",
      "This is real emulation: the registers are read from the emulated 6502 itself. Changed registers light up cyan. Flags: N negative, V overflow, D decimal, I interrupts off, Z zero, C carry. The NES runs about 1.79 million clock cycles a second; one video frame is about 29,780 cycles."],
  },
  a2: {
    name: "MOS 6502 (Apple II)", dis: dis6502, gloss: gloss6502,
    regs: [["A", 2], ["X", 2], ["Y", 2]], wide: [["PC", 4]], sp: (v) => `01${hx(v.SP, 2)}`, flags: ["N", "V", "D", "I", "Z", "C"],
    rows: [[0x0300, "Sayfa 3 ($0300): makine dili programları için boş yer", "Page 3 ($0300): free room for machine-language programs"], [0x0310], [0x0400, "Metin ekranı ($0400): buraya yazılan bayt ekranda harf olur", "Text screen ($0400): a byte written here shows as a letter"]],
    off: ["İşlemciyi görmek için Apple II'yi aç, <code>CALL -151</code> ile monitöre gir ve bir program yaz (dersi izle).",
      "To see the processor, switch the Apple II on, enter the monitor with <code>CALL -151</code> and type a program (follow the lesson)."],
    note: ["Bu gerçek emülasyon: müzenin kendi yazdığı 6502 çekirdeği, monitörde girdiğin makine kodunu komut komut çalıştırır (6502 işlevsel testinin tamamından geçer). BASIC ise bizim yorumlayıcımızdır; Apple'ın ROM'u kullanılmaz. COUT ($FDED) gibi ROM giriş noktaları aynı işi yapan küçük tuzaklardır. Bayraklar: N eksi, V taşma, D ondalık, I kesme kapalı, Z sıfır, C elde. Apple II saniyede yaklaşık 1,02 milyon çevrim çalışır; 'Bir kare' 1/60 saniyedir (17.030 çevrim).",
      "This is real emulation: the museum's own 6502 core runs the machine code you enter in the monitor, instruction by instruction (it passes the whole 6502 functional test). BASIC is our own interpreter; Apple's ROM is not used. ROM entry points such as COUT ($FDED) are small traps that do the same job. Flags: N negative, V overflow, D decimal, I interrupts off, Z zero, C carry. The Apple II runs about 1.02 million cycles a second; 'One frame' is 1/60 second (17,030 cycles)."],
  },
  z80: {
    name: "Zilog Z80A (ZX Spectrum)", dis: disZ80, gloss: glossZ80,
    regs: [["A", 2], ["B", 2], ["C", 2], ["D", 2], ["E", 2], ["H", 2], ["L", 2]], wide: [["PC", 4], ["IX", 4], ["IY", 4]], sp: (v) => hx(v.SP, 4), flags: ["S", "Z", "H_", "PV", "N", "CY"],
    rows: [[0x8000, "32768 ($8000): makine kodu için boş bellek", "32768 ($8000): free memory for machine code"], [0x8010]],
    off: ["İşlemciyi görmek için Spectrum'u aç ve dersteki gibi POKE ile makine kodu yazıp <code>PRINT USR 32768</code> ile çalıştır.",
      "To see the processor, switch the Spectrum on, POKE machine code as in the lesson and run it with <code>PRINT USR 32768</code>."],
    note: ["Bu gerçek emülasyon: müzenin kendi yazdığı Z80 çekirdeği, POKE ile yazdığın baytları komut komut çalıştırır (zexdoc ve zexall Z80 testlerinin 67'şer bölümünün hepsinden geçer). BASIC bizim yorumlayıcımızdır; Sinclair ROM'u kullanılmaz, RST $10 gibi ROM giriş noktaları aynı işi yapan küçük tuzaklardır. 'Tek komut' son USR adresinden başlar. Bayraklar: S işaret, Z sıfır, H yarım elde, PV eşlik/taşma, N çıkarma, CY elde. Spectrum saniyede 3,5 milyon çevrim çalışır.",
      "This is real emulation: the museum's own Z80 core runs the bytes you POKE, instruction by instruction (it passes all 67 sections of the zexdoc and zexall Z80 tests). BASIC is our own interpreter; the Sinclair ROM is not used, and ROM entry points such as RST $10 are small traps that do the same job. 'Step' starts at the last USR address. Flags: S sign, Z zero, H half carry, PV parity/overflow, N subtract, CY carry. The Spectrum runs 3.5 million cycles a second."],
  },
  z80t: {
    name: "Zilog Z80 (TRS-80)", dis: disZ80, gloss: glossZ80,
    regs: [["A", 2], ["B", 2], ["C", 2], ["D", 2], ["E", 2], ["H", 2], ["L", 2]], wide: [["PC", 4], ["IX", 4], ["IY", 4]], sp: (v) => hx(v.SP, 4), flags: ["S", "Z", "H_", "PV", "N", "CY"],
    rows: [[0x7000, "28672 ($7000): makine kodu", "28672 ($7000): machine code"], [0x3c00, "Ekran belleği ($3C00): ilk satırın 16 karakteri", "Video memory ($3C00): the first 16 characters of the top row"]],
    off: ["İşlemciyi görmek için TRS-80'i aç ve dersteki gibi POKE ile makine kodu yazıp <code>PRINT USR(0)</code> ile çalıştır.",
      "To see the processor, switch the TRS-80 on, POKE machine code as in the lesson and run it with <code>PRINT USR(0)</code>."],
    note: ["Bu gerçek emülasyon: müzenin kendi Z80 çekirdeği, POKE ile yazdığın baytları komut komut çalıştırır (zexdoc ve zexall Z80 testlerinden geçer). BASIC bizim yorumlayıcımızdır; Tandy ROM'u kullanılmaz, CALL $0033 ve JP $0A9A gibi ROM giriş noktaları aynı işi yapan küçük tuzaklardır. 'Tek komut' son USR adresinden başlar. Bayraklar: S işaret, Z sıfır, H yarım elde, PV eşlik/taşma, N çıkarma, CY elde.",
      "This is real emulation: the museum's own Z80 core runs the bytes you POKE, instruction by instruction (it passes the zexdoc and zexall Z80 tests). BASIC is our own interpreter; the Tandy ROM is not used, and ROM entry points such as CALL $0033 and JP $0A9A are small traps that do the same job. 'Step' starts at the last USR address. Flags: S sign, Z zero, H half carry, PV parity/overflow, N subtract, CY carry."],
  },
  c64: {
    name: "MOS 6510 (Commodore 64)", dis: dis6502, gloss: gloss6502,
    regs: [["A", 2], ["X", 2], ["Y", 2]], wide: [["PC", 4]], sp: (v) => `01${hx(v.SP, 2)}`, flags: ["N", "V", "D", "I", "Z", "C"],
    rows: [[0xc000, "49152 ($C000): makine kodu", "49152 ($C000): machine code"], [0x0400, "Ekran belleği ($0400): ilk satırın 16 hücresi (ekran kodları)", "Screen memory ($0400): the first 16 cells of the top row (screen codes)"]],
    off: ["İşlemciyi görmek için C64'ü aç ve dersteki gibi POKE ile makine kodu yazıp <code>SYS 49152</code> ile çalıştır.", "To see the processor, switch the C64 on, POKE machine code as in the lesson and run it with <code>SYS 49152</code>."],
    note: ["Bu gerçek emülasyon: müzenin kendi 6502 çekirdeği, POKE ile yazdığın baytları komut komut çalıştırır (6502 işlevsel testinin tamamından geçer). BASIC bizim yorumlayıcımızdır; Commodore ROM'u kullanılmaz, JSR $FFD2 gibi giriş noktaları aynı işi yapan küçük tuzaklardır. 'Tek komut' son SYS adresinden başlar. Bayraklar: N eksi, V taşma, D ondalık, I kesme kapalı, Z sıfır, C elde.", "This is real emulation: the museum's own 6502 core runs the bytes you POKE, instruction by instruction (it passes the whole 6502 functional test). BASIC is our own interpreter; the Commodore ROM is not used, and entry points such as JSR $FFD2 are small traps that do the same job. 'Step' starts at the last SYS address. Flags: N negative, V overflow, D decimal, I interrupts off, Z zero, C carry."],
  },
  pet: {
    name: "MOS 6502 (Commodore PET)", dis: dis6502, gloss: gloss6502,
    regs: [["A", 2], ["X", 2], ["Y", 2]], wide: [["PC", 4]], sp: (v) => `01${hx(v.SP, 2)}`, flags: ["N", "V", "D", "I", "Z", "C"],
    rows: [[0x0330, "826 ($033A) çevresi: ikinci kaset tamponu, makine kodu", "Around 826 ($033A): the second tape buffer, machine code"], [0x0340], [0x8000, "Ekran belleği ($8000): ilk satırın 16 hücresi", "Screen memory ($8000): the first 16 cells of the top row"]],
    off: ["İşlemciyi görmek için PET'i aç ve dersteki gibi POKE ile makine kodu yazıp <code>SYS 826</code> ile çalıştır.", "To see the processor, switch the PET on, POKE machine code as in the lesson and run it with <code>SYS 826</code>."],
    note: ["Bu gerçek emülasyon: müzenin kendi 6502 çekirdeği, POKE ile yazdığın baytları komut komut çalıştırır (6502 işlevsel testinin tamamından geçer). BASIC bizim yorumlayıcımızdır; Commodore ROM'u kullanılmaz, JSR $FFD2 gibi giriş noktaları aynı işi yapan küçük tuzaklardır. 'Tek komut' son SYS adresinden başlar. Bayraklar: N eksi, V taşma, D ondalık, I kesme kapalı, Z sıfır, C elde.", "This is real emulation: the museum's own 6502 core runs the bytes you POKE, instruction by instruction (it passes the whole 6502 functional test). BASIC is our own interpreter; the Commodore ROM is not used, and entry points such as JSR $FFD2 are small traps that do the same job. 'Step' starts at the last SYS address. Flags: N negative, V overflow, D decimal, I interrupts off, Z zero, C carry."],
  },
  sm83: {
    name: "Sharp SM83 (LR35902)", dis: disSM83, gloss: glossSM83,
    regs: [["A", 2], ["B", 2], ["C", 2], ["D", 2], ["E", 2], ["H", 2], ["L", 2]], wide: [["PC", 4]], sp: (v) => hx(v.SP, 4), flags: ["Z", "N", "H_", "CY"],
    rows: [[0xc000, "Çalışma belleği ($C000)", "Work RAM ($C000)"], [0xff40, "Donanım yazmaçları ($FF40: ekran; $FF44 = LY, şu an çizilen satır)", "Hardware registers ($FF40: display; $FF44 = LY, the line being drawn)"]],
    note: ["Bu gerçek emülasyon: yazmaçlar emüle edilen işlemcinin kendisinden okunur. SM83, Intel 8080 ve Zilog Z80'in akrabasıdır: yazmaç adları (A, B, C, D, E, H, L) aynıdır. Bayraklar: Z sıfır, N çıkarma, H yarım elde, CY elde. Game Boy saniyede yaklaşık 4,19 milyon saat çevrimi çalışır; bir kare 70.224 çevrimdir.",
      "This is real emulation: the registers are read from the emulated processor itself. The SM83 is a cousin of the Intel 8080 and Zilog Z80: the register names (A, B, C, D, E, H, L) are the same. Flags: Z zero, N subtract, H half carry, CY carry. The Game Boy runs about 4.19 million clock cycles a second; one frame is 70,224 cycles."],
  },
};

export const emuCpuPanel = {
  label: "CPU penceresi", labelEn: "CPU window",
  mount(el, os, { lang, close }) {
    const en = lang === "en", T = (tr, e) => (en ? e : tr), C = CPUS[os.cpuKind || "6502"], A = os.asm && ASM[os.cpuKind];
    el._en = en; el._c = C;
    el.innerHTML = `<header><b>${C.name} · ${T("işlemcinin içi", "inside the CPU")}</b><button class="x" data-close aria-label="${T("Kapat", "Close")}">×</button></header>
      <p class="cw-off dim">${C.off ? T(...C.off) : T("Gerçek işlemciyi görmek için konsolu aç ve alttaki <b>Demo ROM</b> düğmesine bas (ya da kendi ROM'unu yükle).",
        "To see the real processor, switch the console on and press <b>Demo ROM</b> below (or load your own ROM).")}</p>
      <div class="cw-regs"></div>
      <div class="cw-next"></div>
      <ol class="cw-dis"></ol>
      ${C.rows.filter((r) => r[1]).map((r, i) => `<p class="cw-h">${T(r[1], r[2])}</p><div class="cw-mem cw-r${i}"></div>`).join("")}
      <p class="cw-h">${T("Program (PC çevresi)", "Program (around PC)")}</p>
      <div class="cw-mem cw-pcm"></div>
      <div class="cw-ctl">
        <button data-a="step" class="primary">${T("Tek komut", "Step")}</button>
        <button data-a="frame">${T("Bir kare", "One frame")}</button>
        <button data-a="run">${T("Çalıştır", "Run")}</button>
        <button data-a="stop">${T("Durdur", "Stop")}</button>
      </div>
      ${A ? `<details class="cw-asm"${os.state.asmOpen ? " open" : ""}><summary>${T("Kendi programın: assembly", "Your own program: assembly")}</summary>
        <textarea spellcheck="false" wrap="off" rows="10" aria-label="${T("Assembly kodu", "Assembly code")}"></textarea>
        <div class="cw-row"><button data-asm class="primary">${T("Derle ve yükle", "Assemble and load")}</button><button data-asmrun>${T("Çalıştır", "Run")}</button><button data-ex>${T("Örneği geri koy", "Restore the example")}</button></div>
        <p class="cw-msg dim" role="status"></p>
      </details>` : ""}
      <p class="dim cw-note">${T(...C.note)}</p>`;
    if (A) {
      const ta = el.querySelector("textarea"), msgEl = el.querySelector(".cw-msg");
      ta.value = os.state.asmSrc ?? A.src(T);
      ta.addEventListener("input", () => { os.state.asmSrc = ta.value; });
      el.querySelector(".cw-asm").addEventListener("toggle", (e) => { os.state.asmOpen = e.target.open; });
      os.asmLoad = (src = ta.value) => {
        const r = A.fn(src, en), st = os.state;
        if (r.errors.length) {
          st.asmErrors = (st.asmErrors || 0) + 1;
          msgEl.innerHTML = r.errors.slice(0, 4).map((x) => `${T("Satır", "Line")} ${x.n}: ${x.e}`).join("<br>");
          return r;
        }
        let lost = 0;
        for (const [a, b] of r.bytes) if (!os.asm.load(a, b)) lost++;
        if (lost) { st.asmErrors = (st.asmErrors || 0) + 1; msgEl.textContent = T(`${lost} bayt belleğe yazılamadı (takılı RAM'in ya da ROM'un dışında).`, `${lost} bytes could not be written (outside the installed RAM, or ROM).`); return r; }
        st.asmLoaded = (st.asmLoaded || 0) + 1; os.asmOrg = r.org;
        const h = (v) => "$" + v.toString(16).toUpperCase().padStart(4, "0");
        msgEl.textContent = T(`${r.size} bayt ${h(r.org)} adresine yüklendi. Çalıştır'a bas ya da Tek komut ile adım adım git.`, `${r.size} bytes loaded at ${h(r.org)}. Press Run, or go one instruction at a time with Step.`);
        const host = os.emuHost?.(); if (host?.debug && os.asm.setPC) os.asm.setPC(r.org);
        return r;
      };
      os.asmRun = () => { if (os.asmOrg == null && os.asmLoad().errors.length) return; os.state.asmRuns = (os.state.asmRuns || 0) + 1; os.asm.run(os.asmOrg); };
    }
    el.addEventListener("click", (e) => {
      if (e.target.closest("[data-close]")) return close();
      if (e.target.closest("[data-asm]")) { os.asmLoad(); return emuCpuPanel.update(el, os, { on: true }); }
      if (e.target.closest("[data-asmrun]")) { os.asmRun(); return emuCpuPanel.update(el, os, { on: true }); }
      if (e.target.closest("[data-ex]")) { el.querySelector(".cw-asm textarea").value = A.src(T); os.state.asmSrc = undefined; return; }
      const b = e.target.closest("[data-a]");
      const h = os.emuHost?.();
      if (!b || !h?.debug) return;
      const a = b.dataset.a;
      if (a === "step") { h.step(); os.state.cpuSteps = (os.state.cpuSteps || 0) + 1; }
      if (a === "frame") { h.stepFrame(); os.state.cpuFrames = (os.state.cpuFrames || 0) + 1; }
      if (a === "run") h.pause(false);
      if (a === "stop") { h.pause(true); os.state.cpuPaused = true; }
      emuCpuPanel.update(el, os, { on: true });
    });
  },
  update(el, os, { on }) {
    const h = os.emuHost?.(), d = h?.debug, en = el._en, C = el._c;
    const live = on && !!d;
    el.classList.toggle("is-off", !live);
    if (!live) return;
    const v = d.regs(), pk = d.peek;
    const keys = [...C.regs, ...C.wide].map((r) => r[0]).concat(["SP"], C.flags);
    if (el._shown && keys.some((k) => v[k] !== el._shown[k])) el._snap = el._shown;
    const old = el._snap || v;
    const cell = (k, w) => `<span class="${h.paused && old[k] !== v[k] ? "chg" : ""}"><i>${k.replace("_", "")}</i>${w ? hx(v[k], w) : v[k]}</span>`;
    el.querySelector(".cw-regs").innerHTML =
      `<div>${C.regs.map(([k, w]) => cell(k, w)).join("")}</div>` +
      `<div>${C.wide.map(([k, w]) => cell(k, w)).join("")}<span class="${h.paused && old.SP !== v.SP ? "chg" : ""}"><i>SP</i>${C.sp(v)}</span></div>` +
      `<div class="fl">${C.flags.map((k) => cell(k, 0)).join("")}</div>`;
    const cur = C.dis(pk, v.PC);
    const bytes = (a, n) => Array.from({ length: n }, (_, i) => { const b = pk((a + i) & 0xffff); return b == null ? "--" : hx(b); }).join(" ");
    el.querySelector(".cw-next").innerHTML = !h.paused
      ? `<b>${en ? "Running" : "Çalışıyor"}</b> · ${en ? "about 60 frames a second. Press Stop to look inside." : "saniyede yaklaşık 60 kare. İçine bakmak için Durdur'a bas."}`
      : v.halted ? `<b>HALT</b> · ${en ? "the CPU waits for the next interrupt (usually the next frame). Press Step to go on." : "işlemci bir sonraki kesmeyi (çoğunlukla bir sonraki kareyi) bekliyor. Devam için Tek komut'a bas."}`
      : `${en ? "Next" : "Sıradaki"}: <code>${hx(v.PC, 4)}  ${bytes(v.PC, cur.len)}</code> <b>${cur.text}</b><br><span class="dim">${C.gloss(cur, en)}</span>`;
    let a = v.PC, rows = "";
    for (let i = 0; i < 6; i++) {
      const x = C.dis(pk, a);
      rows += `<li class="${i === 0 ? "pc" : ""}"><code>${hx(a, 4)}</code> <code class="dim">${bytes(a, x.len).padEnd(8)}</code> ${x.text}</li>`;
      a = (a + x.len) & 0xffff;
    }
    el.querySelector(".cw-dis").innerHTML = rows;
    const row = (r, mark) => `<div><code class="dim">${hx(r, 4)}</code> ${Array.from({ length: 16 }, (_, i) => {
      const ad = (r + i) & 0xffff, b = pk(ad); const cls = mark && ad === v.PC ? "pc" : mark && ad > v.PC && ad < v.PC + cur.len ? "op" : "";
      return `<code class="${cls}">${b == null ? "--" : hx(b)}</code>`; }).join("")}</div>`;
    // memory rows: each titled row, plus untitled rows that continue the one before
    let k = -1;
    const groups = [];
    C.rows.forEach((r) => { if (r[1]) groups[++k] = [r[0]]; else groups[k].push(r[0]); });
    groups.forEach((g, i) => { el.querySelector(".cw-r" + i).innerHTML = g.map((r) => row(r)).join(""); });
    const base = (v.PC & 0xfff0) - 16;
    el.querySelector(".cw-pcm").innerHTML = [base, base + 16, base + 32].map((r) => row(r & 0xffff, true)).join("");
    el._shown = v;
  },
};
