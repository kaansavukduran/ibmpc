// 1642: Pascaline, Blaise Pascal's adding machine (station 27 of "Before computers", PLAN-ONCESI E3).
// Realism level M, mechanism model: the carry chain is computed by the museum's engine (src/museum/pre/engine/
// masterpieces.ts, pascalAdd), tooth by tooth; the wheels, drums and carry levers move with it. No wear and no play.
// The geometry is the exploded-3d-q model (src/museum/q/pascaline.js): the parts page (parca.html?d=pascaline) and this
// player build the very same parts, so what you take apart there is what you turn here (plan E3).
// Units cm, y up, desk top at y = 0. The top plate is hinged at the back and stands up behind the case when opened.
import { THREE, tag } from "../kit3d.js";
import { lang } from "../i18n.js";
import { pascalAdd, digitsValue, ninesComplement } from "../pre/engine/masterpieces.ts";
import { content, H } from "../q/pascaline.js";

const T = (tr, en) => (lang === "en" ? en : tr);
const N = 6;                         // digits, as in the q model
const H_LID = 6.0, BACK_Z = -6.3;    // top of the top plate; back edge = hinge line
const SLIDE_ADD_Z = -3.4, SLIDE_SUB_Z = -4.6; // the slide covers the complement ring (front) or the sum ring (back)

// shared between the 3D model and the "OS" (one device per page)
const K = { digits: Array(N).fill(0), cnt: Array(N).fill(0), lever: Array(N).fill(-9), window: "add", missing: () => false };

/* ---------- 3D model: the q parts, put together ---------- */
function build() {
  const q = content(lang);
  const part = (id) => q.parts.find((p) => p.id === id).build();
  const root = new THREE.Group();
  const caseG = part("case"), wheels = part("wheels"), drums = part("drums"), levers = part("levers"), stylus = part("stylus");
  // carry lever 1 (units -> tens) on its own, so the tour can take it out alone: the first post and arm
  const carry1 = new THREE.Group(); carry1.add(...levers.children.slice(0, 2));
  root.add(caseG, wheels, drums, carry1, levers, stylus);

  // the top plate with everything on it hangs from a hinge at the back top edge
  const lid = new THREE.Group(); lid.position.set(0, H_LID, BACK_Z);
  const onLid = (g) => { g.position.set(0, -H_LID, -BACK_Z); lid.add(g); return g; };
  const plate = onLid(part("lid")), dials = onLid(part("dials")), stops = onLid(part("stops")), slide = onLid(part("slide"));
  root.add(lid);
  H.dials.forEach((d, i) => tag(d, { act: `dial:${i}` }));
  tag(slide, { act: "slide" });

  const parts = { dials, stop: stops, slide, stylus, gears: wheels, carry1, carries: levers, drums, plate };
  const shown = Array(N).fill(0);
  let slideZ = SLIDE_ADD_Z;
  return {
    root, parts,
    objects: { dial0: H.dials[0], dial1: H.dials[1] },
    lid(p) { lid.rotation.x = -p * (100 * Math.PI) / 180; },
    // parts on the plate come off along its face; the rest lift straight up
    outDir(name) {
      if (["dials", "stop", "slide"].includes(name)) {
        const n = new THREE.Vector3(0, 1, 0).applyQuaternion(lid.getWorldQuaternion(new THREE.Quaternion()));
        return { dir: n, dist: 10 };
      }
      return { dir: new THREE.Vector3(0, 1, 0), dist: 22 };
    },
    tick(dt, now) {
      // wheels, drums and dials follow the count; at most two turns a second, so a big addition spins visibly
      for (let i = 0; i < N; i++) {
        const goal = K.cnt[i];
        shown[i] += Math.sign(goal - shown[i]) * Math.min(Math.abs(goal - shown[i]), dt * 20);
        const a = (shown[i] * Math.PI) / 5;
        H.drums[i].rotation.z = a; H.wheels[i].rotation.x = -a; H.dials[i].rotation.y = -a;
      }
      // a carry lever rises as its pins lift it, then falls by its own weight (0.35 s)
      for (let i = 0; i < N - 1; i++) {
        const age = (now - K.lever[i] * 1000) / 1000;
        const up = age < 0 || age > 0.35 ? 0 : age < 0.15 ? age / 0.15 : 1 - (age - 0.15) / 0.2;
        H.levers[i].rotation.z = -0.25 * up;
      }
      const sz = K.window === "sub" ? SLIDE_SUB_Z : SLIDE_ADD_Z;
      slideZ += (sz - slideZ) * Math.min(1, dt * 10);
      H.slide.position.z = slideZ;
    },
  };
}

