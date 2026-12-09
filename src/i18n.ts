export type Lang = 'tr' | 'en';
export type T = { tr: string; en: string };

let current: Lang = 'tr';
export function setLang(l: Lang) {
  current = l;
  if (typeof document !== 'undefined') document.documentElement.lang = l;
}
export function lang(): Lang {
  return current;
}
export function tx(t: T | string): string {
  return typeof t === 'string' ? t : t[current];
}

const S = {
  appName: { tr: 'Terminal Kadıköy', en: 'Terminal Kadıköy' },
  tagline: { tr: 'Terminali gerçek bir terminalde, adım adım öğren.', en: 'Learn the terminal step by step, in a real-looking terminal.' },
  start: { tr: 'Başla', en: 'Start' },
  next: { tr: 'Devam', en: 'Continue' },
  back: { tr: 'Geri', en: 'Back' },
  skip: { tr: 'Bu adımı geç', en: 'Skip this step' },
  hint: { tr: 'İpucu', en: 'Hint' },
  solution: { tr: 'Çözümü göster', en: 'Show solution' },
  resetLesson: { tr: 'Dersi baştan başlat', en: 'Restart lesson' },
  nextLesson: { tr: 'Sonraki ders', en: 'Next lesson' },
  lessons: { tr: 'Dersler', en: 'Lessons' },
  sandbox: { tr: 'Serbest pratik', en: 'Free practice' },
  sandboxIntro: {
    tr: 'Serbest pratik modundasın. İstediğin komutu dene. Dosyaların bu tarayıcıda saklanır.\n\nKomut listesi için `help` (Linux) veya `ls /usr/bin` yaz.',
    en: 'You are in free practice mode. Try any command. Your files are saved in this browser.\n\nFor a list of commands, type `help` (Linux) or `ls /usr/bin`.',
  },
  sandboxIntroCmd: {
    tr: 'Serbest pratik modundasın. İstediğin komutu dene. Dosyaların bu tarayıcıda saklanır.\n\nKomut listesi için `help` yaz. Bir komutun yardımı için `dir /?` yaz.',
    en: 'You are in free practice mode. Try any command. Your files are saved in this browser.\n\nFor a list of commands, type `help`. For help on a command, type `dir /?`.',
  },
  sandboxIntroSh: {
    tr: 'Serbest pratik modundasın. Bu pencerede **sh (dash)** çalışıyor. Ok tuşları ve Tab burada çalışmaz.\n\nbash\'e geçmek için `bash` yaz. sh\'ye dönmek için `exit` yaz.',
    en: 'You are in free practice mode. This window runs **sh (dash)**. The arrow keys and Tab do not work here.\n\nTo switch to bash, type `bash`. To come back to sh, type `exit`.',
  },
  sandboxIntroFish: {
    tr: 'Serbest pratik modundasın. Bu pencerede **fish** çalışıyor. Gri öneriyi kabul etmek için → tuşuna bas.\n\nYardım için `help` yaz. Komutların listesi için `functions` yaz.',
    en: 'You are in free practice mode. This window runs **fish**. To accept the grey suggestion, press →.\n\nFor help, type `help`. For a list of functions, type `functions`.',
  },
  sandboxIntroWsl: {
    tr: 'Serbest pratik modundasın. Bu pencerede **WSL** içinde **Ubuntu bash** çalışıyor. Windows sürücüsü `/mnt/c` klasöründedir.\n\nWindows programlarını `.exe` uzantısıyla çalıştır. Örnek: `explorer.exe .`',
    en: 'You are in free practice mode. This window runs **Ubuntu bash** in **WSL**. The Windows drive is in the folder `/mnt/c`.\n\nRun Windows programs with the `.exe` extension. Example: `explorer.exe .`',
  },
  sandboxIntroGitBash: {
    tr: 'Serbest pratik modundasın. Bu pencerede **Git Bash** çalışıyor. `C:` sürücüsü `/c` klasöründedir.\n\n`git` hazırdır. Yapıştırmak için **Shift+Insert** kullan.',
    en: 'You are in free practice mode. This window runs **Git Bash**. The drive `C:` is in the folder `/c`.\n\n`git` is ready. To paste, use **Shift+Insert**.',
  },
  sandboxIntroArch: {
    tr: 'Serbest pratik modundasın. Bu pencere **GNOME Console**. İçinde **Arch Linux** ve **bash** çalışıyor.\n\nPaket aramak için `pacman -Ss tree` yaz. Kurmak için `sudo pacman -S tree` yaz.',
    en: 'You are in free practice mode. This window is **GNOME Console**. It runs **Arch Linux** and **bash**.\n\nTo search for a package, type `pacman -Ss tree`. To install it, type `sudo pacman -S tree`.',
  },
  sandboxIntroFedora: {
    tr: 'Serbest pratik modundasın. Bu pencere **Ptyxis**. İçinde **Fedora 45** ve **bash** çalışıyor.\n\nPaket aramak için `dnf search tree` yaz. Kurmak için `sudo dnf install tree` yaz.',
    en: 'You are in free practice mode. This window is **Ptyxis**. It runs **Fedora 45** and **bash**.\n\nTo search for a package, type `dnf search tree`. To install it, type `sudo dnf install tree`.',
  },
  sandboxIntroFreeBsd: {
    tr: 'Serbest pratik modundasın. Bu, **FreeBSD 15.1** metin konsoludur. Kabuk **sh**.\n\nYönetici olmak için `su` yaz, çıkmak için `exit` yaz. Paket kurmak için yönetici olarak `pkg install tree` yaz.',
    en: 'You are in free practice mode. This is the text console of **FreeBSD 15.1**. The shell is **sh**.\n\nTo become administrator, type `su`. To leave, type `exit`. To install a package, type `pkg install tree` as administrator.',
  },
  sandboxIntroOpenBsd: {
    tr: 'Serbest pratik modundasın. Bu, **OpenBSD 8.0** metin konsoludur. Kabuk **ksh**.\n\nBir komutu yönetici olarak çalıştırmak için önüne `doas` yaz. Paket kurmak için `doas pkg_add tree` yaz.',
    en: 'You are in free practice mode. This is the text console of **OpenBSD 8.0**. The shell is **ksh**.\n\nTo run a command as administrator, put `doas` before it. To install a package, type `doas pkg_add tree`.',
  },
  sandboxIntroAlpine: {
    tr: 'Serbest pratik modundasın. Bu, bir **Docker konteynerindeki Alpine Linux 3.25** sistemidir. Kabuk **BusyBox ash**. root olarak çalışıyorsun.\n\nPaket kurmak için `apk add tree` yaz.',
    en: 'You are in free practice mode. This is **Alpine Linux 3.25 in a Docker container**. The shell is **BusyBox ash**. You work as root.\n\nTo install a package, type `apk add tree`.',
  },
  sandboxIntroTcsh: {
    tr: 'Serbest pratik modundasın. Bu, **FreeBSD 15.1** metin konsoludur. Kabuk **tcsh**.\n\nDeğişken için `set x = 5`, ortam değişkeni için `setenv AD deger` yaz.',
    en: 'You are in free practice mode. This is the text console of **FreeBSD 15.1**. The shell is **tcsh**.\n\nFor a variable, type `set x = 5`. For an environment variable, type `setenv NAME value`.',
  },
  sandboxIntroNu: {
    tr: 'Serbest pratik modundasın. Bu pencerede **Nushell** çalışıyor. Komutlar metin değil, tablo ve kayıt verir.\n\nYardım için `help commands` yaz. Gri öneriyi kabul etmek için → tuşuna bas.',
    en: 'You are in free practice mode. This window runs **Nushell**. Commands give tables and records, not text.\n\nFor help, type `help commands`. To accept the grey suggestion, press →.',
  },
  sandboxIntroWin: {
    tr: 'Serbest pratik modundasın. İstediğin komutu dene. Dosyaların bu tarayıcıda saklanır.\n\nKomut listesi için `Get-Command` yaz. Bir komutun yardımı için `Get-Help Get-ChildItem` yaz.',
    en: 'You are in free practice mode. Try any command. Your files are saved in this browser.\n\nFor a list of commands, type `Get-Command`. For help on a command, type `Get-Help Get-ChildItem`.',
  },
  sandboxReset: { tr: 'Dosyaları sıfırla', en: 'Reset files' },
  terminal: { tr: 'Terminal görünümü', en: 'Terminal look' },
  language: { tr: 'Dil', en: 'Language' },
  roadmap: { tr: 'Yol haritası', en: 'Roadmap' },
  settings: { tr: 'Ayarlar', en: 'Settings' },
  step: { tr: 'Adım', en: 'Step' },
  of: { tr: '/', en: '/' },
  done: { tr: 'Tamamlandı', en: 'Completed' },
  lessonDone: { tr: 'Ders tamamlandı.', en: 'Lesson completed.' },
  courseDone: { tr: 'Bu yolun bütün derslerini bitirdin.', en: 'You finished all lessons of this path.' },
  wellDone: { tr: 'Doğru.', en: 'Correct.' },
  expected: { tr: 'Beklenen komut:', en: 'Expected command:' },
  tryAgain: { tr: 'Bu komut değil. Tekrar dene.', en: 'Not this command. Try again.' },
  typeIt: { tr: 'Terminale yaz ve Enter tuşuna bas:', en: 'Type in the terminal and press Enter:' },
  pressKey: { tr: 'Terminalde bu tuşa bas:', en: 'Press this key in the terminal:' },
  watch: { tr: 'İzle: komut kendisi yazılacak.', en: 'Watch: the command types itself.' },
  play: { tr: 'Gösterimi başlat', en: 'Play demo' },
  task: { tr: 'Görev', en: 'Task' },
  quiz: { tr: 'Soru', en: 'Question' },
  wrong: { tr: 'Yanlış. Açıklamayı oku ve tekrar seç.', en: 'Wrong. Read the explanation and choose again.' },
  exited: { tr: 'Oturum kapandı. Yeni oturum için Enter tuşuna bas.', en: 'The session ended. Press Enter to start a new session.' },
  restart: { tr: 'Yeni oturum', en: 'New session' },
  copy: { tr: 'Kopyala', en: 'Copy' },
  paste: { tr: 'Yapıştır', en: 'Paste' },
  selectAll: { tr: 'Tümünü Seç', en: 'Select All' },
  clearScreen: { tr: 'Ekranı temizle', en: 'Clear' },
  newTab: { tr: 'Yeni Sekme', en: 'New Tab' },
  readOnly: { tr: 'Salt Okunur', en: 'Read-Only' },
  preferences: { tr: 'Tercihler', en: 'Preferences' },
  hintPasteLinux: { tr: 'Linux terminalinde yapıştırmak için Ctrl+Shift+V kullan. Ctrl+V burada yapıştırmaz.', en: 'In a Linux terminal, paste with Ctrl+Shift+V. Ctrl+V does not paste here.' },
  hintPasteMintty: { tr: 'Git Bash (MinTTY) içinde yapıştırmak için Shift+Insert kullan. Ctrl+V burada yapıştırmaz.', en: 'In Git Bash (MinTTY), paste with Shift+Insert. Ctrl+V does not paste here.' },
  hintPasteMac: { tr: 'macOS Terminal\'de yapıştırmak için Cmd+V kullan.', en: 'In macOS Terminal, paste with Cmd+V.' },
  hintCopyLinux: { tr: 'Ctrl+C kopyalamaz; çalışan komutu durdurur. Kopyalamak için Ctrl+Shift+C kullan.', en: 'Ctrl+C does not copy; it stops the running command. Copy with Ctrl+Shift+C.' },
  hintCopyMac: { tr: 'Ctrl+C kopyalamaz; çalışan komutu durdurur. Kopyalamak için Cmd+C kullan.', en: 'Ctrl+C does not copy; it stops the running command. Copy with Cmd+C.' },
  keysBar: { tr: 'Tuşlar', en: 'Keys' },
  ob1Title: { tr: 'Dilini seç', en: 'Choose your language' },
  ob2Title: { tr: 'Hangi bilgisayarı kullanıyorsun?', en: 'Which computer do you use?' },
  ob2Note: { tr: 'Bu bilgi, sana uygun yolu önermek için kullanılır.', en: 'We use this to suggest the right path for you.' },
  ob3Title: { tr: 'Ne öğrenmek istiyorsun?', en: 'What do you want to learn?' },
  ob3Note: { tr: 'Önce en yaygın kabuklar hazır. Diğerleri sıradaki sürümlerde gelir.', en: 'The most widely used shells come first. Others follow in the next releases.' },
  ob4Title: { tr: 'Seviyen nedir?', en: 'What is your level?' },
  ob5Title: { tr: 'Terminalde görünecek kullanıcı adın', en: 'Your user name in the terminal' },
  ob5Note: { tr: 'Küçük harf, rakam ve tire kullan. Türkçe karakter kullanma.', en: 'Use lowercase letters, digits and hyphens.' },
  osLinux: { tr: 'Linux', en: 'Linux' },
  osMac: { tr: 'macOS', en: 'macOS' },
  osWin: { tr: 'Windows', en: 'Windows' },
  osUnknown: { tr: 'Bilmiyorum', en: 'I don\'t know' },
  winNote: {
    tr: 'Windows yolu PowerShell ve Windows Terminal ile başlar. Komut İstemi (cmd) sonraki sürümde gelir. İstersen Linux yolunu da seçebilirsin: Windows 10 ve 11\'de WSL (Linux için Windows Alt Sistemi) aynı Linux komutlarını çalıştırır.',
    en: 'The Windows path starts with PowerShell and Windows Terminal. The Command Prompt (cmd) comes in the next release. You can also choose the Linux path: on Windows 10 and 11, WSL (Windows Subsystem for Linux) runs the same Linux commands.',
  },
  ready: { tr: 'Hazır', en: 'Ready' },
  soon: { tr: 'Yakında', en: 'Coming soon' },
  lvl0: { tr: 'Hiç bilmiyorum', en: 'I know nothing' },
  lvl0d: { tr: 'En baştan başla: terminal nedir, ilk komut.', en: 'Start at the very beginning: what a terminal is, your first command.' },
  lvl1: { tr: 'Biraz biliyorum', en: 'I know a little' },
  lvl1d: { tr: 'Gezinme ve dosya derslerini geç. Klavye ustalığından başla.', en: 'Skip navigation and files. Start at keyboard skills.' },
  lvl2: { tr: 'İyi biliyorum', en: 'I know it well' },
  lvl2d: { tr: 'Boru, izinler ve betiklerden başla.', en: 'Start at pipes, permissions and scripts.' },
  finish: { tr: 'Öğrenmeye başla', en: 'Start learning' },
  changeSetup: { tr: 'Başlangıç seçimini değiştir', en: 'Change the setup' },
  resetAll: { tr: 'Bütün ilerlemeyi sil', en: 'Delete all progress' },
  confirmReset: { tr: 'Bütün ilerleme ve dosyalar silinsin mi?', en: 'Delete all progress and files?' },
  path: { tr: 'Öğrenme yolu', en: 'Learning path' },
  pathLinux: { tr: 'Linux (bash)', en: 'Linux (bash)' },
  pathSh: { tr: 'Linux (sh, dash)', en: 'Linux (sh, dash)' },
  pathFish: { tr: 'Linux (fish)', en: 'Linux (fish)' },
  pathNu: { tr: 'Linux (Nushell)', en: 'Linux (Nushell)' },
  pathArch: { tr: 'Arch Linux (pacman)', en: 'Arch Linux (pacman)' },
  pathFedora: { tr: 'Fedora (dnf)', en: 'Fedora (dnf)' },
  pathFreeBsd: { tr: 'FreeBSD (sh)', en: 'FreeBSD (sh)' },
  pathTcsh: { tr: 'FreeBSD (tcsh)', en: 'FreeBSD (tcsh)' },
  pathOpenBsd: { tr: 'OpenBSD (ksh)', en: 'OpenBSD (ksh)' },
  pathAlpine: { tr: 'Alpine (Docker, BusyBox)', en: 'Alpine (Docker, BusyBox)' },
  pathWsl: { tr: 'Windows (WSL, Ubuntu)', en: 'Windows (WSL, Ubuntu)' },
  pathGitBash: { tr: 'Windows (Git Bash)', en: 'Windows (Git Bash)' },
  pathCmd: { tr: 'Windows (cmd)', en: 'Windows (cmd)' },
  pathMac: { tr: 'macOS (zsh)', en: 'macOS (zsh)' },
  pathWin: { tr: 'Windows (PowerShell)', en: 'Windows (PowerShell)' },
  roadmapIntro: {
    tr: 'Terminal Kadıköy yaygınlık sırasıyla büyür. Önce en çok kullanılan kabuklar ve terminaller gelir.',
    en: 'Terminal Kadıköy grows in order of popularity. The most used shells and terminals come first.',
  },
  shells: { tr: 'Kabuklar', en: 'Shells' },
  terminals: { tr: 'Terminal görünümleri', en: 'Terminal looks' },
  close: { tr: 'Kapat', en: 'Close' },
  simNote: {
    tr: 'Bu terminal bir simülasyondur. Bilgisayarına dokunmaz. Ağ ve paket kurma komutları sahte sunucuya bağlanır.',
    en: 'This terminal is a simulation. It does not touch your computer. Network and package commands connect to a fake server.',
  },
  browserKeys: {
    tr: 'Not: Tarayıcı bazı kısayolları (Ctrl+W, Ctrl+T, Ctrl+N) kendisi kullanır. Bunları denemek için tam ekran (F11) kullan.',
    en: 'Note: The browser keeps some shortcuts (Ctrl+W, Ctrl+T, Ctrl+N). Use full screen (F11) to try them.',
  },
  solutionLabel: { tr: 'Çözüm:', en: 'Solution:' },
  runIt: { tr: 'Terminalde çalıştır', en: 'Run in terminal' },
  module: { tr: 'Modül', en: 'Module' },
  notYet: { tr: 'Görev henüz tamamlanmadı. Devam et.', en: 'The task is not complete yet. Keep going.' },
  showMe: { tr: 'Bana göster', en: 'Show me' },
  username: { tr: 'Kullanıcı adı', en: 'User name' },
  invalidUser: { tr: 'Geçersiz ad. Küçük harfle başla; sadece a-z, 0-9, - ve _ kullan (en çok 16 karakter).', en: 'Invalid name. Start with a lowercase letter; use only a-z, 0-9, - and _ (max 16 characters).' },
  continueLesson: { tr: 'Kaldığın yerden devam et', en: 'Continue where you left off' },
  completedCount: { tr: 'tamamlanan ders', en: 'lessons completed' },
  keyPressed: { tr: 'Basılan tuş algılandı.', en: 'Key press detected.' },
  restartLesson: { tr: 'Terminali ve dersi sıfırla', en: 'Reset terminal and lesson' },
  explanation: { tr: 'Açıklama', en: 'Explanation' },
  release: { tr: 'Sürüm', en: 'Release' },
  inThisRelease: { tr: 'Bu sürümde', en: 'In this release' },
  keyboardTip: { tr: 'Terminale tıkla ve yaz.', en: 'Click the terminal and type.' },
  soonModules: { tr: 'Sıradaki modüller', en: 'Next modules' },
};

export type Key = keyof typeof S;
export function t(k: Key): string {
  return S[k][current];
}
