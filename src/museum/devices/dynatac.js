// 1983: Motorola DynaTAC 8000X. The first handheld cellular phone sold: a red LED number display, a keypad and about 30 minutes of talk.
import { keyRows, box, cyl, mat, tag, group, squareChip, M, THREE } from "../kits/handdevice.js";
import { screenSurface, board } from "../kit3d.js";
import { tone } from "../kits/sound.js";

const LW = 192, LH = 40;
// 7-segment-ish glyphs drawn with rectangles, so the display looks like LEDs and not like a font
const SEG = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcdfg", "-": "g", " ": "", A: "abcefg", C: "adef", E: "adefg", L: "def", n: "ceg", d: "bcdeg", o: "cdeg", S: "afgcd", t: "defg", r: "eg", b: "cdefg", P: "abefg", "*": "bcfg", "#": "abcdefg", U: "bcdef", ":": "" };
const DTMF = { 1: [697, 1209], 2: [697, 1336], 3: [697, 1477], 4: [770, 1209], 5: [770, 1336], 6: [770, 1477], 7: [852, 1209], 8: [852, 1336], 9: [852, 1477], "*": [941, 1209], 0: [941, 1336], "#": [941, 1477] };

function createOS(ctx) {
  const g = ctx.g, SC = ctx.W / LW;
  const state = { started: false, digits: "", called: null, hungUp: false, stored: false, recalled: false, battery: 100, flat: false, talk: 0 };
  let phase = "off", t0 = 0, mode = null, callAt = 0, lastTick = 0, msg = null, msgUntil = 0;
  const mem = ctx.store.get("hafiza", {});
  state.battery = ctx.store.get("pil", 100);
  const show = (s, ms = 1200) => { msg = s; msgUntil = performance.now() + ms; };
  function seg(ch, x, y, w, h, on) {
    const t = Math.max(2, w * 0.18), s = SEG[ch] ?? "";
    const L = { a: [x + t, y, w - 2 * t, t], b: [x + w - t, y + t, t, h / 2 - 1.5 * t], c: [x + w - t, y + h / 2 + t / 2, t, h / 2 - 1.5 * t], d: [x + t, y + h - t, w - 2 * t, t], e: [x, y + h / 2 + t / 2, t, h / 2 - 1.5 * t], f: [x, y + t, t, h / 2 - 1.5 * t], g: [x + t, y + h / 2 - t / 2, w - 2 * t, t] };
    for (const k of "abcdefg") { g.fillStyle = s.includes(k) && on ? "#ff3b2f" : "rgba(255,40,30,0.07)"; g.fillRect(...L[k]); }
    if (ch === ":" && on) { g.fillStyle = "#ff3b2f"; g.fillRect(x + w / 2 - t / 2, y + h * 0.3, t, t); g.fillRect(x + w / 2 - t / 2, y + h * 0.65, t, t); }
  }
  function drawText(s, glow = true) {
    const n = 10, cw = (LW - 16) / n, ch = LH - 12;
    const txt = s.slice(-n).padStart(n, " ");
    g.shadowColor = "#ff2a1a"; g.shadowBlur = glow ? 8 : 0;
    [...txt].forEach((c, i) => seg(c, 8 + i * cw + cw * 0.12, 6, cw * 0.72, ch, true));
    g.shadowBlur = 0;
  }
  const api = {
    state,
    boot() { phase = "boot"; t0 = performance.now(); state.started = false; if (state.battery <= 0) { state.battery = 100; ctx.store.set("pil", 100); ctx.toast("Pil şarj edildi (gerçekte yaklaşık 10 saat sürerdi)."); } },
    off() { phase = "off"; mode = null; callAt = 0; },
    frame(now) {
      g.setTransform(SC, 0, 0, SC, 0, 0);
      g.fillStyle = "#120606"; g.fillRect(0, 0, LW, LH);
      if (phase === "off") return true;
      if (phase === "boot") {
        drawText((now - t0) < 900 ? "8888888888" : "");
        if (now - t0 > 1500) { phase = "on"; state.started = true; }
        return true;
      }
      if (phase === "flat") { drawText(Math.floor(now / 400) % 2 ? "Lo bAtt" : ""); return true; }
      if (callAt) {
        const s = Math.floor((now - callAt) / 1000);
        if (s !== lastTick) {
          lastTick = s;
          // 1 real second = 1 simulated minute of talk, so the 30 minute battery runs out in 30 seconds
          if (s >= 3) { state.talk = s - 3; state.battery = Math.max(0, 100 - state.talk * (100 / 30)); ctx.store.set("pil", state.battery); }
          if (state.battery <= 0) { phase = "flat"; callAt = 0; state.flat = true; tone(300, 0.6, { type: "square", vol: 0.04 }); ctx.toast("Pil bitti: DynaTAC yaklaşık 30 dakika konuşabiliyordu. Kapatıp açınca şarj edilmiş olur."); return true; }
        }
        if (s < 3) drawText(Math.floor(now / 300) % 2 ? "CALL" : "");
        else drawText(`${String(s - 3).padStart(2, " ")}:00 ${Math.ceil(state.battery / 10)}`);
        return true;
      }
      if (msg && now < msgUntil) drawText(msg); else { msg = null; drawText(state.digits); }
      return true;
    },
    key(k) {
      if (phase !== "on") return true;
      let key = k.key;
      key = { Enter: "SND", Escape: "END", Backspace: "CLR", s: "STO", r: "RCL", c: "CLR", "+": "SND" }[key] || key.toUpperCase?.() || key;
      if (/^[0-9*#]$/.test(key)) {
        const f = DTMF[key]; f.forEach((h) => tone(h, 0.12, { vol: 0.025 }));
        if (mode === "STO") { mem[key] = state.digits; ctx.store.set("hafiza", mem); state.stored = true; show(`St ${key}`); mode = null; return true; }
        if (mode === "RCL") { state.digits = mem[key] || ""; state.recalled = !!mem[key]; show(mem[key] ? state.digits : `Er ${key}`); mode = null; return true; }
        if (callAt) return true;
        if (state.digits.length < 16) state.digits += key;
        return true;
      }
      if (key === "CLR") { if (mode) mode = null; else state.digits = state.digits.slice(0, -1); tone(900, 0.03, { vol: 0.03 }); return true; }
      if (key === "SND") { if (!state.digits || callAt) return true; if (ctx.missing?.("rf")) { show("Err", 2000); ctx.toast("Radyo çıkarılmış: arama gidemez."); return true; } callAt = performance.now(); lastTick = -1; state.called = state.digits; [440, 480].forEach((f) => tone(f, 1.0, { vol: 0.02 })); return true; }
      if (key === "END") { if (callAt) { callAt = 0; state.hungUp = true; show("End"); tone(480, 0.25, { vol: 0.03 }); } else state.digits = ""; return true; }
      if (key === "STO" || key === "RCL") { mode = key; show(key === "STO" ? "St -" : "rCL -", 4000); tone(1200, 0.03, { vol: 0.03 }); return true; }
      if (key === "FCN") { show(`bAtt ${Math.round(state.battery)}`); return true; }
      return false;
    },
    pointer() {},
    action(a) { if (a.startsWith("k:")) api.key({ key: a.slice(2) }); },
    get phase() { return phase; },
    dial(n) { state.digits = n; api.key({ key: "SND" }); },
  };
  return api;
}

function build(scr) {
  const root = new THREE.Group();
  const parts = {};
  const W = 4.5, H = 25, D = 8.9;
  const shell = mat(0xd9d3c4, 0.65, 0.05);
  const body = group();
  // front half is the shell with the keypad; the back half is a hollow cover (tray). fB: the front shell's inner face
  const fB = D * 0.05;
  body.add(box(W, H, D / 2 - fB, shell, 0, H / 2, (D / 2 + fB) / 2, 0.6));
  // front face plate, display window
  body.add(box(W - 0.3, 3.2, 0.1, mat(0x1a0c0c, 0.2), 0, H - 4.2, D / 2 + 0.02, 0.1));
  const screen = screenSurface(3.9, 0.82, scr, { kind: "lcd", offColor: 0x140808 });
  screen.mesh.position.set(0, H - 3.6, D / 2 + 0.08);
  body.add(screen.mesh);
  // keypad on the front
  const rows = [["RCL", "STO", "FCN"], ["1", "2", "3"], ["4", "5", "6"], ["7", "8", "9"], ["*", "0", "#"], ["CLR", "SND", "END"]];
  const kp = keyRows(rows.map((r) => r.map((k) => [k, 1, /SND/.test(k) ? 0x2f7a3a : /END|CLR/.test(k) ? 0x9a3a2a : undefined])), { unit: 1.3, gap: 0.22, h: 0.35, depth: 0.95, m: mat(0x3a3a3a, 0.5), bg: "#3a3a3a", fg: "#f2f2f2", font: 18 });
  kp.rotation.x = Math.PI / 2; kp.position.set(0, H - 6.2, D / 2 + 0.02);
  body.add(kp);
  // earpiece and microphone holes
  for (let i = 0; i < 4; i++) body.add(cyl(0.12, 0.1, mat(0x222222, 0.8), 8, -0.6 + i * 0.4, H - 1.1, D / 2 + 0.01).rotateX(Math.PI / 2));
  for (let i = 0; i < 3; i++) body.add(cyl(0.12, 0.1, mat(0x222222, 0.8), 8, -0.4 + i * 0.4, 1.0, D / 2 + 0.01).rotateX(Math.PI / 2));
  // antenna
  body.add(cyl(0.45, 8, mat(0x1d1d1d, 0.5), 16, 0.8, H + 4, D * 0.2)); // on the front shell's top
  const pw = box(1.1, 0.5, 1.6, mat(0x9a2a2a, 0.5), -0.6, H + 0.2, 1.5, 0.2);
  tag(pw, { action: "power" });
  body.add(pw);
  // inside, facing the back: the logic board lies against the front shell, chips on it; the RF can and battery beside it
  const inner = group();
  const TB = 0.16;
  const b1 = board(W * 0.8, H * 0.5, { m: M.pcb, chips: 0, seed: 3 }); b1.rotation.x = -Math.PI / 2; b1.position.set(0, H * 0.62, fB);
  inner.add(b1);
  const put = (n, o, x, y, z, flat) => { o.position.set(x, y, z); if (flat) o.rotation.x = -Math.PI / 2; tag(o, { part: n }); parts[n] = o; inner.add(o); };
  put("logic", squareChip(1.6, "CPU", M.chip, 0.12), -0.85, H * 0.74, fB - TB, true);
  put("synth", squareChip(1.2, "SYNTH", M.chip, 0.12), -0.85, H * 0.52, fB - TB, true);
  put("rf", box(1.4, 3.0, 1.0, M.steel, 0, 0, 0, 0.05), 0.95, H * 0.6, fB - TB - 0.5);
  const bd = D * 0.45;
  put("battery", box(W * 0.85, H * 0.3, bd, mat(0x2c2c2c, 0.6), 0, 0, 0, 0.2), 0, H * 0.19, fB - bd / 2); // above the back cover's lower rim as it slides out
  body.add(inner);
  // back cover: plate + rim, hollow
  const zIn = fB - bd - 0.04, zOut = -D / 2, z0 = -D * 0.27, rimT = 0.2;
  const back = group();
  back.add(box(W, H, zIn - zOut, shell, 0, 0, (zIn + zOut) / 2 - z0, 0.3));
  const rz = (fB + zIn) / 2 - z0, rh = fB - zIn;
  back.add(box(W, rimT, rh, shell, 0, H / 2 - rimT / 2, rz, 0.05));
  back.add(box(W, rimT, rh, shell, 0, -H / 2 + rimT / 2, rz, 0.05));
  back.add(box(rimT, H - 2 * rimT, rh, shell, W / 2 - rimT / 2, 0, rz, 0.05));
  back.add(box(rimT, H - 2 * rimT, rh, shell, -W / 2 + rimT / 2, 0, rz, 0.05));
  back.position.set(0, H / 2, z0);
  tag(back, { action: "lid" });
  body.add(back);
  body.rotation.x = -0.12;
  body.position.set(0, 0.8 + (D / 2) * Math.sin(0.12), 0); // the tilted back edge rests on the stand, not in it
  root.add(box(9, 0.8, 13, mat(0x3b3b3b, 0.6), 0, 0.4, 0, 0.3));
  root.add(body);
  return {
    root, parts, screen, power: pw,
    // the cover comes off backwards and is set down beside the phone; parts then leave through the open back
    lid: (p) => { const a = Math.min(1, p * 2), q = Math.max(0, p * 2 - 1); back.position.set(q * W * 1.4, H / 2 + a * (D * 0.9 * Math.tan(0.12)), z0 - a * D * 0.9); }, // rises as it leaves: the body leans back
    outDir: () => ({ dir: new THREE.Vector3(0, 0.3, -1).normalize().applyQuaternion(body.getWorldQuaternion(new THREE.Quaternion())), dist: D * 1.3 }),
    onPower: () => {},
  };
}

const T = {
  logic: { name: "Mantık kartı ve mikroişlemci", t: "Tuşları okur, numarayı ekrana yazar, şebekeyle kanal anlaşmasını yönetir. Bugünkü bir çamaşır makinesinin denetleyicisinden bile basit.", like: "Santral memuru.", out: "Denetleyici yok: telefon açılmaz.", effect: "dead" },
  rf: { name: "Radyo (800 MHz analog verici-alıcı)", t: "Ses analog FM olarak gider. Konuşma şifresizdi: tarayıcı radyolarla dinlenebiliyordu.", like: "Telsiz.", out: "Radyo yok: telefon açılır ama arama gitmez." },
  synth: { name: "Frekans sentezleyici", t: "AMPS şebekesinin yüzlerce kanalından birine ayarlanır; baz istasyonu değiştikçe kanal da değişir (hücresel fikri bu).", like: "Radyonun kanal düğmesi, otomatik." },
  battery: { name: "NiCd pil", t: "Yaklaşık 30 dakika konuşma, 8 saat bekleme; şarj yaklaşık 10 saat sürüyordu.", like: "Küçük bir yakıt deposu, büyük bir susuzluk.", out: "Pil yok: telefon enerjisiz.", effect: "dead" },
  screen: { name: "LED ekran", t: "Sadece rakamları gösteren kırmızı ışıklı bir şerit. Harf, menü, mesaj yoktu.", like: "Hesap makinesi ekranı." },
};

export default {
  screen: { w: LW * 4, h: LH * 4, size: [3.9, 0.82], aspect: LW / LH },
  build({ scr }) { return build(scr); },
  createOS,
  simNote: "Görsel simülasyon: DynaTAC'ın tuş takımı, kırmızı LED ekranı, arama, hafıza (STO/RCL) ve kısa pil ömrü canlandırıldı. Ekrandaki kısaltmalar 7 parçalı LED'in gösterebildiği harflerle yazıldı. Motorola logosu kullanılmadı.",
  views: { genel: { pos: [24, 28, 42], target: [0, 13, 0] }, ekran: { pos: [0, 19, 13], target: [0, 18, 2] } },
  minDistance: 8,
  spotBase: [14, 4],
  special: [["SND", "SND"], ["END", "END"], ["CLR", "CLR"], ["STO", "STO"], ["RCL", "RCL"]],
  tour: ["logic", "rf", "synth", "battery", "screen"].map((p) => ({ part: p, ...T[p] })),
  firstSteps: [
    { t: "Güç düğmesi tepede, antenin yanında. Ona ya da <b>Aç</b>'a bas.", target: "power", check: (S) => S.on },
    { t: "Ekran testi: tüm LED'ler bir an yanar.", target: "screen", check: (S) => S.started },
  ],
  lessons: [
    { title: "İlk cep telefonu araması", steps: [
      { t: "Tuş takımından bir numara çevir (ya da klavyende rakamlara bas).", check: (S) => S.digits.length >= 7, doIt: (os) => { os.state.digits = "5551234"; }, why: "Ekranda sadece rakamlar var: rehber, isim, mesaj yok. Numarayı önce yazıp sonra gönderiyorsun." },
      { t: "Yeşil <b>SND</b> (gönder) tuşuna bas (ya da Enter).", check: (S) => !!S.called, doIt: (os) => os.key({ key: "SND" }), why: "SND numarayı şebekeye yollar. Telefon, en yakın baz istasyonuyla boş bir kanal anlaşır: 'hücresel' adı bu hücrelerden gelir." },
      { t: "Kırmızı <b>END</b> ile kapat (ya da Esc).", check: (S) => S.hungUp, doIt: (os) => os.key({ key: "END" }) },
    ] },
    { title: "Hafıza: STO ve RCL", steps: [
      { t: "Bir numara yaz, <b>STO</b>'ya bas, sonra bir rakama bas: numara o hafızaya yazılır.", check: (S) => S.stored, doIt: (os) => { os.state.digits = "2125550000"; os.key({ key: "STO" }); os.key({ key: "1" }); }, why: "Rehber yerine 'hızlı arama' hafızaları vardı: her rakam bir numarayı tutar." },
      { t: "<b>CLR</b> ile ekranı temizle, sonra <b>RCL</b> ve aynı rakam: numara geri gelir.", check: (S) => S.recalled, doIt: (os) => { os.state.digits = ""; os.key({ key: "RCL" }); os.key({ key: "1" }); } },
    ] },
    { title: "30 dakikalık pil", steps: [
      { t: "Bir arama başlat ve bekle. Burada 1 saniye = 1 dakika: pil 30 saniyede biter.", check: (S) => S.flat, doIt: (os) => os.dial("5551234"), why: "DynaTAC yaklaşık 800 gram ağırlığındaydı ve bunun büyük kısmı pildi. Buna rağmen konuşma süresi yaklaşık yarım saatti. Pil teknolojisi (NiCd → Li-ion) ve az enerji harcayan yongalar olmasa bugünkü telefonlar olamazdı." },
    ] },
  ],
};
