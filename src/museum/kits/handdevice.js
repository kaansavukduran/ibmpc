// 3D slab devices (phones, PDAs, tablets) and a factory that wires them to handheldOS with a tour and a course.
import { THREE, M, mat, box, cyl, group, label, tag, screenSurface, keyRows, squareChip, board } from "../kit3d.js";
import { handheldOS } from "./handheld.js";

/**
 * Slab device standing on a small stand. o: { w, h, d, color, back, sw, sh, sy, r, homeBtn, kind: "lcd"|"crt", buttons: [...] , lean }
 * Front faces +z. Returns { root, parts, screen, power, lid, onPower, body }.
 */
export function slab(scr, o) {
  const root = new THREE.Group();
  const parts = {};
  const W = o.w, H = o.h, D = o.d;
  const body = group();
  const shell = mat(o.color ?? 0x1c1c1e, o.rough ?? 0.4, o.metal ?? 0.3);
  body.add(box(W, H, D * 0.45, shell, 0, H / 2, D * 0.25, Math.min(o.r ?? 0.6, D * 0.2)));
  body.add(box(W - 0.2, H - 0.2, 0.05, mat(o.glass ?? 0x0a0a0a, 0.1), 0, H / 2, D * 0.25 + D * 0.225 + 0.01, 0));
  const screen = screenSurface(o.sw, o.sh, scr, { kind: o.kind || "lcd", offColor: o.offColor ?? 0x0b0c0c });
  screen.mesh.position.set(0, o.sy ?? H / 2, D * 0.5 + 0.04);
  body.add(screen.mesh);
  // Inside, stacked so that nothing passes into anything (exploded-3d rule 1). Front is +z.
  // fB: back face of the front shell. The board lies against it; chips sit on the board's back and face the back cover.
  const fB = D * 0.025, TB = 0.16;
  const inner = group();
  const b = board(W * 0.8, H * 0.35, { m: M.pcb });
  b.rotation.x = -Math.PI / 2; b.position.set(0, H * 0.72, fB);
  inner.add(b);
  const put = (name, obj, x, y, z, flat = true) => { obj.position.set(x, y, z); if (flat) obj.rotation.x = -Math.PI / 2; tag(obj, { part: name }); parts[name] = obj; inner.add(obj); };
  put("soc", squareChip(Math.min(W * 0.22, 2.2), o.soc || "SoC", M.chip, 0.12), -W * 0.15, H * 0.75, fB - TB);
  put("ram", squareChip(Math.min(W * 0.16, 1.4), "RAM", M.chip, 0.1), W * 0.18, H * 0.79, fB - TB);
  put("storage", squareChip(Math.min(W * 0.18, 1.6), o.storageLabel || "BELLEK", mat(0x222222, 0.4), 0.1), W * 0.18, H * 0.64, fB - TB);
  const bt = Math.min(0.4, D * 0.3);
  put("battery", box(W * 0.78, H * 0.45, bt, mat(o.batColor ?? 0x3a3f4a, 0.6), 0, 0, 0, 0.1), 0, H * 0.3, fB - bt / 2, false);
  const camR = Math.min(W * 0.08, 0.6), camT = 0.3;
  if (o.camera !== false) { const c = cyl(camR, camT, mat(0x111111, 0.2), 20, 0, 0, 0); c.rotation.x = Math.PI / 2; put("camera", c, -W * 0.3, H * 0.935, fB - camT / 2, false); }
  put("radio", box(W * 0.25, H * 0.03, 0.15, M.steel, 0, 0, 0, 0.02), W * 0.1, H * 0.94, fB - 0.075, false);
  body.add(inner);
  // back cover: a tray (plate + rim), hollow, so the parts are not buried in it
  const depth = Math.max(TB + 0.12, bt, o.camera !== false ? camT : 0, 0.15) + 0.03; // room inside
  const zIn = fB - depth, zOut = Math.min(-D * 0.45, zIn - 0.08);
  const backM = mat(o.back ?? o.color ?? 0x1c1c1e, o.rough ?? 0.4, o.metal ?? 0.3);
  const back = group();
  const z0 = -D * 0.2; // the group's origin, kept from the old solid cover so the lid animation stays the same
  back.add(box(W, H, zIn - zOut, backM, 0, 0, (zIn + zOut) / 2 - z0, Math.min(o.r ?? 0.6, (zIn - zOut) * 0.45)));
  const rimT = 0.12, rh = fB - zIn;
  back.add(box(W, rimT, rh, backM, 0, H / 2 - rimT / 2, (fB + zIn) / 2 - z0, 0.02));
  back.add(box(W, rimT, rh, backM, 0, -H / 2 + rimT / 2, (fB + zIn) / 2 - z0, 0.02));
  back.add(box(rimT, H - 2 * rimT, rh, backM, W / 2 - rimT / 2, 0, (fB + zIn) / 2 - z0, 0.02));
  back.add(box(rimT, H - 2 * rimT, rh, backM, -W / 2 + rimT / 2, 0, (fB + zIn) / 2 - z0, 0.02));
  back.position.set(0, H / 2, z0);
  tag(back, { action: "lid" });
  body.add(back);
  // power button on the side (or top)
  const pw = box(0.25, Math.max(0.8, H * 0.08), Math.min(0.5, D * 0.4), mat(o.btnColor ?? 0x555555, 0.4, 0.4), W / 2 + 0.08, H * 0.8, 0, 0.08);
  tag(pw, { action: "power" });
  body.add(pw);
  if (o.homeBtn) {
    const hb = cyl(o.homeBtn, 0.08, mat(0x111111, 0.3), 24, 0, o.homeY ?? H * 0.06, D * 0.5 + 0.03);
    hb.rotation.x = Math.PI / 2;
    tag(hb, { act: "home" });
    body.add(hb);
  }
  if (o.extra) o.extra(body, parts);
  const lean = o.lean ?? 0.28;
  body.rotation.x = -lean;
  // leaning back, the back cover's lower edge dips by -zOut * sin(lean): lift the body so it rests on the stand, not in it
  body.position.set(0, 1.2 + Math.max(0, -zOut) * Math.sin(lean) + 0.05, 0);
  // stand
  root.add(box(W * 0.9, 1.2, Math.max(4, H * 0.3), mat(0x3b3b3b, 0.6), 0, 0.6, -H * 0.1, 0.3));
  root.add(body);
  return {
    root, parts, screen, power: pw, body,
    // parts come out through the open back, along the body's -z
    // (and a little upwards, so a part low in a leaning body clears the stand)
    outDir: () => ({ dir: new THREE.Vector3(0, 0, -1).applyQuaternion(body.getWorldQuaternion(new THREE.Quaternion())).add(new THREE.Vector3(0, 0.6, 0)).normalize(), dist: Math.max(6, W * 1.2) }),
    // the cover comes off backwards, then is set down beside the body, out of the parts' way
    // (the body leans back, so straight out along its -z would also go down into the stand: rise in step with it)
    lid: (p) => { const a = Math.min(1, p * 2), s = Math.max(0, p * 2 - 1); back.position.set(s * W * 1.15, H / 2 + a * D * 1.5 * Math.tan(lean) + s * H * 0.05, z0 - a * D * 1.5); }, // no turn: turning it about its tilted axis would swing a corner into the body or down into the stand
    onPower: () => {},
  };
}

