// FreeBSD 15.1 (sh in the vt text console) and tcsh.
import type { Module, Step } from './types';
import type { T } from '../i18n';
import { downloadsPractice, WILD_SHELL, logsPractice, posixLogKit } from './practice';

const t = (tr: string, en: string): T => ({ tr, en });
const ex = (tr: string, en: string): Step => ({ kind: 'explain', text: t(tr, en) });
const ty = (cmd: string, tr: string, en: string, accept?: string[]): Step => ({ kind: 'type', cmd, text: t(tr, en), accept });
const task = (tr: string, en: string, check: Extract<Step, { kind: 'task' }>['check'], hints: [string, string][], solution: string): Step => ({
  kind: 'task',
  text: t(tr, en),
  check,
  hints: hints.map(([a, b]) => t(a, b)),
  solution,
});
const quiz = (tr: string, en: string, options: [string, string][], answer: number, exTr: string, exEn: string): Step => ({
  kind: 'quiz',
  text: t(tr, en),
  options: options.map(([a, b]) => t(a, b)),
  answer,
  explain: t(exTr, exEn),
});
const strip = (s: string) => s.replace(/\x1b\[[0-9;]*[mK]/g, '');

/** pkg, su and the text console: the same in sh and tcsh */
const PKG_LESSON = (id: string) => ({
  id,
  title: t('su ve pkg ile paket kurmak', 'Installing packages with su and pkg'),
  steps: [
    ex(
      "FreeBSD'nin ana sisteminde `sudo` yoktur. Yönetici (root) olmak için **`su`** kullanılır. `su` yalnız **`wheel`** grubundaki kullanıcılara izin verir. Parola, root kullanıcısının parolasıdır.\n\nFreeBSD'nin paket yöneticisi **`pkg`**'dır. Paketler `/usr/local` altına kurulur. Ana sistem (`/bin`, `/usr/bin`) ile eklenen programlar böylece ayrı kalır.",
      "The FreeBSD base system has no `sudo`. To become administrator (root), you use **`su`**. `su` allows only users in the group **`wheel`**. The password is the password of the root user.\n\nThe package manager of FreeBSD is **`pkg`**. Packages are installed below `/usr/local`. Thus the base system (`/bin`, `/usr/bin`) and the added programs stay apart.",
    ),
    ty('id', 'Grubuna bak. `0(wheel)` görünür.', 'Look at your groups. You see `0(wheel)`.'),
    ty('pkg install tree', 'Kurmayı root olmadan dene.', 'Try to install without root.'),
    ty('su', 'root ol. Parolayı yaz. Yazarken ekranda bir şey görünmez. İstem `#` ile biter.', 'Become root. Type the password. Nothing shows on the screen while you type. The prompt ends with `#`.'),
    task(
      '`tree` paketini kur. `pkg` onay sorar: `[y/N]` içinde varsayılan cevap **hayır**dır. `y` yaz.',
      'Install the package `tree`. `pkg` asks for confirmation: in `[y/N]` the default answer is **no**. Type `y`.',
      (c) => c.exists('/usr/local/bin/tree'),
      [['`pkg install tree`', '`pkg install tree`'], ['Soruya `y` yaz ve Enter tuşuna bas.', 'Type `y` at the question and push Enter.']],
      'pkg install -y tree',
    ),
    ty('exit', 'root kabuğundan çık. Kendi kullanıcına dönersin.', 'Leave the root shell. You go back to your own user.'),
    ty('which tree', 'Program `/usr/local/bin` içinde.', 'The program is in `/usr/local/bin`.'),
    quiz(
      "FreeBSD'de `su` ile root olmak için kullanıcı hangi grupta olmalıdır?",
      "On FreeBSD, which group must a user be in to become root with `su`?",
      [["`wheel`", "`wheel`"], ["`sudo`", "`sudo`"], ["`admin`", "`admin`"]],
      0,
      "FreeBSD temel sisteminde `sudo` yoktur. `su` yalnız `wheel` grubundaki kullanıcılara izin verir.",
      "The FreeBSD base system has no `sudo`. `su` allows only users in the group `wheel`.",
    ),
    quiz(
      "`pkg` `[y/N]` diye sorunca yalnız Enter tuşuna basarsan ne olur?",
      "When `pkg` asks `[y/N]` and you only press Enter, what happens?",
      [["Paket kurulur", "The package is installed"], ["Soru yeniden gelir", "The question comes again"], ["Paket kurulmaz", "The package is not installed"]],
      2,
      "Büyük harf varsayılan cevaptır: `N` (hayır). Kurmak için `y` yaz.",
      "The capital letter is the default answer: `N` (no). Type `y` to install.",
    ),
  ] as Step[],
});

// ============================================================ FreeBSD (sh)
export const FREEBSD: Module[] = [
  {
    id: 'bsd0',
    title: t('FreeBSD ve metin konsolu', 'FreeBSD and the text console'),
    lessons: [
      {
        id: 'bsd0.l1',
        title: t("FreeBSD'yi tanı", 'Meet FreeBSD'),
        steps: [
          ex(
            "**FreeBSD** bir Unix işletim sistemidir. Linux değildir. Çekirdek ve temel programlar tek bir proje olarak birlikte geliştirilir. macOS'un bazı komutları da FreeBSD'den gelir.\n\nBu ekran bir pencere değil, **metin konsoludur** (`vt`). Masaüstü yoktur. Bilgisayar açılınca `login:` sorusu gelir. Kullanıcı adını ve parolayı yazınca kabuk başlar.\n\nFreeBSD 14'ten beri yeni kullanıcıların ve root'un kabuğu **`sh`**'dir.",
            '**FreeBSD** is a Unix operating system. It is not Linux. The kernel and the base programs are developed together as one project. Some macOS commands also come from FreeBSD.\n\nThis screen is not a window. It is the **text console** (`vt`). There is no desktop. When the computer starts, the question `login:` comes. When you type the user name and the password, the shell starts.\n\nSince FreeBSD 14, the shell of new users and of root is **`sh`**.',
          ),
          ty('freebsd-version', 'Sistemin sürümünü yaz.', 'Print the version of the system.'),
          ty('uname -a', 'Çekirdeğin bilgisini gör. İlk kelime `FreeBSD`.', 'See the kernel data. The first word is `FreeBSD`.'),
          ty('echo $SHELL', 'Kabuğun `/bin/sh`.', 'Your shell is `/bin/sh`.'),
          ty('tty', 'Bu kabuk ilk metin konsolunda (`ttyv0`) çalışıyor.', 'This shell runs on the first text console (`ttyv0`).'),
          quiz(
            'FreeBSD hakkında hangisi doğru?',
            'Which is true about FreeBSD?',
            [['Bir Linux dağıtımıdır', 'It is a Linux distribution'], ['Çekirdeği ve temel programları birlikte geliştirilen bir Unix sistemidir', 'It is a Unix system whose kernel and base programs are developed together'], ['Yalnız masaüstünde çalışır', 'It runs only on a desktop']],
            1,
            'Doğru. Linux dağıtımları çekirdeği ve programları farklı projelerden alır. FreeBSD hepsini tek projede geliştirir.',
            'Correct. Linux distributions take the kernel and the programs from different projects. FreeBSD develops all of them in one project.',
          ),
        ],
      },
      {
        id: 'bsd0.l2',
        title: t('Metin konsolunda çalışmak', 'Working in the text console'),
        steps: [
          ex(
            'Metin konsolunda fare ile seçme ve yapıştırma varsayılan olarak yoktur. Komutları klavyeyle yazarsın.\n\n- **Alt+F2 … Alt+F8**: başka bir konsola geç. Her konsolda ayrı bir `login:` vardır.\n- **Scroll Lock**: ekranı yukarı kaydırmayı aç. Ok tuşlarıyla eski satırlara bak. Kapatmak için yine Scroll Lock tuşuna bas.\n- **Ctrl+Alt+Del**: bilgisayarı yeniden başlatır. Dikkatli ol.',
            'In the text console there is no mouse selection or paste by default. You type commands with the keyboard.\n\n- **Alt+F2 … Alt+F8**: go to another console. Each console has its own `login:`.\n- **Scroll Lock**: turn on scrolling up. Look at old lines with the arrow keys. To turn it off, push Scroll Lock again.\n- **Ctrl+Alt+Del**: restarts the computer. Be careful.',
          ),
          ty('sysctl kern.ostype kern.osrelease', '`sysctl` çekirdeğin ayarlarını okur.', '`sysctl` reads the settings of the kernel.'),
          ty('cat /etc/rc.conf', 'Açılış ayarları `/etc/rc.conf` dosyasındadır. Linux\'taki systemd yerine bu dosya kullanılır.', 'The startup settings are in the file `/etc/rc.conf`. FreeBSD uses this file instead of systemd on Linux.'),
          quiz(
            'Metin konsolunda eski satırları görmek için hangi tuşa basarsın?',
            'Which key do you push to see old lines in the text console?',
            [['Scroll Lock', 'Scroll Lock'], ['Ctrl+Alt+Del', 'Ctrl+Alt+Del'], ['Farenin sağ tuşu', 'The right mouse button']],
            0,
            'Doğru. Scroll Lock kaydırmayı açar. Sonra ok tuşlarıyla yukarı çık.',
            'Correct. Scroll Lock turns on scrolling. Then go up with the arrow keys.',
          ),
        ],
      },
    ],
  },
  {
    id: 'bsd1',
    title: t('FreeBSD dosya sistemi', 'The FreeBSD file system'),
    lessons: [
      {
        id: 'bsd1.l1',
        title: t('Ana sistem ve /usr/local', 'The base system and /usr/local'),
        steps: [
          ex(
            'FreeBSD\'de programlar iki yerde durur:\n\n- **Ana sistem**: `/bin`, `/sbin`, `/usr/bin`. FreeBSD ile gelir.\n- **Eklenen programlar**: `/usr/local/bin`. `pkg` ile kurulur.\n\nEklenen programların ayar dosyaları da `/etc` değil, `/usr/local/etc` içindedir.',
            'On FreeBSD, programs are in two places:\n\n- **Base system**: `/bin`, `/sbin`, `/usr/bin`. It comes with FreeBSD.\n- **Added programs**: `/usr/local/bin`. You install them with `pkg`.\n\nThe settings files of added programs are also not in `/etc` but in `/usr/local/etc`.',
          ),
          ty('which ls', '`ls` ana sistemde, `/bin` içinde.', '`ls` is in the base system, in `/bin`.'),
          ty('echo $PATH', 'PATH, ana sistemi ve `/usr/local` klasörlerini içerir.', 'PATH has the base system and the `/usr/local` folders.'),
          ty('ls /usr/local/bin', 'Henüz eklenen program yok. Klasör boş.', 'There are no added programs yet. The folder is empty.'),
          ty('ls -l /home', 'Ev klasörleri `/home` içindedir.', 'The home folders are in `/home`.'),
          task(
            '`notlar` adında bir klasör oluştur ve içine gir.',
            'Create a folder named `notlar` and go into it.',
            (c) => c.cwd.endsWith('/notlar'),
            [['`mkdir notlar`', '`mkdir notlar`'], ['Sonra `cd notlar`', 'Then `cd notlar`']],
            'mkdir notlar\ncd notlar',
          ),
          ty('pwd', 'İstem klasörün yolunu `~/notlar` olarak gösterir.', 'The prompt shows the folder path as `~/notlar`.'),
          quiz(
            "FreeBSD'de `pkg` ile kurulan programlar hangi klasöre gider?",
            "On FreeBSD, where do programs installed with `pkg` go?",
            [["`/bin`", "`/bin`"], ["`/usr/bin`", "`/usr/bin`"], ["`/usr/local/bin`", "`/usr/local/bin`"]],
            2,
            "`/bin` ve `/usr/bin` temel sistemdir. Eklenen programlar `/usr/local` altındadır.",
            "`/bin` and `/usr/bin` are the base system. Added programs are under `/usr/local`.",
          ),
        ],
      },
    ],
  },
  {
    id: 'bsd2',
    title: t('Yönetici ve paketler', 'Administrator and packages'),
    lessons: [PKG_LESSON('bsd2.l1')],
  },
];

// ============================================================ tcsh
export const TCSH: Module[] = [
  {
    id: 'tc0',
    title: t('tcsh: C kabuğu', 'tcsh: the C shell'),
    lessons: [
      {
        id: 'tc0.l1',
        title: t("tcsh'yi tanı", 'Meet tcsh'),
        steps: [
          ex(
            "**tcsh**, **csh** (C kabuğu) ailesindendir. Sözdizimi C diline benzer. sh ve bash'ten farklıdır.\n\nFreeBSD 13'e kadar root kullanıcısının kabuğu tcsh idi. FreeBSD hâlâ tcsh'yi ana sistemle (`/bin/tcsh`) getirir. Bu ekranda kullanıcının kabuğu tcsh'dir. İstem `%` ile biter.",
            "**tcsh** is from the **csh** (C shell) family. Its syntax looks like the C language. It is different from sh and bash.\n\nUntil FreeBSD 13, the shell of the root user was tcsh. FreeBSD still ships tcsh in the base system (`/bin/tcsh`). On this screen, the user's shell is tcsh. The prompt ends with `%`.",
          ),
          ty('echo $shell', 'tcsh, kabuğun yolunu küçük harfli `shell` değişkeninde tutar.', 'tcsh keeps the path of the shell in the lower-case variable `shell`.'),
          ty('echo $version', 'tcsh sürümünü gör.', 'See the tcsh version.'),
          ty('x=5', "sh'deki atamayı dene. tcsh bunu bir komut adı sanar.", 'Try the assignment of sh. tcsh thinks that it is a command name.'),
          ex(
            "`x=5: Command not found.`: tcsh'de değişken atama `x=5` biçiminde değildir. Hata mesajları da farklıdır: büyük harfle başlar ve nokta ile biter.",
            "`x=5: Command not found.`: in tcsh, an assignment is not `x=5`. The error messages are also different: they start with a capital letter and end with a full stop.",
          ),
          quiz(
            'tcsh hangi kabuk ailesindendir?',
            'Which shell family is tcsh from?',
            [['Bourne (sh, bash)', 'Bourne (sh, bash)'], ['C kabuğu (csh)', 'C shell (csh)'], ['PowerShell', 'PowerShell']],
            1,
            "Doğru. tcsh, csh'nin geliştirilmiş biçimidir.",
            'Correct. tcsh is an improved form of csh.',
          ),
        ],
      },
    ],
  },
  {
    id: 'tc1',
    title: t('Değişkenler ve kısa adlar', 'Variables and aliases'),
    lessons: [
      {
        id: 'tc1.l1',
        title: t('set, setenv ve alias', 'set, setenv and alias'),
        steps: [
          ex(
            'tcsh\'de iki tür değişken vardır:\n\n- **Kabuk değişkeni**: `set renk = mavi`. Yalnız bu kabukta geçerlidir.\n- **Ortam değişkeni**: `setenv EDITOR ee`. Programlar da görür. `=` işareti yoktur.\n\nKısa adlarda da `=` yoktur: `alias ll \'ls -lAF\'`.',
            "tcsh has two kinds of variables:\n\n- **Shell variable**: `set renk = mavi`. It is valid only in this shell.\n- **Environment variable**: `setenv EDITOR ee`. Programs see it too. There is no `=` sign.\n\nAliases have no `=` either: `alias ll 'ls -lAF'`.",
          ),
          ty('set renk = mavi', 'Bir kabuk değişkeni oluştur.', 'Create a shell variable.'),
          ty('echo $renk', 'Değişkeni yaz.', 'Print the variable.'),
          ty('echo $yok', 'Tanımsız bir değişken dene. tcsh hata verir. bash ise boş satır yazar.', 'Try an undefined variable. tcsh gives an error. bash prints an empty line.'),
          ty('setenv EDITOR ee', 'Ortam değişkeni oluştur. `ee`, FreeBSD\'nin kolay düzenleyicisidir.', 'Create an environment variable. `ee` is the easy editor of FreeBSD.'),
          ty('printenv EDITOR', 'Programlar bu değişkeni görür.', 'Programs see this variable.'),
          task(
            '`selam` adında bir kısa ad oluştur. `echo Merhaba` komutunu çalıştırsın. Sonra `selam` yaz.',
            'Create an alias named `selam` that runs `echo Merhaba`. Then type `selam`.',
            (c) => c.sh.aliases.get('selam') === 'echo Merhaba' && c.runs.some((r) => r.line.trim() === 'selam' && strip(r.out) === 'Merhaba\n'),
            [["`alias selam 'echo Merhaba'`", "`alias selam 'echo Merhaba'`"], ['Sonra `selam` yaz.', 'Then type `selam`.']],
            "alias selam 'echo Merhaba'\nselam",
          ),
          ex(
            'Kalıcı ayarlar `~/.cshrc` dosyasına yazılır. FreeBSD bu dosyayı hazır getirir. İçinde `ll` gibi kısa adlar ve istem (`set prompt`) vardır.',
            'Permanent settings go into the file `~/.cshrc`. FreeBSD ships this file ready. It contains aliases like `ll` and the prompt (`set prompt`).',
          ),
          ty('grep alias ~/.cshrc', 'Hazır kısa adları gör.', 'See the ready aliases.'),
          quiz(
            "tcsh'ta programların da gördüğü bir değişkeni hangi komut oluşturur?",
            "In tcsh, which command makes a variable that programs also see?",
            [["`set`", "`set`"], ["`setenv`", "`setenv`"], ["`alias`", "`alias`"]],
            1,
            "`set` yalnız bu kabukta geçerli bir değişken yapar. `setenv` ortam değişkeni yapar.",
            "`set` makes a variable valid only in this shell. `setenv` makes an environment variable.",
          ),
        ],
      },
    ],
  },
  {
    id: 'tc2',
    title: t('foreach ve if', 'foreach and if'),
    lessons: [
      {
        id: 'tc2.l1',
        title: t('Döngü ve koşul', 'Loop and condition'),
        steps: [
          ex(
            'tcsh döngüsü **`foreach`**\'tir. Liste parantez içindedir. Döngü `end` ile biter:\n\n`foreach f (a b c)`\n`echo $f`\n`end`\n\nİlk satırdan sonra tcsh istemi `foreach?` olur. Döngü bitene kadar satır yazmaya devam edersin.\n\nKoşul **`if (koşul) komut`** biçimindedir. Örnek: `if (-d Documents) echo var`.',
            "The tcsh loop is **`foreach`**. The list is in parentheses. The loop ends with `end`:\n\n`foreach f (a b c)`\n`echo $f`\n`end`\n\nAfter the first line, the tcsh prompt becomes `foreach?`. You continue to type lines until the loop ends.\n\nA condition has the form **`if (condition) command`**. Example: `if (-d Documents) echo var`.",
          ),
          ty('if (-d Documents) echo var', '`-d`, "bu bir klasör mü?" diye sorar.', '`-d` asks "is this a folder?".'),
          ty('if (-e yok.txt) echo var', 'Dosya yok. Komut çalışmaz ve hiçbir şey yazılmaz.', 'The file does not exist. The command does not run and nothing is printed.'),
          task(
            '`foreach` ile `bir`, `iki`, `uc` kelimelerini ayrı satırlara yaz.',
            'With `foreach`, print the words `bir`, `iki`, `uc` on separate lines.',
            (c) => c.runs.some((r) => /^foreach/.test(r.line.trim()) && strip(r.out) === 'bir\niki\nuc\n'),
            [['İlk satır: `foreach k (bir iki uc)`', 'First line: `foreach k (bir iki uc)`'], ['Sonra `echo $k`, en son `end`', 'Then `echo $k`, last `end`']],
            'foreach k (bir iki uc)\necho $k\nend',
          ),
          quiz(
            "tcsh'de bir ortam değişkeni nasıl oluşturulur?",
            'How do you create an environment variable in tcsh?',
            [['export AD=deger', 'export NAME=value'], ['setenv AD deger', 'setenv NAME value'], ['AD=deger', 'NAME=value']],
            1,
            "Doğru. `export` sh ailesinindir. tcsh'de `setenv` kullanılır.",
            'Correct. `export` belongs to the sh family. tcsh uses `setenv`.',
          ),
        ],
      },
    ],
  },
  {
    id: 'tc3',
    title: t('Yönetici ve paketler', 'Administrator and packages'),
    lessons: [PKG_LESSON('tc3.l1')],
  },
];

// practice lessons: a real job with known commands, hints after some tries
FREEBSD.find((m) => m.id === 'bsd1')!.lessons.push(downloadsPractice('bsd1.c1', { shell: 'FreeBSD sh', look: 'ls -R ~/indirilenler', wild: WILD_SHELL }));
TCSH.find((m) => m.id === 'tc0')!.lessons.push(downloadsPractice('tc0.c1', { shell: 'tcsh', look: 'ls -R ~/indirilenler', wild: WILD_SHELL }));
FREEBSD.find((m) => m.id === 'bsd2')!.lessons.push(logsPractice('bsd2.c1', posixLogKit('FreeBSD sh')));
TCSH.find((m) => m.id === 'tc3')!.lessons.push(logsPractice('tc3.c1', posixLogKit('tcsh')));
