// "Your own program: assembly" lesson for the 6502 and Z80 machines (plan F5.5). It uses the assembly box of the CPU
// window (emupanel.js). Appended at the end of each device's lessons so badge and path indices stay the same.
const openAsm = () => {
  const p = document.getElementById("devpanel");
  if (!p || p.hidden) document.getElementById("btn-panel")?.click();
  const d = document.querySelector("#devpanel .cw-asm");
  if (d && !d.open) d.open = true;
};
const ta = () => document.querySelector("#devpanel .cw-asm textarea");

const V = {
  "6502": {
    run: "JSR ile ROM'daki yazdırma yordamına gidilir, RTS ile geri dönülür. X yazmacı kaçıncı harfte olduğunu sayar; 0 baytına gelince BEQ döngüden çıkar.",
    bad: ["INX", "INQ"],
    recap: "Assembly ile makine kodu aynı programdır: biri insanın, öteki işlemcinin okuyacağı biçim. Aynı 6502 programı Apple II, C64 ve PET'te çalışır; değişen yalnız ROM yordamının adresidir.",
  },
  z80: {
    run: "HL yazmacı metnin harflerini gösterir; her harf ROM'un yazdırma yordamına gönderilir. OR A, A sıfır mı diye bayrakları ayarlar; JR Z metin bitince döngüden çıkar.",
    bad: ["INC", "INQ"],
    recap: "Assembly ile makine kodu aynı programdır: biri insanın, öteki işlemcinin okuyacağı biçim. Spectrum ve TRS-80 aynı Z80'i kullanır; değişen ROM yordamıdır (RST $10 ve CALL $0033).",
  },
};

export function asmLesson(cpu) {
  const v = V[cpu];
  return { title: "Kendi programın: assembly", steps: [
    { t: "Üst çubukta <b>CPU penceresi</b>'ni aç ve en alttaki <b>Kendi programın: assembly</b> bölümünü aç.", check: (S) => S.asmOpen,
      doIt: openAsm,
      why: "Makine kodunu sayılarla yazmak zordur. Assembly her komutu adıyla yazmanı sağlar; assembler denen program onu baytlara çevirir. 1980'lerde ev bilgisayarı oyunlarının çoğu böyle yazılırdı." },
    { t: "Kutuda hazır bir program var: bir metni harf harf ekrana yazar. <b>Derle ve yükle</b>'ye bas.", check: (S) => S.asmLoaded >= 1,
      doIt: (os) => { openAsm(); os.asmLoad?.(); },
      why: "Derleme iki geçişte yapılır: ilk geçişte LOOP, DONE, MSG gibi etiketlerin adresleri bulunur, ikincisinde baytlar yazılır. İleriye atlayan bir komut, hedefinin adresini ancak böyle bilebilir." },
    { t: "<b>Çalıştır</b>'a bas: ekranda <b>MERHABA DUNYA</b> belirir.", check: (S) => S.asmRuns >= 1,
      doIt: (os) => { openAsm(); os.asmRun?.(); }, why: v.run },
    { t: "Kendi sözünü yaz: tırnak içindeki <b>MERHABA DUNYA</b> yerine başka bir şey yaz (büyük harf ve rakam), sonra yine <b>Derle ve yükle</b> ve <b>Çalıştır</b>.",
      check: (S) => S.asmRuns >= 2 && !!S.asmSrc && !/"(MERHABA DUNYA|HELLO WORLD)"/.test(S.asmSrc),
      doIt: (os) => {
        openAsm();
        const t = ta(); if (!t) return;
        t.value = t.value.replace(/"[^"]*"/, '"MUZE 2026"'); t.dispatchEvent(new Event("input"));
        if (!os.asmLoad().errors.length) os.asmRun();
      },
      why: "Metin bellekte yalnızca sayılardır: her harf bir bayt. DEFM ya da .TEXT, tırnak içini harf kodlarına çevirip belleğe dizer." },
    { t: `Hata yapmayı dene: bir komutun adını boz (örneğin <code>${v.bad[0]}</code> yerine <code>${v.bad[1]}</code>) ve <b>Derle ve yükle</b>'ye bas. Hata satır numarasıyla gösterilir; sonra düzelt.`,
      check: (S) => S.asmErrors >= 1,
      doIt: (os) => { openAsm(); const t = ta(); if (t) os.asmLoad(t.value.replace(new RegExp(`\\b${v.bad[0]}\\b`), v.bad[1])); },
      why: "Assembler bilmediği bir komut adını, yanlış işleneni ya da yetişmeyen bir dal hedefini satır numarasıyla söyler. Gerçek bilgisayarda yanlış bir bayt ise sessizce çökme demekti." },
    { t: "<b>Tek komut</b> ile programı baştan adım adım yürüt: her komutta yazmaçların nasıl değiştiğini izle (en az 3 adım).",
      check: (S) => (S.cpuSteps || 0) >= 3,
      doIt: (os) => {
        openAsm();
        const h = os.emuHost?.(); if (!h) return;
        if (os.asmOrg != null) os.asm.setPC?.(os.asmOrg);
        for (let i = 0; i < 3; i++) { h.step(); os.state.cpuSteps = (os.state.cpuSteps || 0) + 1; }
      },
      why: "Değişen yazmaç camgöbeği yanar. PC her adımda bir sonraki komutun adresine geçer; döngünün başına dönen dal PC'yi geri götürür." },
  ], recap: v.recap };
}