const PART_TEXT = {
  soc: { name: "İşlemci (yonga üstü sistem)", t: "İşlemci, grafik ve radyo denetimi tek yongada.", like: "Beyin.", out: "Yonga yok: cihaz açılmaz.", effect: "dead" },
  ram: { name: "Çalışma belleği", t: "Açık uygulamalar burada durur.", like: "Masa.", out: "Bellek yok: açılmaz.", effect: "dead" },
  storage: { name: "Kalıcı bellek (flash)", t: "Uygulamalar, fotoğraflar ve notlar burada kalır.", like: "Çekmece.", out: "Flash yok: işletim sistemi bulunamaz.", effect: "dead" },
  battery: { name: "Pil", t: "Lityum-iyon.", like: "Yakıt deposu.", out: "Pil yok: cihaz enerjisiz kalır.", effect: "dead" },
  camera: { name: "Kamera", t: "Arka kamera modülü.", like: "Göz." },
  radio: { name: "Radyo ve anten", t: "Baz istasyonuyla konuşan kısım.", like: "Kulak ve ağız.", out: "Radyo yok: arama yapılamaz (cihaz yine açılır)." },
  screen: { name: "Ekran", t: "Görüntü ve dokunma algılayıcı.", like: "Pencere." },
};

export function handLessons(spec) {
  const L = [];
  const o = spec.os;
  const has = (a) => (o.apps || []).includes(a);
  L.push({ title: "İlk dokunuş", steps: [
    ...(o.lock ? [{ t: o.lock === "slide" ? "Kilit ekranındaki düğmeyi <b>sağa kaydır</b>." : "Ekrana <b>dokun</b> ya da yukarı kaydır: kilit açılır.", check: (S) => S.unlocked, doIt: (os) => os.unlock() }] : []),
    { t: `${o.home === "list" ? "Listeden" : "Ana ekrandan"} bir uygulamaya <b>dokun</b>.`, check: (S) => S.opened.length > 0, doIt: (os) => os.open((o.apps || [])[0]) },
    { t: spec.homeHint || "Ana ekrana dön: <b>Ana ekran</b> düğmesine bas (ya da Esc).", check: (S) => S.home > 0, doIt: (os) => os.home() },
  ] });
  if (has("notes") || has("messages")) {
    const a = has("notes") ? "notes" : "messages";
    L.push({ title: "Yazmak", steps: [
      { t: `<b>${o.names?.[a] || (a === "notes" ? "Notlar" : "Mesajlar")}</b>'ı aç.`, check: (S) => S.opened.includes(a), doIt: (os) => os.open(a) },
      { t: o.keyboard === "screen" ? "Ekrandaki klavyeyle birkaç harf yaz (ya da bilgisayar klavyeni kullan)." : "Klavyeyle birkaç harf yaz.", check: (S) => S.typed.length >= 3, doIt: (os) => os.typeText("merhaba") },
      a === "notes" ? { t: "Sağ üstteki <b>Kaydet</b>'e dokun.", check: (S) => S.saved, doIt: (os) => os.app?.tap?.(9999, 0) } : { t: "<b>Enter</b> ile gönder.", check: (S) => S.msgs > 0, doIt: (os) => os.app?.key?.({ key: "Enter" }) },
    ] });
  }
  if (has("phone")) L.push({ title: "Telefon etmek", steps: [
    { t: "<b>Rehber</b>'den birine dokun ya da <b>Telefon</b>'dan numara çevirip <b>Ara</b>'ya bas.", check: (S) => !!S.called, doIt: (os) => { os.open("phone"); os.app.dial("0532 111 22 33"); } },
    { t: "Konuşma başladı (temsilî). <b>Kapat</b>'a bas.", check: (S) => S.hungUp, doIt: (os) => os.app?.tap?.(0, 9999) },
  ] });
  if (has("sketch")) L.push({ title: o.stylus ? "Kalemle yazmak" : "Parmakla çizmek", steps: [
    { t: `<b>${o.names?.sketch || "Çizim"}</b>'i aç ve ekrana bir şey çiz.`, check: (S) => S.drew, doIt: (os) => os.scribble() },
  ] });
  if (has("snake")) L.push({ title: "Oyun molası", steps: [
    { t: "<b>Yılan</b>'ı aç. Ok tuşları ya da alttaki düğmelerle yönlendir, 2 yem ye.", check: (S) => S.score >= 2, doIt: (os) => os.autoSnake(2) },
  ] });
  return L.concat(spec.lessons || []);
}

