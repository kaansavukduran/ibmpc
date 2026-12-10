// Turns a short description of a PC era into a complete museum device: 3D model, BIOS, OS, tour and course.
import { desktopOS, APP_NAMES } from "./desktop.js";
import { buildPC, buildLaptop } from "./pc3d.js";

const TERM_TASKS = {
  bash: [["pwd", "Nerede olduğunu gösterir (print working directory)."], ["ls", "Bu klasördeki dosyaları listeler."], ["mkdir deneme", "deneme adında yeni bir klasör açar."], ["cd deneme", "O klasörün içine girer."], ["echo merhaba > not.txt", "Bir dosyaya 'merhaba' yazar."], ["cat not.txt", "Dosyanın içini gösterir."]],
  zsh: [["pwd", "Nerede olduğunu gösterir."], ["ls", "Dosyaları listeler."], ["mkdir deneme", "Yeni klasör açar."], ["cd deneme", "Klasöre girer."], ["echo merhaba > not.txt", "Dosyaya yazar."], ["cat not.txt", "Dosyayı okur."]],
  sh: [["pwd", "Nerede olduğunu gösterir."], ["ls", "Dosyaları listeler."], ["mkdir deneme", "Yeni klasör açar."], ["cd deneme", "Klasöre girer."], ["echo merhaba > not.txt", "Dosyaya yazar."], ["cat not.txt", "Dosyayı okur."]],
  cmd: [["cd", "Nerede olduğunu gösterir."], ["dir", "Dosyaları listeler (directory)."], ["mkdir deneme", "Yeni klasör açar."], ["cd deneme", "Klasöre girer."], ["echo merhaba > not.txt", "Dosyaya yazar."], ["type not.txt", "Dosyanın içini gösterir."]],
  ps5: [["Get-Location", "Nerede olduğunu gösterir (kısa adı: pwd)."], ["Get-ChildItem", "Dosyaları listeler (kısa adı: ls, dir)."], ["mkdir deneme", "Yeni klasör açar."], ["cd deneme", "Klasöre girer."], ["Set-Content not.txt merhaba", "Dosyaya yazar."], ["Get-Content not.txt", "Dosyayı okur (kısa adı: cat)."]],
  ps7: [["Get-Location", "Nerede olduğunu gösterir (kısa adı: pwd)."], ["Get-ChildItem", "Dosyaları listeler."], ["mkdir deneme", "Yeni klasör açar."], ["cd deneme", "Klasöre girer."], ["Set-Content not.txt merhaba", "Dosyaya yazar."], ["Get-Content not.txt", "Dosyayı okur."]],
};
TERM_TASKS.fish = TERM_TASKS.bash;

const ran = (os, cmd) => os?.state.cmds.some((c) => c.toLowerCase().replace(/\s+/g, " ") === cmd.toLowerCase());

