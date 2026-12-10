// "What did this line do?": splits a command line of a POSIX-style shell into its parts
// (commands, options, arguments, wildcards, pipes, redirections) and says what each part
// means. A small dictionary covers the commands of the lessons.
import type { T } from '../i18n';

const t = (tr: string, en: string): T => ({ tr, en });

interface CmdInfo {
  d: T;
  o?: Record<string, T>;
}

export const DICT: Record<string, CmdInfo> = {
  ls: { d: t('klasörün içini listeler', 'lists the contents of a folder'), o: { '-l': t('uzun liste: izinler, sahip, boyut, tarih', 'long list: permissions, owner, size, date'), '-a': t('gizli dosyaları da gösterir (adı `.` ile başlayan)', 'also shows hidden files (names that start with `.`)'), '-h': t('boyutları okunur birimle yazar (K, M, G)', 'writes sizes in readable units (K, M, G)'), '-R': t('alt klasörleri de listeler', 'also lists the subfolders'), '-t': t('değişme zamanına göre sıralar', 'sorts by modification time'), '-r': t('sırayı ters çevirir', 'reverses the order'), '-1': t('her satıra bir ad yazar', 'writes one name on each line') } },
  cd: { d: t('bulunduğun klasörü değiştirir', 'changes the folder you are in') },
  pwd: { d: t('bulunduğun klasörün tam yolunu yazar', 'prints the full path of the folder you are in') },
  mkdir: { d: t('yeni klasör oluşturur', 'creates a new folder'), o: { '-p': t('eksik üst klasörleri de oluşturur; klasör varsa hata vermez', 'also creates missing parent folders; no error if the folder exists'), '-v': t('yaptığını yazar', 'prints what it does') } },
  rmdir: { d: t('boş bir klasörü siler', 'removes an empty folder') },
  touch: { d: t('boş dosya oluşturur veya dosyanın tarihini günceller', 'creates an empty file or updates the date of a file') },
  cp: { d: t('dosya kopyalar: önce kaynak, sonra hedef', 'copies files: first the source, then the target'), o: { '-r': t('klasörü içindekilerle kopyalar', 'copies a folder with its contents'), '-R': t('klasörü içindekilerle kopyalar', 'copies a folder with its contents'), '-i': t('üzerine yazmadan önce sorar', 'asks before it overwrites'), '-v': t('yaptığını yazar', 'prints what it does'), '-n': t('var olan dosyanın üzerine yazmaz', 'does not overwrite a file that exists') } },
  mv: { d: t('taşır veya adını değiştirir: önce kaynak, sonra hedef', 'moves or renames: first the source, then the target'), o: { '-i': t('üzerine yazmadan önce sorar', 'asks before it overwrites'), '-v': t('yaptığını yazar', 'prints what it does'), '-n': t('var olan dosyanın üzerine yazmaz', 'does not overwrite a file that exists') } },
  rm: { d: t('dosya siler; çöp kutusu yoktur', 'removes files; there is no trash'), o: { '-r': t('klasörü içindekilerle siler', 'removes a folder with its contents'), '-R': t('klasörü içindekilerle siler', 'removes a folder with its contents'), '-f': t('sormaz, yok olan dosya için hata vermez', 'does not ask, no error for a missing file'), '-i': t('her dosyadan önce sorar', 'asks before each file'), '-v': t('yaptığını yazar', 'prints what it does') } },
  cat: { d: t('dosyaların içini ekrana yazar (veya birleştirir)', 'prints the contents of files (or joins them)'), o: { '-n': t('satır numarası ekler', 'adds line numbers') } },
  less: { d: t('dosyayı sayfa sayfa gösterir (çıkmak için q)', 'shows a file page by page (q to quit)') },
  more: { d: t('dosyayı sayfa sayfa gösterir', 'shows a file page by page') },
  head: { d: t('dosyanın ilk satırlarını yazar (10 satır)', 'prints the first lines of a file (10 lines)'), o: { '-n': t('kaç satır yazılacağını verir', 'gives how many lines to print') } },
  tail: { d: t('dosyanın son satırlarını yazar (10 satır)', 'prints the last lines of a file (10 lines)'), o: { '-n': t('kaç satır yazılacağını verir', 'gives how many lines to print'), '-f': t('dosyayı izler, yeni satırları yazar', 'follows the file and prints new lines') } },
  echo: { d: t('verilen metni yazar', 'prints the given text'), o: { '-n': t('sona satır sonu eklemez', 'adds no newline at the end'), '-e': t('`\\n` gibi kaçış işaretlerini açar', 'expands escapes like `\\n`') } },
  printf: { d: t('metni bir biçime göre yazar', 'prints text by a format') },
  grep: { d: t('satırlarda metin arar, eşleşen satırları yazar', 'searches lines for a text and prints the matching lines'), o: { '-i': t('büyük-küçük harfe bakmaz', 'ignores upper and lower case'), '-c': t('yalnız eşleşen satır sayısını yazar', 'prints only the number of matching lines'), '-n': t('satır numarasını yazar', 'prints the line number'), '-v': t('eşleşMEYEN satırları yazar', 'prints the lines that do NOT match'), '-r': t('klasörlerin içinde de arar', 'also searches inside folders'), '-l': t('yalnız dosya adlarını yazar', 'prints only the file names'), '-w': t('yalnız tam kelimeyle eşleşir', 'matches whole words only'), '-E': t('genişletilmiş düzenli ifade kullanır', 'uses extended regular expressions') } },
  wc: { d: t('satır, kelime ve bayt sayar', 'counts lines, words and bytes'), o: { '-l': t('yalnız satırları sayar', 'counts only lines'), '-w': t('yalnız kelimeleri sayar', 'counts only words'), '-c': t('yalnız baytları sayar', 'counts only bytes') } },
  sort: { d: t('satırları sıralar', 'sorts lines'), o: { '-n': t('sayıya göre sıralar', 'sorts by number'), '-r': t('ters sıralar', 'sorts in reverse'), '-u': t('tekrar eden satırları bir kez yazar', 'prints repeated lines once'), '-k': t('hangi sütuna göre sıralanacağını verir', 'gives the column to sort by') } },
  uniq: { d: t('art arda tekrar eden satırları bir kez yazar', 'prints lines that repeat one after another once'), o: { '-c': t('her satırın önüne kaç kez geçtiğini yazar', 'writes how many times each line occurs'), '-d': t('yalnız tekrar eden satırları yazar', 'prints only the repeated lines') } },
  cut: { d: t('satırlardan sütun keser', 'cuts columns from lines'), o: { '-d': t('sütun ayracını verir', 'gives the column separator'), '-f': t('hangi sütunların alınacağını verir', 'gives which columns to take'), '-c': t('hangi karakterlerin alınacağını verir', 'gives which characters to take') } },
  tr: { d: t('karakterleri değiştirir veya siler', 'replaces or deletes characters'), o: { '-d': t('karakterleri siler', 'deletes characters') } },
  find: { d: t('klasör ağacında dosya arar', 'searches a folder tree for files'), o: { '-name': t('ada göre arar (joker kullanılabilir)', 'searches by name (wildcards allowed)'), '-type': t('türe göre arar: `f` dosya, `d` klasör', 'searches by type: `f` file, `d` folder'), '-size': t('boyuta göre arar', 'searches by size'), '-mtime': t('değişme gününe göre arar', 'searches by modification day'), '-exec': t('bulunan her dosya için komut çalıştırır', 'runs a command for each file found'), '-iname': t('ada göre arar, büyük-küçük harfe bakmaz', 'searches by name, ignores case') } },
  chmod: { d: t('dosya izinlerini değiştirir', 'changes file permissions'), o: { '-R': t('klasörün içindekilere de uygular', 'also applies to the contents of a folder') } },
  chown: { d: t('dosyanın sahibini değiştirir', 'changes the owner of a file'), o: { '-R': t('klasörün içindekilere de uygular', 'also applies to the contents of a folder') } },
  sudo: { d: t('sonraki komutu yönetici (root) olarak çalıştırır', 'runs the next command as the administrator (root)') },
  doas: { d: t('sonraki komutu yönetici (root) olarak çalıştırır (OpenBSD)', 'runs the next command as the administrator (root) (OpenBSD)') },
  man: { d: t('bir komutun kılavuz sayfasını açar', 'opens the manual page of a command') },
  which: { d: t('bir komutun hangi dosya olduğunu yazar', 'prints which file a command is') },
  type: { d: t('bir adın ne olduğunu yazar: komut, takma ad, yerleşik', 'prints what a name is: command, alias, builtin') },
  history: { d: t('önceki komutları listeler', 'lists the earlier commands') },
  clear: { d: t('ekranı temizler', 'clears the screen') },
  nano: { d: t('metin düzenleyiciyi açar', 'opens the text editor') },
  vim: { d: t('vim düzenleyiciyi açar (çıkmak: Esc, sonra :q)', 'opens the vim editor (to quit: Esc, then :q)') },
  vi: { d: t('vi düzenleyiciyi açar (çıkmak: Esc, sonra :q)', 'opens the vi editor (to quit: Esc, then :q)') },
  tar: { d: t('arşiv oluşturur veya açar', 'creates or extracts an archive'), o: { '-c': t('yeni arşiv oluşturur', 'creates a new archive'), '-x': t('arşivi açar', 'extracts an archive'), '-t': t('arşivin içini listeler', 'lists the contents of an archive'), '-z': t('gzip ile sıkıştırır veya açar', 'compresses or decompresses with gzip'), '-v': t('işlenen dosyaları yazar', 'prints the files it handles'), '-f': t('arşiv dosyasının adını verir', 'gives the name of the archive file'), '-C': t('hedef klasörü verir', 'gives the target folder') } },
  gzip: { d: t('dosyayı sıkıştırır (.gz)', 'compresses a file (.gz)'), o: { '-d': t('sıkıştırmayı açar', 'decompresses'), '-k': t('asıl dosyayı tutar', 'keeps the original file') } },
  gunzip: { d: t('.gz dosyasını açar', 'decompresses a .gz file') },
  zip: { d: t('zip arşivi oluşturur', 'creates a zip archive'), o: { '-r': t('klasörü içindekilerle ekler', 'adds a folder with its contents') } },
  unzip: { d: t('zip arşivini açar', 'extracts a zip archive'), o: { '-l': t('arşivin içini listeler', 'lists the contents of the archive') } },
  ps: { d: t('çalışan süreçleri listeler', 'lists the running processes'), o: { '-e': t('bütün süreçleri gösterir', 'shows all processes'), '-f': t('tam bilgi gösterir', 'shows full information') } },
  kill: { d: t('bir sürece sinyal gönderir (normalde: dur)', 'sends a signal to a process (normally: stop)'), o: { '-9': t('süreci zorla durdurur (SIGKILL)', 'stops the process by force (SIGKILL)') } },
  top: { d: t('süreçleri canlı gösterir (çıkmak için q)', 'shows processes live (q to quit)') },
  jobs: { d: t('bu kabuktaki arka plan işlerini listeler', 'lists the background jobs of this shell') },
  curl: { d: t('bir adresten veri indirir ve yazar', 'downloads data from an address and prints it'), o: { '-o': t('çıktıyı verilen dosyaya yazar', 'writes the output into the given file'), '-O': t('uzak dosyanın adıyla kaydeder', 'saves with the name of the remote file'), '-I': t('yalnız başlıkları gösterir', 'shows only the headers'), '-L': t('yönlendirmeleri izler', 'follows redirects'), '-s': t('ilerleme çubuğunu göstermez', 'shows no progress bar') } },
  wget: { d: t('bir adresten dosya indirir', 'downloads a file from an address'), o: { '-O': t('kaydedilecek dosyanın adını verir', 'gives the name of the file to save'), '-q': t('sessiz çalışır', 'works quietly') } },
  ping: { d: t('bir bilgisayara ulaşılıp ulaşılmadığını dener', 'tests if a computer can be reached'), o: { '-c': t('kaç paket gönderileceğini verir', 'gives how many packets to send') } },
  ssh: { d: t('uzak bir bilgisayara güvenli bağlanır', 'connects securely to a remote computer'), o: { '-p': t('bağlantı noktasını (port) verir', 'gives the port'), '-i': t('kimlik (anahtar) dosyasını verir', 'gives the identity (key) file') } },
  scp: { d: t('dosyayı uzak bir bilgisayara veya oradan kopyalar', 'copies a file to or from a remote computer'), o: { '-r': t('klasörü içindekilerle kopyalar', 'copies a folder with its contents'), '-P': t('bağlantı noktasını (port) verir', 'gives the port') } },
  git: { d: t('sürüm denetimi: alt komut neyin yapılacağını söyler', 'version control: the subcommand says what to do') },
  sed: { d: t('akan metni düzenler (örneğin bul ve değiştir)', 'edits a stream of text (for example find and replace)'), o: { '-i': t('dosyanın kendisini değiştirir', 'changes the file itself'), '-n': t('yalnız istenen satırları yazar', 'prints only the requested lines'), '-E': t('genişletilmiş düzenli ifade kullanır', 'uses extended regular expressions') } },
  awk: { d: t('satırları sütunlara böler ve işler', 'splits lines into columns and processes them'), o: { '-F': t('sütun ayracını verir', 'gives the column separator') } },
  apt: { d: t('Debian/Ubuntu paket yöneticisi', 'the Debian/Ubuntu package manager') },
  dnf: { d: t('Fedora paket yöneticisi', 'the Fedora package manager') },
  pacman: { d: t('Arch paket yöneticisi', 'the Arch package manager') },
  apk: { d: t('Alpine paket yöneticisi', 'the Alpine package manager') },
  pkg: { d: t('FreeBSD paket yöneticisi', 'the FreeBSD package manager') },
  brew: { d: t('macOS paket yöneticisi (Homebrew)', 'the macOS package manager (Homebrew)') },
  df: { d: t('disklerde boş yeri gösterir', 'shows the free space on disks'), o: { '-h': t('okunur birim kullanır', 'uses readable units') } },
  du: { d: t('dosya ve klasörlerin boyutunu gösterir', 'shows the size of files and folders'), o: { '-h': t('okunur birim kullanır', 'uses readable units'), '-s': t('yalnız toplamı yazar', 'prints only the total') } },
  whoami: { d: t('kullanıcı adını yazar', 'prints your user name') },
  date: { d: t('tarihi ve saati yazar', 'prints the date and time') },
  export: { d: t('değişkeni alt süreçlere de verir', 'gives a variable to child processes too') },
  alias: { d: t('bir komut için kısa ad tanımlar', 'defines a short name for a command') },
  file: { d: t('dosyanın türünü yazar', 'prints the type of a file') },
  ln: { d: t('bağlantı (link) oluşturur', 'creates a link'), o: { '-s': t('sembolik bağlantı oluşturur', 'creates a symbolic link') } },
  diff: { d: t('iki dosyanın farkını yazar', 'prints the difference of two files'), o: { '-u': t('birleşik biçimde yazar', 'prints in unified format') } },
  tee: { d: t('girdiyi hem ekrana hem dosyaya yazar', 'writes the input to the screen and to a file'), o: { '-a': t('dosyanın sonuna ekler', 'adds to the end of the file') } },
  xargs: { d: t('girdideki satırları bir komuta argüman yapar', 'makes the input lines arguments of a command') },
  exit: { d: t('kabuktan çıkar', 'leaves the shell') },
  source: { d: t('bir betiği bu kabukta çalıştırır', 'runs a script in this shell') },
  bash: { d: t('yeni bir bash kabuğu başlatır (veya betik çalıştırır)', 'starts a new bash shell (or runs a script)') },
  sh: { d: t('POSIX kabuğu başlatır (veya betik çalıştırır)', 'starts a POSIX shell (or runs a script)') },
};