// English, keyed by the Turkish text like lessons-en.js
export const ASM_LESSON_EN = {
  "Kendi programın: assembly": "Your own program: assembly",
  "Üst çubukta <b>CPU penceresi</b>'ni aç ve en alttaki <b>Kendi programın: assembly</b> bölümünü aç.": "Open the <b>CPU window</b> from the top bar and open the <b>Your own program: assembly</b> section at the bottom.",
  "Makine kodunu sayılarla yazmak zordur. Assembly her komutu adıyla yazmanı sağlar; assembler denen program onu baytlara çevirir. 1980'lerde ev bilgisayarı oyunlarının çoğu böyle yazılırdı.": "Writing machine code as numbers is hard. Assembly lets you write each instruction by name; a program called an assembler turns it into bytes. Most 1980s home computer games were written this way.",
  "Kutuda hazır bir program var: bir metni harf harf ekrana yazar. <b>Derle ve yükle</b>'ye bas.": "The box holds a ready program: it prints a text letter by letter. Press <b>Assemble and load</b>.",
  "Derleme iki geçişte yapılır: ilk geçişte LOOP, DONE, MSG gibi etiketlerin adresleri bulunur, ikincisinde baytlar yazılır. İleriye atlayan bir komut, hedefinin adresini ancak böyle bilebilir.": "Assembly takes two passes: the first finds the addresses of labels such as LOOP, DONE and MSG, the second writes the bytes. A jump forward can only know its target's address this way.",
  "<b>Çalıştır</b>'a bas: ekranda <b>MERHABA DUNYA</b> belirir.": "Press <b>Run</b>: <b>HELLO WORLD</b> appears on the screen.",
  [V["6502"].run]: "JSR goes to the print routine in ROM and RTS comes back. Register X counts which letter we are on; at the 0 byte BEQ leaves the loop.",
  [V.z80.run]: "Register pair HL points at the letters of the text; each letter goes to the ROM's print routine. OR A sets the flags for 'is A zero'; JR Z leaves the loop at the end of the text.",
  "Kendi sözünü yaz: tırnak içindeki <b>MERHABA DUNYA</b> yerine başka bir şey yaz (büyük harf ve rakam), sonra yine <b>Derle ve yükle</b> ve <b>Çalıştır</b>.": "Write your own words: replace <b>HELLO WORLD</b> inside the quotes with something else (capitals and digits), then <b>Assemble and load</b> and <b>Run</b> again.",
  "Metin bellekte yalnızca sayılardır: her harf bir bayt. DEFM ya da .TEXT, tırnak içini harf kodlarına çevirip belleğe dizer.": "In memory a text is only numbers: one byte per letter. DEFM or .TEXT turns what is inside the quotes into character codes and lays them out in memory.",
  ...Object.fromEntries(Object.values(V).map((x) => [`Hata yapmayı dene: bir komutun adını boz (örneğin <code>${x.bad[0]}</code> yerine <code>${x.bad[1]}</code>) ve <b>Derle ve yükle</b>'ye bas. Hata satır numarasıyla gösterilir; sonra düzelt.`,
    `Try a mistake: spoil an instruction name (for example <code>${x.bad[1]}</code> instead of <code>${x.bad[0]}</code>) and press <b>Assemble and load</b>. The error shows with its line number; then fix it.`])),
  "Assembler bilmediği bir komut adını, yanlış işleneni ya da yetişmeyen bir dal hedefini satır numarasıyla söyler. Gerçek bilgisayarda yanlış bir bayt ise sessizce çökme demekti.": "The assembler reports an unknown instruction, a wrong operand or a branch target out of reach with its line number. On the real computer a wrong byte meant a silent crash.",
  "<b>Tek komut</b> ile programı baştan adım adım yürüt: her komutta yazmaçların nasıl değiştiğini izle (en az 3 adım).": "Walk through the program from the start with <b>Step</b>: watch how the registers change with each instruction (at least 3 steps).",
  "Değişen yazmaç camgöbeği yanar. PC her adımda bir sonraki komutun adresine geçer; döngünün başına dönen dal PC'yi geri götürür.": "A changed register lights up cyan. PC moves to the next instruction's address at each step; the branch back to the top of the loop takes PC back.",
  [V["6502"].recap]: "Assembly and machine code are the same program: one form for people to read, the other for the processor. The same 6502 program runs on the Apple II, C64 and PET; only the address of the ROM routine changes.",
  [V.z80.recap]: "Assembly and machine code are the same program: one form for people to read, the other for the processor. The Spectrum and TRS-80 use the same Z80; what changes is the ROM routine (RST $10 and CALL $0033).",
};