/**
 * spec: { build(scr) | slab: {...}, screen: { lw, lh, scale, size }, os: handheldOS cfg, tour: {part: {...}}, tourOrder, ... }
 */
export function handDevice(spec) {
  const sc = spec.screen.scale || 1;
  const W = Math.round(spec.screen.lw * sc), H = Math.round(spec.screen.lh * sc);
  const order = spec.tourOrder || ["soc", "ram", "storage", "battery", "camera", "radio"];
  return {
    screen: { w: W, h: H, size: spec.screen.size, aspect: spec.screen.lw / spec.screen.lh },
    build({ scr }) { return spec.build ? spec.build(scr) : slab(scr, spec.slab); },
    createOS(ctx) {
      spec._ctx = ctx;
      const cfg = { ...spec.os, lw: spec.screen.lw, lh: spec.screen.lh };
      // part lab: the Settings screen shows the installed part (option.info = [old line, new line])
      if (spec.swaps && cfg.settingsInfo) {
        const base = cfg.settingsInfo;
        Object.defineProperty(cfg, "settingsInfo", { get: () => {
          let lines = base;
          for (const [p, opts] of Object.entries(spec.swaps)) { const o = opts.find((x) => x.id === ctx.swap?.(p)); if (o?.info) lines = lines.map((l) => (l === o.info[0] ? o.info[1] : l)); }
          return lines;
        } });
      }
      const os = handheldOS(ctx, cfg);
      // a missing radio means calls cannot connect
      return os;
    },
    simNote: spec.simNote,
    views: spec.views,
    minDistance: spec.minDistance ?? 8,
    spotBase: spec.spotBase || [18, 4],
    special: spec.special || [["Ana ekran", "Home"], ["⌫", "Backspace"], ["↵", "Enter"]],
    tour: [...order, ...Object.keys(spec.swaps || {}).filter((p) => !order.includes(p))]
      .map((p) => ({ part: p, ...PART_TEXT[p], ...(spec.tour?.[p] || {}), ...(spec.swaps?.[p] ? { swap: spec.swaps[p] } : {}) })),
    firstSteps: spec.firstSteps || [
      { t: spec.powerHint || "Güç düğmesi yanda. Ona ya da <b>Aç</b>'a bas.", target: "power", check: (S) => S.on },
      { t: spec.bootHint || "Açılışı izle.", target: "screen", check: (S) => S.started },
    ],
    lessons: handLessons(spec),
  };
}

export { keyRows, box, cyl, group, mat, M, label, tag, THREE, squareChip };