export interface Part {
  text: string;
  kind: 'cmd' | 'opt' | 'arg' | 'glob' | 'var' | 'op' | 'redir' | 'unknown';
  info: T;
}

// operators between commands, longest first
const OPS: [string, T][] = [
  ['&&', t('önceki komut başarılıysa sonrakini çalıştırır', 'runs the next command if the one before succeeded')],
  ['||', t('önceki komut başarısızsa sonrakini çalıştırır', 'runs the next command if the one before failed')],
  ['|', t('boru: soldaki komutun çıktısı sağdakinin girdisi olur', 'pipe: the output of the left command becomes the input of the right one')],
  [';', t('komutları sırayla çalıştırır', 'runs the commands one after another')],
  ['&', t('soldaki komutu arka planda çalıştırır', 'runs the left command in the background')],
];
const REDIRS: [string, T][] = [
  ['2>&1', t('hata çıktısını da aynı yere gönderir', 'sends the error output to the same place')],
  ['&>', t('çıktıyı ve hataları dosyaya yazar', 'writes the output and the errors into a file')],
  ['2>>', t('hata çıktısını dosyanın sonuna ekler', 'adds the error output to the end of a file')],
  ['2>', t('hata çıktısını dosyaya yazar', 'writes the error output into a file')],
  ['>>', t('çıktıyı dosyanın sonuna ekler', 'adds the output to the end of a file')],
  ['>', t('çıktıyı dosyaya yazar; dosya varsa içi silinir', 'writes the output into a file; if the file exists, its content is lost')],
  ['<', t('dosyayı komutun girdisi yapar', 'makes the file the input of the command')],
];