/** Standard course for a desktop-era computer. */
export function desktopLessons(spec) {
  const L = [];
  const o = spec.os;
  const setupName = o.post?.setupKeyName;
  if (o.post) {
    L.push({ title: "Açılış: POST ve BIOS", steps: [
      { t: "Bilgisayarı aç ve ekranı izle. İlk yazılar <b>BIOS</b>'tan gelir: işlemciyi tanır, belleği sayar, diskleri arar. Bu kontrolün adı <b>POST</b> (açılış öz testi).", target: "power", check: (S) => S.posted || S.setupSeen, why: "BIOS anakarttaki küçük bir yongadaki programdır. İşletim sisteminden önce çalışır ve donanımı hazırlar." },
      ...(setupName ? [
        { t: `Yeniden başlat (kapat-aç) ve yazılar akarken <b>${setupName}</b> tuşuna bas. BIOS kurulum ekranı açılır.`, check: (S) => S.setupSeen, doIt: (os) => os.enterSetup(), why: "Kurulum (setup) ekranında saat, önyükleme sırası gibi ayarlar CMOS denen küçük bir belleğe kaydedilir. Pil bu belleği canlı tutar." },
        { t: "<b>Önyükleme sırası</b> satırına gel (↑↓) ve Enter ile değiştir. Sonra <b>F10</b> ile kaydet.", check: (S) => S.setupSaved, doIt: (os) => os.setupBoot?.(1), why: "Önyükleme sırası: bilgisayar işletim sistemini hangi aygıtta arayacak. Yanlış seçilirse sistem bulunamaz." },
        { t: "Sistem açılmadıysa nedenini ekranda oku. Tekrar kuruluma girip sırayı düzelt, kaydet. Masaüstüne kadar aç.", check: (S) => S.desktop || (S.started && !S.bootFail), doIt: (os) => { if (os.state.bootFail || os.phase === "setup") os.setupBoot?.(0); }, why: "Gerçek hayatta da 'Disk bulunamadı' hatalarının çoğu yanlış önyükleme sırasından gelir." },
      ] : []),
    ] });
  }
  if (o.text) {
    L.push({ title: o.text.lessonTitle || "Metin ekranı ve komut istemi", steps: [
      { t: o.text.intro || "Açılış mesajlarından sonra yanıp sönen imleci gör. Burası <b>komut satırı</b>: yazdığını Enter ile çalıştırır.", check: (S) => S.started || S.desktop },
      ...(TERM_TASKS[o.text.shell] || []).slice(0, o.textOnly ? 6 : 3).map(([c, why]) => ({ t: `<b>${c}</b> yaz ve Enter'a bas.`, type: c, check: (S, os) => ran(os, c), why, doIt: (os) => os.typeLine(c) })),
      ...(o.text.launch ? [{ t: `Şimdi grafik arayüzü başlat: <b>${o.text.launch}</b> yaz, Enter.`, type: o.text.launch, doIt: (os) => os.typeLine(o.text.launch), check: (S) => S.launched || S.desktop, why: o.text.launchWhy || "Bu sürümde pencereli arayüz, DOS'un üstünde çalışan bir programdı." }] : []),
    ] });
  }
  if (!o.textOnly) {
    L.push({ title: "Masaüstü: pencere aç, taşı, kapat", steps: [
      { t: `Masaüstü geldi. Bir simgeye <b>iki kez tıkla</b> (dokunmatikte: önce seç, sonra bir kez daha dokun). Ya da ${o.theme === "mac1" || o.theme === "gem" || o.theme === "aqua" || o.theme === "macos" ? "sol üstteki menüden" : o.theme === "win3" ? "Program Yöneticisi'nden" : "Başlat menüsünden"} bir uygulama aç.`, check: (S) => S.opened.length > 0 && S.desktop, doIt: (os) => os.open("notes") },
      o.theme === "win1"
        ? { t: "İkinci bir uygulama aç. Windows 1.0 pencereleri üst üste bindirmez: ekranı paylaştırıp <b>yan yana dizer</b>.", check: (S) => S.opened.length >= 2, doIt: (os) => os.open("calc"), why: "Üst üste binen pencereler o yıllarda Apple ile hukuki tartışma konusuydu; Windows 2.0'da geldi." }
        : { t: "Pencereyi <b>başlık çubuğundan</b> tutup sürükle.", check: (S) => S.moved, doIt: (os) => { if (!os.wins().length) os.open("notes"); os.moveTop(); }, why: "Başlık çubuğu pencerenin tutma yeri. Bu fikir 1970'lerin Xerox Alto araştırmalarından gelir." },
      { t: "Pencereyi kapat: başlık çubuğundaki <b>kapat düğmesine</b> bas.", check: (S) => S.closed, doIt: (os) => { if (!os.wins().length) os.open("notes"); os.closeTop(); } },
    ] });
    L.push({ title: "Dosya: yaz ve kaydet", steps: [
      { t: `<b>${o.names?.notes || APP_NAMES.notes}</b> uygulamasını aç.`, check: (S, os) => S.opened.includes("notes") && !!os?.wins().some((w) => w.app === "notes"), doIt: (os) => os.open("notes") },
      { t: "Birkaç kelime yaz. Klavyeyi kullan (telefonda alttaki yazma çubuğu).", check: (S, os) => os?.wins().some((w) => w.app === "notes"), type: "Merhaba müze" },
      { t: "Üstteki <b>Kaydet</b> düğmesine bas. Dosya, Belgeler klasörüne kaydedilir ve tarayıcında saklanır.", check: (S) => S.saved, doIt: (os) => os.wins().find((w) => w.app === "notes")?.inst.save() },
      { t: `<b>${o.names?.files || APP_NAMES.files}</b> uygulamasını aç, Belgeler klasörüne girip dosyanı bul.`, check: (S) => S.opened.includes("files"), doIt: (os) => os.open("files") },
    ] });
  }
  if (o.shell) {
    const tasks = TERM_TASKS[o.shell] || TERM_TASKS.bash;
    L.push({ title: `${o.termName || "Terminal"}: komutlarla konuşmak`, steps: [
      { t: `<b>${o.termName || "Terminal"}</b> uygulamasını aç.`, check: (S) => S.opened.includes("term"), doIt: (os) => os.open("term") },
      ...tasks.map(([c, why]) => ({ t: `<b>${c}</b> yaz, Enter.`, type: c, check: (S, os) => ran(os, c), why, doIt: (os) => os.typeLine(c) })),
    ] });
  }
  if (!o.textOnly && o.apps?.includes("mines")) {
    L.push({ title: "Serbest alan: oyna ve keşfet", steps: [
      { t: `<b>${o.names?.mines || APP_NAMES.mines}</b> oyununu aç ve bir oyun bitir. Fareyi doğru kullanmayı öğretmek için bu tür oyunlar sistemlerle birlikte gelirdi.`, check: (S) => !!S.mines, doIt: (os) => os.playMines() },
      ...(o.apps.includes("settings") ? [{ t: `<b>${o.names?.settings || APP_NAMES.settings}</b> ile masaüstü arka planını değiştir.`, check: (S) => S.wall, doIt: (os) => os.pickWallpaper() }] : []),
    ] });
  }
  if (o.post) {
    L.push({ title: "Laboratuvar: kır ve düzelt", steps: [
      { t: "Bilgisayarı kapat. <b>İçini aç</b> ve turda <b>bellek</b>ı (RAM) sök. Kapağı kapat, aç.", check: (S) => !!S.fatal || (S.on && !S.booted && S.removedCount > 0), offOk: true, doIt: (os) => os.museum?.swapPart("ram", true), why: "Bellek olmadan BIOS ekranı bile çizemez: bip sesleriyle uyarır. Teknisyenler bu bip kodlarını dinleyerek arızayı bulurdu." },
      { t: "Kapat, belleği yerine tak (<b>Yerine tak</b>), tekrar aç. Masaüstüne kadar gelsin.", check: (S) => !S.fatal && S.booted && !S.removedCount && (S.desktop || S.started), offOk: true, doIt: (os) => os.museum?.swapPart("ram", false) },
    ] });
  }
  return L.concat(spec.lessons || []);
}