/* ---------- the machine's state ("OS") ---------- */
function createOS(ctx) {
  const state = { digits: K.digits, value: 0, window: "add", turns: 0, lastChain: 0, brokenSeen: 0, panelOpen: false };
  K.window = "add"; K.missing = ctx.missing;
  const queue = [];
  let busy = false, pending;
  const broken = () => {
    const s = new Set();
    if (ctx.missing("carry1")) s.add(0);
    if (ctx.missing("carries")) for (let i = 1; i < N; i++) s.add(i);
    return s;
  };
  const sync = () => { state.value = digitsValue(K.digits); state.digits = [...K.digits]; ctx.redraw(); };
  // apply one engine step: which digit moved, did a lever fall
  function apply(step, prev, animate) {
    for (let i = 0; i < N; i++) if (step.digits[i] !== prev[i]) K.cnt[i]++;
    if (step.carryFrom != null && animate) K.lever[step.carryFrom] = performance.now() / 1000;
    for (let i = 0; i < N; i++) K.digits[i] = step.digits[i];
  }
  function run() {
    if (busy || !queue.length) return;
    busy = true;
    const { steps, chain } = queue.shift();
    let k = 0;
    const next = () => {
      if (k >= steps.length) { busy = false; state.lastChain = chain; sync(); run(); return; }
      const prev = [...K.digits]; apply(steps[k++], prev, true); sync();
      pending=setTimeout(next, 220);
    };
    next();
  }
  function blockedReason() {
    if (ctx.missing("gears")) return T("Sayma çarkları yok: kadran döner ama içeride hiçbir şey ilerlemez.", "The counting wheels are out: the dial turns but nothing inside moves on.");
    if (ctx.missing("dials")) return T("Giriş kadranları yok: çevirecek bir şey yok. Hesap penceresi yine çalışır.", "The input dials are out: there is nothing to turn. The calculation window still works.");
    return null;
  }
  // one tooth on digit i, animated so the carry chain can be watched
  function dial(i) {
    const why = blockedReason(); if (why) { ctx.toast(why, 4200); return; }
    const b = broken();
    const steps = pascalAdd(K.digits, i, 1, b);
    const chain = steps.filter((s) => s.carryFrom != null).length;
    // a lever is missing where a carry was due: compare with an intact machine and say what went wrong
    if (b.size && digitsValue(steps.at(-1).digits) !== digitsValue(pascalAdd(K.digits, i, 1).at(-1).digits)) {
      state.brokenSeen++;
      ctx.toast(b.has(0) && K.digits[0] === 9 && i === 0
        ? T("Birler 9'dan 0'a geçti ama elde kolu yok: onlar ilerlemedi. Sonuç yanlış.", "The units went from 9 to 0 but the carry lever is out: the tens did not move. The result is wrong.")
        : T("Bir elde kolu eksik: elde zinciri o hanede koptu. Sonuç yanlış.", "A carry lever is out: the carry chain broke at that digit. The result is wrong."), 5200);
    }
    state.turns++;
    queue.push({ steps, chain });
    run();
  }
  // a whole number at once (the calculation window): every digit dialled, units first; shown without the slow animation
  function add(n) {
    if (blockedReason()) { ctx.toast(blockedReason(), 4200); return; }
    const b = broken();
    let s = String(Math.max(0, Math.floor(n))).split("").reverse().map(Number);
    s = s.slice(0, N);
    let chain = 0;
    s.forEach((amt, place) => {
      if (!amt) return;
      const steps = pascalAdd(K.digits, place, amt, b);
      chain += steps.filter((x) => x.carryFrom != null).length;
      for (const st of steps) apply(st, [...K.digits], false);
    });
    state.lastChain = chain;
    sync();
  }
  function reset() {
    clearTimeout(pending); busy=false;
    // the real machine is cleared by turning each wheel to zero; here every digit goes forward to 0, so the wheels still only turn one way
    for (let i = 0; i < N; i++) { const d = K.digits[i]; if (d) K.cnt[i] += 10 - d; K.digits[i] = 0; }
    queue.length = 0; state.lastChain = 0;
    sync();
  }
  state.value = digitsValue(K.digits); state.digits = [...K.digits]; // first state; the player draws once it is ready
  return {
    state,
    action(a) {
      if (a.startsWith("dial:")) dial(Number(a.slice(5)));
      else if (a === "slide") { state.window = K.window = state.window === "add" ? "sub" : "add"; ctx.redraw(); }
    },
    dial, add, reset,
    addAt(place, amt) { add(amt * 10 ** place); },
  };
}