/** split a line into words and operators; quotes stay with their word */
export function tokens(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let q: string | null = null;
  const push = () => {
    if (cur) out.push(cur);
    cur = '';
  };
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) {
      cur += ch;
      if (ch === q) q = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      q = ch;
      cur += ch;
      continue;
    }
    if (ch === '\\' && i + 1 < line.length) {
      cur += ch + line[++i];
      continue;
    }
    if (/\s/.test(ch)) {
      push();
      continue;
    }
    const rest = line.slice(i);
    const op = [...REDIRS.map((r) => r[0]), ...OPS.map((o) => o[0])].find((o) => rest.startsWith(o));
    // "2>" only at the start of a word
    if (op && !(op.startsWith('2') && cur)) {
      push();
      out.push(op);
      i += op.length - 1;
      continue;
    }
    cur += ch;
  }
  push();
  return out;
}

const unq = (w: string) => w.replace(/^(['"])(.*)\1$/, '$2');

/** the parts of a command line, each with its meaning; [] when there is nothing to say */
export function explainLine(line: string): Part[] {
  const parts: Part[] = [];
  let atCmd = true;
  let cmd = '';
  let afterRedir = false;
  for (const w of tokens(line.trim())) {
    const op = OPS.find((o) => o[0] === w);
    if (op) {
      parts.push({ text: w, kind: 'op', info: op[1] });
      atCmd = true;
      continue;
    }
    const rd = REDIRS.find((r) => r[0] === w);
    if (rd) {
      parts.push({ text: w, kind: 'redir', info: rd[1] });
      afterRedir = w !== '2>&1';
      continue;
    }
    if (afterRedir) {
      parts.push({ text: w, kind: 'arg', info: t('yönlendirmenin dosyası', 'the file of the redirection') });
      afterRedir = false;
      continue;
    }
    if (atCmd) {
      if (/^\w+=/.test(w)) {
        parts.push({ text: w, kind: 'var', info: t('bir değişkene değer verir', 'gives a value to a variable') });
        continue;
      }
      cmd = w;
      const info = DICT[w];
      parts.push(info ? { text: w, kind: 'cmd', info: info.d } : { text: w, kind: 'unknown', info: t('komut (bu sözlükte açıklaması yok)', 'command (this dictionary has no text for it)') });
      // sudo and xargs: the next word is a command again
      atCmd = w === 'sudo' || w === 'doas' || w === 'xargs';
      continue;
    }
    const opts = DICT[cmd]?.o ?? {};
    if (/^--?[A-Za-z0-9]/.test(w)) {
      if (opts[w]) parts.push({ text: w, kind: 'opt', info: opts[w] });
      else if (/^-[A-Za-z]{2,}$/.test(w) && !opts[w] && [...w.slice(1)].every((c) => opts[`-${c}`])) {
        // grouped short options: -la = -l -a
        parts.push({ text: w, kind: 'opt', info: { tr: [...w.slice(1)].map((c) => `\`-${c}\` ${opts[`-${c}`].tr}`).join('; '), en: [...w.slice(1)].map((c) => `\`-${c}\` ${opts[`-${c}`].en}`).join('; ') } });
      } else parts.push({ text: w, kind: 'opt', info: t('seçenek: komutun davranışını değiştirir', 'option: it changes how the command works') });
      continue;
    }
    if (/^\$\w|^\$\{/.test(unq(w))) {
      parts.push({ text: w, kind: 'var', info: t('değişken: kabuk yerine değerini koyar', 'variable: the shell puts its value in its place') });
      continue;
    }
    if (/^["']/.test(w)) {
      parts.push({ text: w, kind: 'arg', info: w.startsWith("'") ? t('tek tırnak: içindeki her şey düz metin', 'single quotes: everything inside is plain text') : t('çift tırnak: boşluklar korunur, `$değişken` açılır', 'double quotes: spaces stay, `$variable` expands') });
      continue;
    }
    if (/[*?]|\[.+\]/.test(w)) {
      parts.push({ text: w, kind: 'glob', info: t('joker: kabuk bunu eşleşen dosya adlarıyla değiştirir', 'wildcard: the shell replaces it with the matching file names') });
      continue;
    }
    if (w === '~' || w.startsWith('~/')) {
      parts.push({ text: w, kind: 'arg', info: t('`~` ev klasörünün kısa adıdır', '`~` is the short name of the home folder') });
      continue;
    }
    if (w === '..' || w.startsWith('../')) {
      parts.push({ text: w, kind: 'arg', info: t('`..` bir üst klasördür', '`..` is the parent folder') });
      continue;
    }
    if (cmd === 'git' && parts.filter((p) => p.kind !== 'op').slice(-1)[0]?.text === 'git') {
      parts.push({ text: w, kind: 'arg', info: t('git alt komutu', 'git subcommand') });
      continue;
    }
    parts.push({ text: w, kind: 'arg', info: w.startsWith('/') ? t('tam yol (kökten başlar)', 'full path (starts at the root)') : t('argüman: komutun üzerinde çalıştığı şey (dosya, klasör, metin)', 'argument: what the command works on (file, folder, text)') });
  }
  return parts;
}