/** Standard PC tour texts; device-specific ones override by part name. */
const TOUR_TEXT = {
  cpu: { name: "İşlemci", t: "Bütün hesapları yapan yonga.", like: "Aşçı.", out: "İşlemci yok: hiçbir şey çalışmaz, fanlar döner ama ekran gelmez.", effect: "dead" },
  ram: { name: "Bellek (RAM)", t: "Çalışan programlar ve açık belgeler burada durur. Elektrik kesilince silinir.", like: "Çalışma masası.", out: "Bellek yok: BIOS bip sesleriyle uyarır, ekran gelmez." },
  gpu: { name: "Ekran kartı", t: "Görüntüyü üretip monitöre yollar.", like: "Ressam.", out: "Ekran kartı yok: bip sesi, görüntü yok." },
  hdd: { name: "Sabit disk", t: "İşletim sistemi ve dosyalar burada kalıcı olarak saklanır.", like: "Kitaplık.", out: "Disk yok: BIOS 'sistem diski bulunamadı' der." },
  psu: { name: "Güç kaynağı", t: "Prizdeki 220 V'u bilgisayarın kullandığı 12, 5 ve 3,3 V'a çevirir.", like: "Trafo.", out: "Güç kaynağı yok: hiçbir şey çalışmaz.", effect: "dead" },
  battery: { name: "CMOS pili", t: "BIOS ayarlarını ve saati, bilgisayar kapalıyken de hatırlatan küçük pil.", like: "Not defterini açık tutan mandal.", out: "Pil yok: bilgisayar açılır ama BIOS ayarları her kapatışta fabrika değerine döner." },
  bios: { name: "BIOS yongası", t: "Açılışta ilk çalışan program bu yongada saklı.", like: "Sabah alarmı.", out: "BIOS yok: işlemci ne yapacağını bilemez.", effect: "dead" },
  fd35: { name: "3,5 inç disket sürücü", t: "1,44 MB'lık disketleri okur.", like: "Posta kutusu." },
  fd525: { name: "5,25 inç disket sürücü", t: "Eski, büyük ve esnek disketler için.", like: "Eski posta kutusu." },
  cd: { name: "CD-ROM sürücü", t: "650 MB'lık CD'leri okur: o güne kadar disketlerle gelen programlar tek diske sığdı.", like: "Ansiklopedi rafı." },
  kbd: { name: "Klavye", t: "Yazdıkların klavye denetleyicisi üzerinden işlemciye gider.", like: "Bilgisayarın kulağı.", out: "Klavye yok: BIOS 'Klavye hatası' der, yazamazsın.", effect: "noKeys" },
  ssd: { name: "SSD", t: "Hareketli parçası olmayan, çok hızlı kalıcı depolama.", like: "Cepteki not defteri.", out: "SSD yok: işletim sistemi bulunamaz." },
  fan: { name: "Fan", t: "Isınan yongaları serinletir.", like: "Vantilatör." },
  npu: { name: "NPU (yapay zekâ birimi)", t: "Yapay zekâ hesaplarını az enerjiyle yapan özel birim.", like: "Hızlı hesap yapan yardımcı." },
};