/* ---------- side panel: the calculation window ---------- */
const panel = {
  label: "Hesap penceresi", labelEn: "Calculation window",
  mount(box, os, { close }) {
    box.innerHTML = `<header><b>${T("Hesap penceresi", "Calculation window")}</b><button class="x" aria-label="${T("Kapat", "Close")}">×</button></header>
      <p class="cw-h">${T("Toplama penceresi", "Sum window")}</p><p class="pc-read" data-r="add"></p>
      <p class="cw-h">${T("9'a tümleyen penceresi", "Nines' complement window")}</p><p class="pc-read" data-r="sub"></p>
      <div class="cw-ctl">${[0, 1, 2].map((i) => `<button data-d="${i}">+1 ${[T("birler", "units"), T("onlar", "tens"), T("yüzler", "hundreds")][i]}</button>`).join("")}</div>
      <div class="cw-row"><label for="pc-n">${T("Sayı ekle", "Add a number")}</label><input id="pc-n" inputmode="numeric" maxlength="6" value="999" style="width:8em">
        <button data-add>${T("Ekle", "Add")}</button><button data-reset>${T("Sıfırla", "Clear")}</button></div>
      <p class="dim cw-note">${T("Gerçek makinede her hane kalemle ayrı çevrilir. Ekle düğmesi bunu senin yerine yapar; elde zincirini adım adım görmek için kadranlara ya da +1 düğmelerine bas.",
        "On the real machine each digit is turned with the stylus on its own. Add does that for you; to watch the carry chain step by step, use the dials or the +1 buttons.")}</p>`;
    box.querySelector(".x").addEventListener("click", close);
    box.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.d) os.dial(Number(b.dataset.d));
      else if ("add" in b.dataset) os.add(Number(box.querySelector("#pc-n").value.replace(/\D/g, "")) || 0);
      else if ("reset" in b.dataset) os.reset();
    });
  },
  update(box, os) {
    const d = os.state.digits;
    const fmt = (a) => [...a].reverse().join(" ");
    box.querySelector('[data-r="add"]').textContent = fmt(d);
    box.querySelector('[data-r="sub"]').textContent = fmt(ninesComplement(d));
  },
};

