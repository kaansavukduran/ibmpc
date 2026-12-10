// OpenBSD 8.0 (ksh in the wscons console) and Alpine Linux 3.25 in a Docker container (BusyBox ash).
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

// ============================================================ OpenBSD (ksh)
export const OPENBSD: Module[] = [
  {
    id: 'ob0',
    title: t('OpenBSD ve ksh', 'OpenBSD and ksh'),
    lessons: [
      {
        id: 'ob0.l1',
        title: t("OpenBSD'yi tanı", 'Meet OpenBSD'),
        steps: [
          ex(
            "**OpenBSD** bir Unix işletim sistemidir. Proje önce **güvenliğe** ve doğru koda önem verir. **OpenSSH** programı bu projeden gelir.\n\nVarsayılan kabuk **`ksh`**'dir (Korn kabuğu). Komutları `sh` ve `bash` ile çok benzerdir.\n\nİstem, bilgisayarın adının ilk kısmı ve `$` işaretidir: `openbsd$`. root kullanıcısında işaret `#` olur.",
            "**OpenBSD** is a Unix operating system. The project puts **security** and correct code first. The program **OpenSSH** comes from this project.\n\nThe default shell is **`ksh`** (the Korn shell). Its commands are very similar to `sh` and `bash`.\n\nThe prompt is the first part of the computer name and the sign `$`: `openbsd$`. For the root user, the sign is `#`.",
          ),
          ty('uname -sr', 'Sistemin adını ve sürümünü yaz.', 'Print the name and the version of the system.'),
          ty('echo $SHELL', 'Kabuğun `/bin/ksh`.', 'Your shell is `/bin/ksh`.'),
          ty('hostname', 'Tam ad `openbsd.my.domain`. İstem yalnız ilk kısmı gösterir.', 'The full name is `openbsd.my.domain`. The prompt shows only the first part.'),
          ty('cat /etc/motd', 'Girişte gösterilen mesaj bu dosyadadır.', 'The message that shows at login is in this file.'),
          quiz(
            'OpenBSD projesinden hangi program gelir?',
            'Which program comes from the OpenBSD project?',
            [['OpenSSH', 'OpenSSH'], ['systemd', 'systemd'], ['PowerShell', 'PowerShell']],
            0,
            'Doğru. OpenSSH, OpenBSD geliştiricilerinin projesidir. Bugün neredeyse her sistemde kullanılır.',
            'Correct. OpenSSH is a project of the OpenBSD developers. Today almost every system uses it.',
          ),
        ],
      },
    ],
  },
  {
    id: 'ob1',
    title: t('OpenBSD dosya sistemi', 'The OpenBSD file system'),
    lessons: [
      {
        id: 'ob1.l1',
        title: t('Ana sistem ve /usr/local', 'The base system and /usr/local'),
        steps: [
          ex(
            "OpenBSD'de de programlar iki yerde durur:\n\n- **Ana sistem**: `/bin`, `/sbin`, `/usr/bin`. OpenBSD ile gelir.\n- **Paketler**: `/usr/local/bin`. `pkg_add` ile kurulur.\n\nKabuğun ayar dosyaları ev klasöründedir: `.profile` girişte okunur, `.kshrc` her `ksh` başladığında okunur.",
            'On OpenBSD, programs are also in two places:\n\n- **Base system**: `/bin`, `/sbin`, `/usr/bin`. It comes with OpenBSD.\n- **Packages**: `/usr/local/bin`. You install them with `pkg_add`.\n\nThe settings files of the shell are in the home folder: the shell reads `.profile` at login and `.kshrc` each time `ksh` starts.',
          ),
          ty('ls -a', 'Gizli dosyaları da gör: `.profile`, `.kshrc`.', 'See the hidden files too: `.profile`, `.kshrc`.'),
          ty('echo $ENV', '`ENV` değişkeni, `ksh` başlarken okunan dosyayı gösterir.', 'The variable `ENV` shows the file that `ksh` reads when it starts.'),
          ty('which ls', '`ls` ana sistemde, `/bin` içinde.', '`ls` is in the base system, in `/bin`.'),
          task(
            '`notlar` adında bir klasör oluştur ve içine gir.',
            'Create a folder named `notlar` and go into it.',
            (c) => c.cwd.endsWith('/notlar'),
            [['`mkdir notlar`', '`mkdir notlar`'], ['Sonra `cd notlar`', 'Then `cd notlar`']],
            'mkdir notlar\ncd notlar',
          ),
          ty('pwd', 'Bulunduğun klasörün tam yolunu yaz.', 'Print the full path of the folder you are in.'),
          quiz(
            "OpenBSD'de `ksh` başlarken okuyacağı dosyayı hangi değişken gösterir?",
            "On OpenBSD, which variable shows the file that `ksh` reads when it starts?",
            [["`ENV`", "`ENV`"], ["`PATH`", "`PATH`"], ["`HOME`", "`HOME`"]],
            0,
            "`ENV` genellikle `~/.kshrc` dosyasını gösterir. `PATH` komutların arandığı klasörlerdir.",
            "`ENV` usually points to `~/.kshrc`. `PATH` holds the folders where commands are searched.",
          ),
        ],
      },
    ],
  },
  {
    id: 'ob2',
    title: t('doas ve pkg_add', 'doas and pkg_add'),
    lessons: [
      {
        id: 'ob2.l1',
        title: t('doas ile paket kurmak', 'Installing packages with doas'),
        steps: [
          ex(
            "OpenBSD'de `sudo` yerine **`doas`** vardır. `doas` küçük bir programdır. Kuralları **`/etc/doas.conf`** dosyasındadır.\n\nBu sistemde kural `permit persist :wheel` şeklindedir: `wheel` grubundaki kullanıcılar komutu root olarak çalıştırabilir. `persist`, parolayı bir süre hatırlar.\n\nParola, **senin** parolandır. root parolası değildir.",
            "OpenBSD has **`doas`** instead of `sudo`. `doas` is a small program. Its rules are in the file **`/etc/doas.conf`**.\n\nOn this system the rule is `permit persist :wheel`: users in the group `wheel` can run a command as root. `persist` remembers the password for some time.\n\nThe password is **your** password. It is not the root password.",
          ),
          ty('id', '`wheel` grubundasın.', 'You are in the group `wheel`.'),
          ty('pkg_add tree', 'Paketi root olmadan kurmayı dene. Hata gelir.', 'Try to install the package without root. An error comes.'),
          task(
            '`tree` paketini `doas` ile kur. Parola sorulursa parolanı yaz.',
            'Install the package `tree` with `doas`. If it asks for a password, type your password.',
            (c) => c.exists('/usr/local/bin/tree'),
            [['Komutun önüne `doas` yaz.', 'Put `doas` before the command.'], ['`doas pkg_add tree`', '`doas pkg_add tree`']],
            'doas pkg_add tree',
          ),
          ty('pkg_info', 'Kurulu paketleri listele.', 'List the installed packages.'),
          ty('doas cat /etc/doas.conf', 'Kuralı oku. Dosyayı yalnız root okuyabilir. `persist` sayesinde parola tekrar sorulmaz.', 'Read the rule. Only root can read the file. Because of `persist`, the password is not asked again.'),
          quiz(
            '`doas` hangi parolayı sorar?',
            'Which password does `doas` ask for?',
            [['root parolasını', 'The root password'], ['Kendi parolamı', 'My own password'], ['Hiç parola sormaz', 'It never asks for a password']],
            1,
            "Doğru. `doas`, `sudo` gibi kullanıcının kendi parolasını sorar. FreeBSD'deki `su` ise root parolasını sorar.",
            'Correct. Like `sudo`, `doas` asks for the password of the user. `su` on FreeBSD asks for the root password.',
          ),
        ],
      },
    ],
  },
];