/**
 * spec: {
 *   form: "desktop" | "tower" | "laptop", pc: buildPC/buildLaptop options,
 *   screen: { lw, lh, scale }, os: desktopOS cfg (without lw/lh),
 *   tour: { part: {...overrides} } and order, views, simNote, firstSteps, lessons, special
 * }
 */
export function pcDevice(spec) {
  const scale = spec.screen.scale || 1;
  const W = spec.screen.lw * scale, H = spec.screen.lh * scale;
  const laptop = spec.form === "laptop";
  const order = spec.tourOrder || (laptop ? ["cpu", "ram", "ssd", "battery", "fan", "kbd"] : ["cpu", "ram", "gpu", "hdd", "psu", "battery", "kbd"]);
  const tour = order.map((p) => ({ part: p, ...TOUR_TEXT[p], ...(spec.tour?.[p] || {}), ...(spec.swaps?.[p] ? { swap: spec.swaps[p] } : {}) }));
  const osCfg = { ...spec.os, lw: spec.screen.lw, lh: spec.screen.lh };
  if (osCfg.post) osCfg.post = { ram: "ram", video: laptop ? null : "gpu", disk: laptop ? "ssd" : "hdd", kbd: "kbd", ...osCfg.post, swapOpts: spec.swaps || {} };
  // part lab: a faster processor or an SSD shortens the operating system's start-up
  if (spec.swaps && osCfg.splashMs) {
    const base = osCfg.splashMs;
    Object.defineProperty(osCfg, "splashMs", { get: () => {
      let k = 1;
      for (const [p, opts] of Object.entries(spec.swaps)) { const o = opts.find((x) => x.id === spec._ctx?.swap?.(p)); if (o?.speed) k *= o.speed; }
      return base / k;
    } });
  }
  // part lab: the About window shows the installed part (option.about = [old line, new line])
  if (spec.swaps && osCfg.about) {
    const base = osCfg.about;
    Object.defineProperty(osCfg, "about", { get: () => {
      let lines = base;
      for (const [p, opts] of Object.entries(spec.swaps)) { const o = opts.find((x) => x.id === spec._ctx?.swap?.(p)); if (o?.about) lines = lines.map((l) => (l === o.about[0] ? o.about[1] : l)); }
      return lines;
    } });
  }
  if (spec.build && !spec.firstSteps) spec.firstSteps = [
    { t: spec.powerHint || "Açma düğmesine ya da <b>Aç</b>'a bas.", target: "power", check: (S) => S.on },
    { t: spec.bootHint || "Açılışı izle.", target: "screen", check: (S) => S.started || S.desktop },
  ];
  return {
    screen: { w: W, h: H, size: spec.screen.size || [30, 22], aspect: spec.screen.aspect || spec.screen.lw / spec.screen.lh },
    build({ scr }) {
      const b = spec.build ? spec.build(scr) : laptop ? buildLaptop(scr, spec.pc) : buildPC(scr, { form: spec.form, ...spec.pc });
      // CMOS battery out: BIOS forgets its settings at power off
      const onPower = b.onPower;
      b.onPower = (on) => { onPower(on); if (!on && spec._ctx && b.parts.battery && spec._missing?.("battery")) spec._ctx.store.set("bios", {}); };
      return b;
    },
    createOS(ctx) { spec._ctx = ctx; spec._missing = ctx.missing; return desktopOS(ctx, osCfg); },
    simNote: spec.simNote,
    views: spec.views || (laptop
      ? { genel: { pos: [30, 40, 52], target: [0, 8, -2] }, ekran: { pos: [0, 14, 30], target: [0, 11, -8] }, ic: { pos: [0, 40, 22], target: [0, 0, 0] } }
      : spec.form === "tower"
        ? { genel: { pos: [62, 62, 110], target: [8, 18, 0] }, ekran: { pos: [-4, 28, 44], target: [-4, 26, -8] }, ic: { pos: [86, 34, 30], target: [36, 20, -4] } }
        : { genel: { pos: [52, 66, 112], target: [0, 22, 0] }, ekran: { pos: [0, 34, 46], target: [0, 31, -2] }, ic: { pos: [0, 56, 50], target: [0, 4, -4] } }),
    tourDir: spec.tourDir || (spec.form === "tower" ? [1, 0.6, 0.3] : undefined),
    spotBase: spec.spotBase || (laptop ? [32, 6] : spec.form === "tower" ? [66, 6] : [40, 30]),
    special: spec.special || [["Esc", "Escape"], ...(osCfg.post?.setupKey ? [[osCfg.post.setupKeyName || osCfg.post.setupKey, osCfg.post.setupKey]] : []), ["F10", "F10"], ["↑", "ArrowUp"], ["↓", "ArrowDown"], ["Tab", "Tab"]],
    tour,
    firstSteps: spec.firstSteps || [
      { t: laptop ? "Güç düğmesi klavyenin sağ üst köşesinde. Ona ya da <b>Aç</b>'a bas." : "Güç düğmesi kasanın önünde. Ona ya da <b>Aç</b>'a bas.", target: "power", check: (S) => S.on },
      { t: "Açılışı izle: önce BIOS, sonra işletim sistemi yüklenir.", target: "screen", check: (S) => S.started || S.desktop },
    ],
    lessons: desktopLessons(spec),
  };
}