export default {
  mechanical: true,
  runsOpen: true,
  noDesk: false, deskW: 120, deskD: 70,
  minDistance: 8,
  spotBase: [30, 16],
  tourDir: [0.15, 1, 0.75],
  views: {
    genel: { pos: [18, 34, 46], target: [0, 4, 2] },
    panel: { pos: [0, 30, 22], target: [0, 6, 2] },
    ic: { pos: [0, 40, 16], target: [0, 2, 0] },
  },
  panel,
  build() {
    const b = build();
    return b;
  },
  createOS(ctx) {
    const os = createOS(ctx);
    return os;
  },
  tour: [
    { part: "dials", name: T("Giriş kadranları (6 hane)", "Input dials (6 digits)"), t: T("Her hanenin bir kadranı var. Kalemi istediğin rakamın deliğine sok ve durdurucuya kadar saat yönünde çevir: o kadar diş ilerler.", "Each digit has a dial. Put the stylus in the hole of the digit you want and turn clockwise to the stop: the wheel moves on by that many teeth."),
      like: T("Eski telefonların çevirmeli kadranı.", "The rotary dial of an old telephone."), out: T("Kadranlar yok: girdi verilemez. Hesap penceresi yine çalışır.", "No dials: no input. The calculation window still works.") },
    { part: "stop", name: T("Durdurucu", "Finger stop"), t: T("Kalem burada durur. Böylece hangi delikten başladıysan tam o kadar diş çevirirsin.", "The stylus stops here, so you turn exactly as many teeth as the hole you started from."),
      like: T("Cetvelin ucu.", "The end of a ruler."), out: T("Durdurucu yok: gerçek makinede kalem nerede duracağını bilmez ve fazla çevirirsin. Bu modelde her dokunuş bir diştir, sonuç değişmez.", "No stop: on the real machine the stylus would not know where to stop and you would overshoot. In this model each touch is one tooth, so the result does not change.") },
    { part: "slide", name: T("Pencere sürgüsü", "Window slide"), t: T("İki sıra pencere var: üstte toplam, altta her hanenin 9'dan farkı (9'a tümleyen). Sürgü birini örter. Çıkarma tümleyen sırasıyla yapılır.", "There are two rows of windows: the sum on top, and below it each digit taken from 9 (the nines' complement). The slide covers one row. Subtraction is done with the complement row."),
      like: T("Bir sayfanın iki yüzü.", "Two sides of a page.") },
    { part: "stylus", name: T("Kalem", "Stylus"), t: T("Kadranları çevirmek için ince metal çubuk.", "A thin metal rod to turn the dials."), like: T("Telefon kadranında parmak.", "A finger on a phone dial."),
      out: T("Kalem masada: parmağınla da çevirebilirsin, yalnız daha yavaş.", "The stylus is on the table: a finger works too, only slower.") },
    { part: "gears", name: T("Sayma çarkları", "Counting wheels"), t: T("Her hanenin on pimli bir çarkı var. Bir pim = bir birim. Çark yalnız bir yöne döner: gerçek makinede bir kilit tırnağı geri dönmesini önler (bu modelde çizilmedi). Bu yüzden Pascaline yalnız toplar; çıkarma tümleyenle toplamaya çevrilir.", "Each digit has a wheel with ten pins. One pin = one unit. The wheel turns only one way: on the real machine a pawl keeps it from turning back (not drawn in this model). That is why the Pascaline only adds; subtraction is turned into addition with the complement."),
      like: T("Kilometre sayacının tekerleği.", "A wheel of an odometer."), out: T("Çarklar yok: kadran döner ama içeride hiçbir şey ilerlemez.", "No wheels: the dial turns but nothing inside moves on.") },
    { part: "carry1", name: T("Elde kolu (sautoir), birlerden onlara", "Carry lever (sautoir), units to tens"), t: T("Çark 0'dan 9'a dönerken iki pim bu kolu yavaşça kaldırır. Çark 9'dan 0'a geçince kol kendi ağırlığıyla düşer ve sonraki çarkı bir diş iter: elde.", "As the wheel turns from 0 to 9, two pins slowly lift this lever. When the wheel passes from 9 to 0, the lever falls by its own weight and pushes the next wheel one tooth: the carry."),
      like: T("Elle toplamada 'elde var bir'.", "'Carry the one' in written addition."), out: T("Bu kol yok: birler 9'dan 0'a geçince onlar ilerlemez. 999 + 1 = 990 olur. Kapağı kapat ve dene.", "This lever is out: when the units pass from 9 to 0 the tens do not move. 999 + 1 becomes 990. Close the lid and try.") },
    { part: "carries", name: T("Diğer elde kolları", "The other carry levers"), t: T("Her hane arasında bir kol var. Ağırlıkla çalıştıkları için 999 + 1'de üçü sırayla düşer; uzun zincirde bile her kol yalnız kendi ağırlığını taşır.", "There is a lever between every two digits. They work by weight, so in 999 + 1 three of them fall one after another; even in a long chain each lever only carries its own weight."),
      like: T("Domino taşları.", "Dominoes."), out: T("Onlar ve üstündeki kollar yok: elde zinciri birlerden sonra kopar. 999 + 1 = 900 olur.", "The tens lever and those above are out: the carry chain breaks after the units. 999 + 1 becomes 900.") },
    { part: "drums", name: T("Sonuç silindirleri", "Result drums"), t: T("Her silindirin çevresinde iki dizi rakam var: biri toplam, biri 9'a tümleyen. Pencereden bakınca o an üstteki rakamı okursun.", "Each drum carries two rows of digits around it: the sum and the nines' complement. Through the window you read the digit that is on top."),
      like: T("Kilometre sayacının rakam halkaları.", "The number rings of an odometer."), out: T("Silindirler yok: makine yine sayar ama pencerede rakam görünmez.", "No drums: the machine still counts but no digit shows in the window.") },
  ],
  firstSteps: [
    { t: T("Birler kadranına (en sağdaki) bir kez dokun: çark bir diş ilerler, pencerede 1 görünür.", "Touch the units dial (on the far right) once: the wheel moves one tooth and the window shows 1."),
      target: "act:dial:0", check: (S) => S.turns >= 1, doIt: (os) => os.action("dial:0") },
  ],
  lessons: [
    { title: T("Toplama: kadranla çevir", "Adding: turn the dials"), steps: [
      { t: T("Başlamadan sayacı sıfırla: <b>Hesap penceresi</b>'ni aç, <b>Sıfırla</b>'ya bas.", "Clear the counter first: open the <b>Calculation window</b> and press <b>Clear</b>."), check: (S) => S.value === 0, doIt: (os) => os.reset(),
        why: T("Gerçek makinede her çark tek tek sıfıra çevrilir.", "On the real machine each wheel is turned to zero one by one.") },
      { t: T("Birler kadranına 3 kez dokun. Pencere: 3.", "Touch the units dial 3 times. The window shows 3."), target: "act:dial:0", check: (S) => S.value === 3,
        doIt: (os) => { os.reset(); os.addAt(0, 3); }, why: T("Her dokunuş bir diş: kalemi 3 numaralı delikten durdurucuya çevirmek gibi.", "Each touch is one tooth: like turning the stylus from hole 3 to the stop.") },
      { t: T("Onlar kadranına (sağdan ikinci) 2 kez dokun. Pencere: 23.", "Touch the tens dial (second from the right) 2 times. The window shows 23."), target: "act:dial:1", check: (S) => S.value === 23,
        doIt: (os) => { os.reset(); os.add(23); }, why: T("Her hanenin kendi çarkı var: onlar çarkındaki bir diş 10 eder.", "Each digit has its own wheel: one tooth on the tens wheel is worth 10.") },
    ] },
    { title: T("Elde zinciri: 999 + 1", "The carry chain: 999 + 1"), steps: [
      { t: T("Sayacı 999 yap: Hesap penceresinde 999 yaz ve <b>Ekle</b>'ye bas.", "Set the counter to 999: type 999 in the Calculation window and press <b>Add</b>."), check: (S) => S.value === 999,
        doIt: (os) => { os.reset(); os.add(999); } },
      { t: T("Şimdi birler kadranına bir kez dokun ve izle: üç elde kolu sırayla düşer, pencere 1000 olur.", "Now touch the units dial once and watch: three carry levers fall one after another and the window shows 1000."),
        target: "act:dial:0", check: (S) => S.value === 1000 && S.lastChain >= 3, doIt: (os) => { if (os.state.value !== 999) { os.reset(); os.add(999); } os.dial(0); },
        why: T("Birler 9'dan 0'a geçerken kolu düşer ve onları iter; onlar da 9'dan 0'a geçer ve yüzleri iter. Pascal'ın kolları ağırlıkla çalıştığı için zincir ne kadar uzun olursa olsun kuvvet artmaz.", "As the units pass from 9 to 0 their lever falls and pushes the tens; the tens pass from 9 to 0 and push the hundreds. Pascal's levers work by weight, so a longer chain needs no more force.") },
      { t: T("Bilgisayardaki karşılığı: her hane bir <code>if (hane &gt; 9)</code> koşulu. Bilgisayardaki toplayıcı devre de eldeyi haneden haneye böyle aktarır.", "In a computer: each digit is an <code>if (digit &gt; 9)</code>. A computer's adder circuit passes the carry from digit to digit in the same way."), ack: T("Anladım", "Got it") },
    ] },
    { title: T("Çıkarma: 9'a tümleyen (42 − 17)", "Subtracting: the nines' complement (42 − 17)"), steps: [
      { t: T("Sayacı sıfırla.", "Clear the counter."), check: (S) => S.value === 0, doIt: (os) => os.reset() },
      { t: T("Sayacı 57 yap: 42'nin 9'a tümleyeni (9 − 4 = 5, 9 − 2 = 7).", "Set the counter to 57: the nines' complement of 42 (9 − 4 = 5, 9 − 2 = 7)."), check: (S) => S.value === 57,
        doIt: (os) => { os.reset(); os.add(57); } },
      { t: T("17 ekle: onlar kadranına 1, birler kadranına 7 dokunuş. Sayaç 74 olur.", "Add 17: 1 touch on the tens dial, 7 on the units dial. The counter shows 74."), check: (S) => S.value === 74,
        doIt: (os) => { os.reset(); os.add(74); } },
      { t: T("Pencere sürgüsüne dokun: tümleyen sırası açılır. Son iki hane 25: 42 − 17 = 25. Baştaki 9'lar boş hanelerin tümleyeni.", "Touch the window slide: the complement row opens. The last two digits read 25: 42 − 17 = 25. The leading 9s are the complement of the empty digits."),
        target: "act:slide", check: (S) => S.window === "sub" && S.value === 74, doIt: (os) => { if (os.state.window !== "sub") os.action("slide"); },
        why: T("Makine yalnız toplar. Tümleyenle a − b, 99 − ((99 − a) + b) olur. Bilgisayarlar da negatif sayılar için ikinin tümleyenini kullanır.", "The machine only adds. With the complement, a − b becomes 99 − ((99 − a) + b). Computers use the two's complement for negative numbers in the same spirit.") },
    ] },
  ],
  simNote: "Mekanizma modeli: elde zinciri müzenin motoruyla diş diş hesaplanır, kollar ve çarklar ona göre döner. Aşınma, boşluk ve sarsıntı yok; kadran, çark ve silindir arasındaki dişli takımı sadeleştirildi. Altı hane seçildi (müzedeki makineler 5 ile 8 hane arası). Ölçüler yaklaşık.",
  simNoteEn: "Mechanism model: the carry chain is computed tooth by tooth by the museum's engine, and the levers and wheels move with it. No wear, no play and no jolts; the gearing between dial, wheel and drum is simplified. Six digits were chosen (surviving machines have 5 to 8). Sizes are approximate.",
};