// ============================================================ Alpine (BusyBox ash in a container)
export const ALPINE: Module[] = [
  {
    id: 'al0',
    title: t('Konteynerde Alpine', 'Alpine in a container'),
    lessons: [
      {
        id: 'al0.l1',
        title: t('Konteynerin içindesin', 'You are in a container'),
        steps: [
          ex(
            "**Alpine Linux** çok küçük bir Linux dağıtımıdır. Çoğunlukla **Docker konteynerlerinde** kullanılır.\n\n**Konteyner**: kendi dosyaları olan, ama ana bilgisayarın çekirdeğini kullanan yalıtılmış bir ortam. `docker run -it --rm alpine` komutu bir konteyner başlattı ve içinde bir kabuk açtı.\n\nİstem `/ #` şeklindedir: `/` bulunduğun klasör, `#` ise **root** olduğunu gösterir. Konteynerlerde root olmak olağandır.",
            "**Alpine Linux** is a very small Linux distribution. It is mostly used in **Docker containers**.\n\n**Container**: an isolated environment with its own files that uses the kernel of the host computer. The command `docker run -it --rm alpine` started a container and opened a shell in it.\n\nThe prompt is `/ #`: `/` is the folder you are in, and `#` shows that you are **root**. In containers, it is normal to be root.",
          ),
          ty('cat /etc/alpine-release', 'Alpine sürümünü yaz.', 'Print the Alpine version.'),
          ty('whoami', 'root kullanıcısısın.', 'You are the root user.'),
          ty('hostname', 'Bilgisayarın adı, konteynerin kimliğidir (ID).', 'The computer name is the ID of the container.'),
          ty('uname -r', 'Bu çekirdek Alpine\'in değil, **ana bilgisayarın** çekirdeğidir (Ubuntu).', 'This kernel is not the kernel of Alpine. It is the kernel of the **host computer** (Ubuntu).'),
          ty('ls -a /', '`/.dockerenv` dosyası, Docker konteynerinde olduğunu gösterir.', 'The file `/.dockerenv` shows that you are in a Docker container.'),
          quiz(
            'Konteynerde `uname -r` neden Ubuntu çekirdeğini gösterir?',
            'Why does `uname -r` show an Ubuntu kernel in the container?',
            [['Alpine, Ubuntu\'dan yapılmıştır', 'Alpine is made from Ubuntu'], ['Konteynerin kendi çekirdeği yoktur. Ana bilgisayarın çekirdeğini kullanır', 'The container has no kernel of its own. It uses the kernel of the host'], ['Bu bir hatadır', 'It is an error']],
            1,
            'Doğru. Konteynerler çekirdeği paylaşır. Yalnız dosyalar ve programlar ayrıdır.',
            'Correct. Containers share the kernel. Only the files and the programs are separate.',
          ),
        ],
      },
    ],
  },
  {
    id: 'al1',
    title: t('BusyBox', 'BusyBox'),
    lessons: [
      {
        id: 'al1.l1',
        title: t('Tek program, çok komut', 'One program, many commands'),
        steps: [
          ex(
            "Alpine'deki komutların çoğu tek bir programdır: **BusyBox**. `ls`, `cat`, `grep` ve kabuğun kendisi (`ash`) aynı dosyaya bağlantıdır (**sembolik bağlantı**, symlink).\n\nBusyBox komutları GNU komutlarından daha az seçenek sunar. Örneğin `bash` yoktur. Kabuk **`ash`**'tir ve POSIX `sh` gibi davranır.",
            "Most commands on Alpine are one program: **BusyBox**. `ls`, `cat`, `grep` and the shell itself (`ash`) are links to the same file (**symbolic link**, symlink).\n\nBusyBox commands have fewer options than GNU commands. For example, there is no `bash`. The shell is **`ash`**, and it works like POSIX `sh`.",
          ),
          ty('ls -l /bin/ls', '`ls` bir bağlantıdır. Ok işareti `->` hedefi gösterir.', '`ls` is a link. The arrow `->` shows the target.'),
          ty('readlink /bin/sh', 'Kabuk da aynı programa bağlantıdır.', 'The shell is also a link to the same program.'),
          ty('busybox | head -1', 'BusyBox sürümünü gör.', 'See the BusyBox version.'),
          ty('bash', '`bash` yüklü değil. Hata gelir.', '`bash` is not installed. An error comes.'),
          quiz(
            "Alpine'de `/bin/ls` nedir?",
            'What is `/bin/ls` on Alpine?',
            [['Ayrı bir program', 'A separate program'], ['BusyBox programına bir bağlantı', 'A link to the BusyBox program'], ['Bir kabuk betiği', 'A shell script']],
            1,
            'Doğru. BusyBox, hangi adla çağrıldığına bakar ve o komut gibi çalışır.',
            'Correct. BusyBox looks at the name it was started with and works as that command.',
          ),
        ],
      },
    ],
  },
  {
    id: 'al2',
    title: t('apk ile paketler', 'Packages with apk'),
    lessons: [
      {
        id: 'al2.l1',
        title: t('apk add', 'apk add'),
        steps: [
          ex(
            "Alpine'in paket yöneticisi **`apk`**'dır. Zaten root olduğun için `sudo` gerekmez.\n\n- `apk update`: paket listesini indir.\n- `apk add AD`: paketi kur.\n- `apk del AD`: paketi kaldır.\n- `apk info`: kurulu paketleri listele.\n\nKonteyner `--rm` ile başladı. Çıkınca (`exit`) kurduğun her şey silinir.",
            "The package manager of Alpine is **`apk`**. You are already root, so you do not need `sudo`.\n\n- `apk update`: download the package list.\n- `apk add NAME`: install the package.\n- `apk del NAME`: remove the package.\n- `apk info`: list the installed packages.\n\nThe container started with `--rm`. When you leave (`exit`), everything you installed is deleted.",
          ),
          ty('apk info', 'Kurulu paketler çok azdır.', 'There are very few installed packages.'),
          ty('apk search tree', 'Paketi ara.', 'Search for the package.'),
          task(
            '`tree` paketini kur.',
            'Install the package `tree`.',
            (c) => c.exists('/usr/bin/tree'),
            [['`apk add` kullan.', 'Use `apk add`.'], ['`apk add tree`', '`apk add tree`']],
            'apk add tree',
          ),
          ty('tree /etc/apk', 'Kurduğun programı dene.', 'Try the program you installed.'),
          ty('cat /etc/apk/world', '`world` dosyası, istediğin paketlerin listesidir. `tree` eklendi.', 'The file `world` is the list of the packages you asked for. `tree` was added.'),
          quiz(
            "Alpine'de `/etc/apk/world` dosyası ne tutar?",
            "On Alpine, what does the file `/etc/apk/world` hold?",
            [["Sunucudaki bütün paketlerin listesini", "The list of all packages on the server"], ["Senin istediğin paketlerin listesini", "The list of the packages you asked for"], ["Bağımlılıklar dahil kurulu her dosyayı", "Every installed file, with the dependencies"]],
            1,
            "`apk add tree` paketi `world` dosyasına ekler. Bağımlılıklar bu listede yer almaz.",
            "`apk add tree` adds the package to `world`. The dependencies are not on this list.",
          ),
        ],
      },
    ],
  },
];

// practice lessons: a real job with known commands, hints after some tries
OPENBSD.find((m) => m.id === 'ob1')!.lessons.push(downloadsPractice('ob1.c1', { shell: 'OpenBSD ksh', look: 'ls -R ~/indirilenler', wild: WILD_SHELL }));
ALPINE.find((m) => m.id === 'al1')!.lessons.push(downloadsPractice('al1.c1', { shell: 'BusyBox ash', look: 'ls -R ~/indirilenler', wild: WILD_SHELL }));
OPENBSD.find((m) => m.id === 'ob2')!.lessons.push(logsPractice('ob2.c1', posixLogKit('OpenBSD ksh')));
ALPINE.find((m) => m.id === 'al2')!.lessons.push(logsPractice('al2.c1', posixLogKit('BusyBox ash')));