/** File system of a DOS/Windows 3.x/9x machine: C:\DOS, C:\WINDOWS and the config files. */
export function dosInit({ win = null, autoexec = "", diskMB = 40 } = {}) {
  return (fs, sh) => {
    // dir reports free space that fits the era's disk (about two thirds free)
    if (sh) sh.opt.diskFree = Math.round(diskMB * 1048576 * 0.68 / 2048) * 2048;
    fs.mkdir("/DOS", true);
    for (const f of ["FORMAT.COM", "EDIT.COM", "MEM.EXE", "XCOPY.EXE", "CHKDSK.EXE", "FDISK.EXE"]) fs.writeFile(`/DOS/${f}`, "(program)");
    fs.writeFile("/CONFIG.SYS", "DEVICE=C:\\DOS\\HIMEM.SYS\nFILES=30\nBUFFERS=20\n");
    fs.writeFile("/AUTOEXEC.BAT", `@ECHO OFF\nPROMPT $P$G\nPATH C:\\DOS${win ? ";C:\\WINDOWS" : ""}\n${autoexec}`);
    if (win) {
      fs.mkdir("/WINDOWS/SYSTEM", true);
      for (const f of ["WIN.COM", "WIN.INI", "SYSTEM.INI", "NOTEPAD.EXE", "CALC.EXE", "PBRUSH.EXE"]) fs.writeFile(`/WINDOWS/${f}`, f.endsWith(".INI") ? `[windows]\n; Windows ${win}\n` : "(program)");
    }
    fs.mkdir("/BELGELER", true);
    // the shell starts from a modern Windows tree: drop the folders a DOS-era disk never had
    const modern = ["PerfLogs", "Program Files (x86)", "Users", "Windows", ...(win === "95" ? [] : ["Program Files"])];
    for (const d of modern) { try { fs.remove(`/${d}`, true); } catch { /* not there */ } }
    // DOS has no file permissions: the whole disk belongs to the user, so mkdir C:\X works
    const own = (n) => { n.owner = fs.user; n.group = fs.group; n.children?.forEach(own); };
    own(fs.root);
  };
}
