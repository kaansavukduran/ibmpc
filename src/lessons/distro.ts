// Arch Linux (pacman) and Fedora (dnf), and the differences between Linux distributions.
import type { Module, Step, Lesson } from './types';
import type { T } from '../i18n';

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

// ============================================================ Arch Linux
export const ARCH: Module[] = [
  {
    id: 'arch0',
    title: t('Arch Linux ve pacman', 'Arch Linux and pacman'),
    lessons: [
      {
        id: 'arch0.l1',
        title: t('Arch Linux\'u tanı', 'Meet Arch Linux'),
        steps: [
          ex(
            "**Arch Linux** bir **sürekli sürüm** (rolling release) dağıtımıdır. Sürüm numarası yoktur. Bütün sistem küçük güncellemelerle sürekli yenilenir.\n\nArch kurulunca masaüstü gelmez. Kullanıcı masaüstünü kendi seçer. Bu pencere **GNOME Console** (`kgx`) uygulamasıdır. GNOME masaüstünün varsayılan terminalidir.\n\nKomut istemi `[{user}@archlinux ~]$` biçimindedir: köşeli ayraç içinde kullanıcı, bilgisayar ve klasörün yalnız son adı.",
            "**Arch Linux** is a **rolling release** distribution. It has no version number. The whole system is renewed all the time with small updates.\n\nArch comes without a desktop. The user selects the desktop. This window is **GNOME Console** (`kgx`). It is the default terminal of the GNOME desktop.\n\nThe prompt has the form `[{user}@archlinux ~]$`: in square brackets, the user, the computer and only the last name of the folder.",
          ),
          ty('cat /etc/os-release', 'Dağıtımın bilgisini gör. `BUILD_ID=rolling` satırına bak.', 'See the distribution data. Look at the line `BUILD_ID=rolling`.'),
          ty('uname -r', 'Çekirdek sürümünü yaz. Arch çekirdeğin yeni sürümlerini hızlı alır.', 'Print the kernel version. Arch gets new kernel versions quickly.'),
          ty('cd Documents', 'Bir klasöre gir. İstemde yalnız klasörün son adı görünür.', 'Go into a folder. The prompt shows only the last name of the folder.'),
          ty('cd', 'Ev klasörüne dön.', 'Go back to the home folder.'),
          quiz(
            '"Sürekli sürüm" ne demektir?',
            'What does "rolling release" mean?',
            [['Her iki yılda bir büyük sürüm çıkar', 'A big version comes every two years'], ['Sistem sürüm numarası olmadan sürekli güncellenir', 'The system is updated all the time, without a version number'], ['Sistem hiç güncellenmez', 'The system is never updated']],
            1,
            'Doğru. Arch\'ta "yeni sürüme geçmek" yoktur. `sudo pacman -Syu` sistemi her zaman en son duruma getirir.',
            'Correct. On Arch there is no "upgrade to a new version". `sudo pacman -Syu` always brings the system to the latest state.',
          ),
        ],
      },
      {
        id: 'arch0.l2',
        title: t('pacman ile paket kurmak', 'Installing packages with pacman'),
        steps: [
          ex(
            "Arch'ın paket yöneticisi **pacman**'dır. Komutları tek harfli **işlemlerdir** (operation):\n\n- `-S` (sync): depodan kur\n- `-Q` (query): kurulu paketleri sorgula\n- `-R` (remove): kaldır\n\nEk harfler işlemi değiştirir. Örnek: `-Ss` depoda arar, `-Syu` bütün sistemi günceller.",
            "The package manager of Arch is **pacman**. Its commands are one-letter **operations**:\n\n- `-S` (sync): install from the repository\n- `-Q` (query): query the installed packages\n- `-R` (remove): remove\n\nMore letters change the operation. Example: `-Ss` searches the repository, `-Syu` updates the whole system.",
          ),
          ty('pacman -Ss tree', 'Depoda `tree` paketini ara. Arama için yönetici izni gerekmez.', 'Search the repository for the package `tree`. A search does not need administrator rights.'),
          ty('pacman -S tree', 'Kurmayı `sudo` olmadan dene.', 'Try to install without `sudo`.'),
          ex(
            '`you cannot perform this operation unless you are root`: kurulum yönetici (root) izni ister.\n\nArch\'ta önce bütün sistemi güncelle. Arch, paket listesini güncelleyip sistemi güncellememeyi (yarım güncelleme, *partial upgrade*) desteklemez.',
            '`you cannot perform this operation unless you are root`: installing needs administrator (root) rights.\n\nOn Arch, update the whole system first. Arch does not support updating the package list without updating the system (a *partial upgrade*).',
          ),
          ty('sudo pacman -Syu', 'Sistemi güncelle. Parolanı yaz. Yazarken ekranda bir şey görünmez.', 'Update the system. Type your password. Nothing shows on the screen while you type.'),
          task(
            '`tree` paketini kur. pacman onay isteyince Enter tuşuna bas (varsayılan cevap `Y`).',
            'Install the package `tree`. When pacman asks for confirmation, push Enter (the default answer is `Y`).',
            (c) => c.exists('/usr/bin/tree'),
            [['`sudo pacman -S tree`', '`sudo pacman -S tree`'], ['`[Y/n]` içinde büyük harf varsayılan cevaptır.', 'In `[Y/n]`, the capital letter is the default answer.']],
            'sudo pacman -S tree',
          ),
          ty('pacman -Q tree', 'Paketin kurulu olduğunu ve sürümünü gör.', 'See that the package is installed, and its version.'),
          ty('tree -L 1', 'Program çalışıyor.', 'The program works.'),
          quiz(
            "Arch'ta depoda bir paketi hangi komut arar?",
            "On Arch, which command searches the repository for a package?",
            [["`pacman -Ss tree`", "`pacman -Ss tree`"], ["`pacman -S tree`", "`pacman -S tree`"], ["`pacman -Q tree`", "`pacman -Q tree`"]],
            0,
            "`-Ss` arar ve root istemez. `-S` kurar (`sudo` ister). `-Q` kurulu paketlere bakar.",
            "`-Ss` searches and needs no root. `-S` installs (needs `sudo`). `-Q` looks at the installed packages.",
          ),
        ],
      },
    ],
  },
];

// ============================================================ Fedora
export const FEDORA: Module[] = [
  {
    id: 'fed0',
    title: t('Fedora ve dnf', 'Fedora and dnf'),
    lessons: [
      {
        id: 'fed0.l1',
        title: t('Fedora\'yı tanı', 'Meet Fedora'),
        steps: [
          ex(
            "**Fedora** her altı ayda bir yeni sürüm çıkarır. Her sürüm yaklaşık 13 ay desteklenir. Bu sistem **Fedora 45 Workstation**.\n\nBu pencere **Ptyxis**'tir. Fedora Workstation 41 sürümünden beri varsayılan terminal Ptyxis'tir.\n\nKomut istemi `[{user}@fedora ~]$` biçimindedir. Arch'taki gibi köşeli ayraç ve klasörün yalnız son adı vardır.",
            "**Fedora** releases a new version every six months. Each version gets support for about 13 months. This system is **Fedora 45 Workstation**.\n\nThis window is **Ptyxis**. Since Fedora Workstation 41, the default terminal is Ptyxis.\n\nThe prompt has the form `[{user}@fedora ~]$`. As on Arch, it has square brackets and only the last name of the folder.",
          ),
          ty('cat /etc/fedora-release', 'Fedora sürümünü gör.', 'See the Fedora version.'),
          ty('uname -r', 'Çekirdek sürümünü yaz. Sondaki `fc45`, "Fedora Core 45" demektir.', 'Print the kernel version. The `fc45` at the end means "Fedora Core 45".'),
          ty('echo $PATH', 'Fedora, `~/.local/bin` ve `~/bin` klasörlerini PATH başına ekler.', 'Fedora adds the folders `~/.local/bin` and `~/bin` to the start of PATH.'),
          quiz(
            'Fedora ne sıklıkla yeni sürüm çıkarır?',
            'How often does Fedora release a new version?',
            [['Hiç: sürekli sürüm', 'Never: rolling release'], ['Yaklaşık altı ayda bir', 'About every six months'], ['Beş yılda bir', 'Every five years']],
            1,
            'Doğru. Fedora sabit sürümlü bir dağıtımdır. Arch ise sürekli sürümlüdür.',
            'Correct. Fedora is a fixed-release distribution. Arch is a rolling release.',
          ),
        ],
      },
      {
        id: 'fed0.l2',
        title: t('dnf ile paket kurmak', 'Installing packages with dnf'),
        steps: [
          ex(
            "Fedora'nın paket yöneticisi **dnf**'dir (Fedora 41'den beri **dnf5**). Paketler **RPM** biçimindedir.\n\nKurulu olmayan bir komut yazarsan Fedora paketi kurmayı önerebilir. Soru `[N/y]` biçimindedir: büyük harf `N` (hayır) varsayılan cevaptır.",
            "The package manager of Fedora is **dnf** (since Fedora 41, **dnf5**). The packages have the **RPM** format.\n\nIf you type a command that is not installed, Fedora can offer to install the package. The question has the form `[N/y]`: the capital `N` (no) is the default answer.",
          ),
          ty('dnf search tree', 'Depoda `tree` paketini ara.', 'Search the repository for the package `tree`.'),
          ty('dnf install tree', 'Kurmayı `sudo` olmadan dene.', 'Try to install without `sudo`.'),
          ex(
            '`superuser privileges`: kurulum yönetici izni ister. Fedora\'da kullanıcın `wheel` grubundadır. Bu grup `sudo` kullanabilir.\n\ndnf onay sorar: `Is this ok [y/N]`. Burada varsayılan cevap **hayır**dır. Kurmak için `y` yaz.',
            '`superuser privileges`: installing needs administrator rights. On Fedora your user is in the group `wheel`. This group can use `sudo`.\n\ndnf asks for confirmation: `Is this ok [y/N]`. Here the default answer is **no**. Type `y` to install.',
          ),
          task(
            '`tree` paketini `sudo` ile kur. Soruya `y` yaz.',
            'Install the package `tree` with `sudo`. Answer the question with `y`.',
            (c) => c.exists('/usr/bin/tree'),
            [['`sudo dnf install tree`', '`sudo dnf install tree`'], ['`Is this ok [y/N]:` sorusuna `y` yaz ve Enter tuşuna bas.', 'Type `y` at `Is this ok [y/N]:` and push Enter.']],
            'sudo dnf install -y tree',
          ),
          ty('rpm -q tree', '`rpm -q` paketin kurulu sürümünü gösterir.', '`rpm -q` shows the installed version of the package.'),
          ty('tree -L 1', 'Program çalışıyor.', 'The program works.'),
          quiz(
            "dnf `Is this ok [y/N]` diye sorunca yalnız Enter tuşuna basarsan ne olur?",
            "When dnf asks `Is this ok [y/N]` and you only press Enter, what happens?",
            [["Paket kurulmaz", "The package is not installed"], ["Paket kurulur", "The package is installed"], ["Soru yeniden gelir", "The question comes again"]],
            0,
            "Büyük harf varsayılan cevaptır: `N`. Kurmak için `y` yaz veya `-y` seçeneğini kullan. Arch'ta pacman'ın varsayılanı `Y`'dir.",
            "The capital letter is the default answer: `N`. Type `y` or use the `-y` option to install. On Arch, the default of pacman is `Y`.",
          ),
        ],
      },
    ],
  },
];

// ============================================================ distribution differences
function differences(d: 'arch' | 'fedora'): Module {
  const pm = d === 'arch' ? 'pacman' : 'dnf';
  const lessons: Lesson[] = [
    {
      id: `${d}-diff.l1`,
      title: t('Dağıtımlar arasındaki farklar', 'Differences between distributions'),
      steps: [
        ex(
          "Bütün Linux dağıtımları aynı çekirdeği ve çoğunlukla aynı programları (bash, `ls`, `grep`) kullanır. Temel komutlar her yerde aynıdır.\n\nFarklar genelde şunlardadır:\n\n| | Ubuntu, Debian | Fedora | Arch |\n|---|---|---|---|\n| Paket yöneticisi | `apt` | `dnf` | `pacman` |\n| Paket biçimi | `.deb` | `.rpm` | `.pkg.tar.zst` |\n| Kur | `apt install x` | `dnf install x` | `pacman -S x` |\n| Güncelle | `apt update && apt upgrade` | `dnf upgrade` | `pacman -Syu` |\n| Yönetici grubu | `sudo` | `wheel` | `wheel` |\n| Sürüm | sabit (LTS: 2 yıl) | sabit (6 ay) | sürekli |",
          "All Linux distributions use the same kernel and mostly the same programs (bash, `ls`, `grep`). The basic commands are the same everywhere.\n\nThe differences are usually these:\n\n| | Ubuntu, Debian | Fedora | Arch |\n|---|---|---|---|\n| Package manager | `apt` | `dnf` | `pacman` |\n| Package format | `.deb` | `.rpm` | `.pkg.tar.zst` |\n| Install | `apt install x` | `dnf install x` | `pacman -S x` |\n| Update | `apt update && apt upgrade` | `dnf upgrade` | `pacman -Syu` |\n| Admin group | `sudo` | `wheel` | `wheel` |\n| Release | fixed (LTS: 2 years) | fixed (6 months) | rolling |",
        ),
        ty('command -v apt', 'Bu sistemde `apt` var mı? Komut bir şey yazmazsa program yoktur.', 'Is `apt` on this system? If the command prints nothing, the program is not there.'),
        ty(`command -v ${pm}`, `Bu sistemin paket yöneticisi \`${pm}\`.`, `The package manager of this system is \`${pm}\`.`),
        ty('grep wheel /etc/group', 'Kullanıcın `wheel` grubunda. Bu grup `sudo` ile yönetici komutları çalıştırır.', 'Your user is in the group `wheel`. This group runs administrator commands with `sudo`.'),
        ty('ls /usr/sbin', d === 'arch' ? 'Arch, `/usr/sbin` klasörünü `/usr/bin` ile birleştirdi. Burada `/usr/sbin` boştur.' : 'Fedora 42, `/usr/sbin` klasörünü `/usr/bin` ile birleştirdi. Burada `/usr/sbin` boştur.', d === 'arch' ? 'Arch merged the folder `/usr/sbin` into `/usr/bin`. Here `/usr/sbin` is empty.' : 'Fedora 42 merged the folder `/usr/sbin` into `/usr/bin`. Here `/usr/sbin` is empty.'),
        task(
          'Bir betikte dağıtımı bulmak için `/etc/os-release` dosyasındaki `ID=` satırını oku. Bu satırı `grep` ile göster.',
          'To find the distribution in a script, read the line `ID=` in the file `/etc/os-release`. Show this line with `grep`.',
          (c) => c.runs.some((r) => /grep/.test(r.line) && /os-release/.test(r.line) && r.out.replace(/\x1b\[[0-9;]*[mK]/g, '').split('\n').some((l) => l === `ID=${d}`)),
          [['`grep ^ID= /etc/os-release`', '`grep ^ID= /etc/os-release`'], ['`^` satır başı demektir.', '`^` means the start of the line.']],
          'grep ^ID= /etc/os-release',
        ),
        quiz(
          'Bir Fedora bilgisayarda `htop` programını hangi komut kurar?',
          'Which command installs the program `htop` on a Fedora computer?',
          [['sudo apt install htop', 'sudo apt install htop'], ['sudo dnf install htop', 'sudo dnf install htop'], ['sudo pacman -S htop', 'sudo pacman -S htop']],
          1,
          'Doğru. Fedora `dnf` kullanır. Ubuntu `apt`, Arch `pacman` kullanır.',
          'Correct. Fedora uses `dnf`. Ubuntu uses `apt`, Arch uses `pacman`.',
        ),
      ],
    },
  ];
  return { id: `${d}-diff`, title: t('Dağıtım farkları', 'Distribution differences'), lessons };
}

export const ARCH_DIFF = differences('arch');
export const FEDORA_DIFF = differences('fedora');

// ============================================================ Ubuntu path: the same work on three distributions
// fedora-lab and arch-lab are ssh servers (src/shell/commands/ssh.ts)
export const DISTROS: Module = {
  id: 'm26',
  title: t('Dağıtım farkları', 'Distribution differences'),
  only: 'linux',
  lessons: [
    {
      id: 'm26.l1',
      title: t('Hangi dağıtımdasın?', 'Which distribution are you on?'),
      steps: [
        ex(
          "Bir Linux **dağıtımı** (distribution), Linux çekirdeği ile birlikte gelen programlar, ayarlar ve paket yöneticisidir. Dağıtımlar **ailelere** ayrılır. Bir ailedeki dağıtımlar aynı paket yöneticisini kullanır.\n\n| Aile | Dağıtımlar | Paket yöneticisi | Paket dosyası |\n|---|---|---|---|\n| Debian | Debian, Ubuntu, Linux Mint | `apt` | `.deb` |\n| Red Hat | Fedora, RHEL, Rocky Linux, AlmaLinux | `dnf` | `.rpm` |\n| Arch | Arch Linux, Manjaro, EndeavourOS | `pacman` | `.pkg.tar.zst` |\n| Alpine | Alpine Linux | `apk` | `.apk` |\n\nTemel komutlar (`ls`, `cd`, `cp`, `grep`, borular, yönlendirme) her dağıtımda aynıdır. Bu yolda öğrendiklerin hepsinde çalışır.\n\nUbuntu, Debian'dan gelir. Bu yoldaki komutlar Debian'da da aynıdır.",
          "A Linux **distribution** is the programs, the settings and the package manager that come with the Linux kernel. Distributions are in **families**. The distributions of one family use the same package manager.\n\n| Family | Distributions | Package manager | Package file |\n|---|---|---|---|\n| Debian | Debian, Ubuntu, Linux Mint | `apt` | `.deb` |\n| Red Hat | Fedora, RHEL, Rocky Linux, AlmaLinux | `dnf` | `.rpm` |\n| Arch | Arch Linux, Manjaro, EndeavourOS | `pacman` | `.pkg.tar.zst` |\n| Alpine | Alpine Linux | `apk` | `.apk` |\n\nThe basic commands (`ls`, `cd`, `cp`, `grep`, pipes, redirection) are the same on each distribution. What you learn on this path works on all of them.\n\nUbuntu comes from Debian. The commands on this path are the same on Debian.",
        ),
        ty('cat /etc/os-release', 'Her dağıtım adını ve sürümünü `/etc/os-release` dosyasına yazar.', 'Each distribution writes its name and its version in the file `/etc/os-release`.'),
        ty('grep ^ID /etc/os-release', '`ID` dağıtımın adıdır. `ID_LIKE` ailesini gösterir: `debian`.', '`ID` is the name of the distribution. `ID_LIKE` shows its family: `debian`.'),
        ty('command -v apt', 'Bu sistemin paket yöneticisi `apt`. `command -v` programın yerini yazar. Program yoksa bir şey yazmaz.', 'The package manager of this system is `apt`. `command -v` prints the location of a program. If the program is not there, it prints nothing.'),
        quiz(
          'Bir bilgisayarda `ID=linuxmint` ve `ID_LIKE="ubuntu debian"` yazıyor. Hangi paket yöneticisini kullanırsın?',
          'A computer shows `ID=linuxmint` and `ID_LIKE="ubuntu debian"`. Which package manager do you use?',
          [['`apt`', '`apt`'], ['`dnf`', '`dnf`'], ['`pacman`', '`pacman`']],
          0,
          'Doğru. Linux Mint, Debian ailesindendir. Bu ailenin paket yöneticisi `apt`.',
          'Correct. Linux Mint is in the Debian family. The package manager of this family is `apt`.',
        ),
      ],
    },
    {
      id: 'm26.l2',
      title: t('Aynı iş, üç bilgisayar', 'One task, three computers'),
      steps: [
        ex(
          'Bu ağda iki sunucu daha var:\n\n- `fedora-lab`: Fedora Linux\n- `arch-lab`: Arch Linux\n\nİkisine de `ssh` ile bağlanırsın. Kullanıcı adın ve parolan aynıdır. `exit` seni Ubuntu bilgisayarına geri getirir.\n\nBu derste aynı programı (`tree`) farklı dağıtımlara kurarsın.',
          'This network has two more servers:\n\n- `fedora-lab`: Fedora Linux\n- `arch-lab`: Arch Linux\n\nYou connect to both with `ssh`. Your user name and your password are the same. `exit` brings you back to the Ubuntu computer.\n\nIn this lesson, you install the same program (`tree`) on different distributions.',
        ),
        ty('ssh fedora-lab', 'Fedora sunucusuna bağlan. Soru gelirse `yes` yaz, sonra parolanı yaz.', 'Connect to the Fedora server. If a question comes, type `yes`, then type your password.'),
        ty('grep ^ID= /etc/os-release', 'Artık Fedora\'dasın. İstem de değişti: Fedora `[kullanıcı@bilgisayar klasör]$` biçimini kullanır.', 'Now you are on Fedora. The prompt changed too: Fedora uses the form `[user@computer folder]$`.'),
        ty('apt install tree', 'Ubuntu alışkanlığıyla `apt` dene. Fedora\'da `apt` yoktur: `command not found` görürsün.', 'Try `apt` from your Ubuntu habit. Fedora has no `apt`: you see `command not found`.'),
        ty('sudo dnf install tree', 'Fedora\'nın paket yöneticisi `dnf`. Soruya `y` yaz.', 'The package manager of Fedora is `dnf`. Type `y` at the question.'),
        ty('tree', 'Program çalışır. Programın kendisi her dağıtımda aynıdır. Yalnız kurma komutu farklıdır.', 'The program runs. The program itself is the same on each distribution. Only the install command is different.'),
        ty('exit', 'Fedora\'dan çık. Ubuntu istemine dönersin.', 'Leave Fedora. You come back to the Ubuntu prompt.'),
        ty('ssh arch-lab', 'Şimdi Arch sunucusuna bağlan.', 'Now connect to the Arch server.'),
        task(
          'Bu sunucuya `cowsay` programını kur. Doğru paket yöneticisini kendin seç.',
          'Install the program `cowsay` on this server. Choose the correct package manager yourself.',
          (c) => c.sh.opt.host === 'arch-lab' && c.exists('/usr/bin/cowsay'),
          [['Arch\'ın paket yöneticisi `pacman`.', 'The package manager of Arch is `pacman`.'], ['`pacman` ile kurmak için `-S` kullanılır: `sudo pacman -S cowsay`', 'To install with `pacman`, use `-S`: `sudo pacman -S cowsay`']],
          'sudo pacman -S cowsay',
        ),
        ty('exit', 'Arch\'tan çık.', 'Leave Arch.'),
        quiz(
          'Fedora sunucusunda `apt install tree` yazdın. Ne oldu ve neden?',
          'On the Fedora server, you typed `apt install tree`. What happened, and why?',
          [['`command not found`: Fedora `apt` kullanmaz, `dnf` kullanır', '`command not found`: Fedora does not use `apt`, it uses `dnf`'], ['Program kuruldu: `apt` her dağıtımda çalışır', 'The program was installed: `apt` works on each distribution'], ['Parola yanlıştı', 'The password was wrong']],
          0,
          'Doğru. Bağlandığın bilgisayarın dağıtımını önce `/etc/os-release` ile öğren. Sonra o dağıtımın paket yöneticisini kullan.',
          'Correct. First, find the distribution of the computer with `/etc/os-release`. Then use the package manager of that distribution.',
        ),
      ],
    },
    {
      id: 'm26.l3',
      title: t('Öbür farklar', 'Other differences'),
      steps: [
        ex(
          "Paket yöneticisinden başka farklar da vardır:\n\n| İş | Ubuntu, Debian | Fedora | Arch |\n|---|---|---|---|\n| Bu dosya hangi paketten? | `dpkg -S dosya` | `rpm -qf dosya` | `pacman -Qo dosya` |\n| Paket bilgisi | `apt show paket` | `dnf info paket` | `pacman -Si paket` |\n| Derleme araçları | `build-essential` | `sudo dnf group install development-tools` | `base-devel` |\n| Yönetici grubu | `sudo` | `wheel` | `wheel` |\n\nPaket adları da bazen farklıdır. Örnek: Python geliştirme dosyaları Ubuntu'da `python3-dev`, Fedora'da `python3-devel` paketindedir.\n\nBir paketin adını bilmiyorsan önce ara: `apt search`, `dnf search`, `pacman -Ss`.",
          "There are other differences than the package manager:\n\n| Task | Ubuntu, Debian | Fedora | Arch |\n|---|---|---|---|\n| Which package has this file? | `dpkg -S file` | `rpm -qf file` | `pacman -Qo file` |\n| Package data | `apt show package` | `dnf info package` | `pacman -Si package` |\n| Build tools | `build-essential` | `sudo dnf group install development-tools` | `base-devel` |\n| Administrator group | `sudo` | `wheel` | `wheel` |\n\nPackage names are sometimes different too. Example: the Python development files are in the package `python3-dev` on Ubuntu and in `python3-devel` on Fedora.\n\nIf you do not know the name of a package, search first: `apt search`, `dnf search`, `pacman -Ss`.",
        ),
        ty('dpkg -S /usr/bin/apt', 'Ubuntu\'da `/usr/bin/apt` dosyası `apt` paketinden gelir.', 'On Ubuntu, the file `/usr/bin/apt` comes from the package `apt`.'),
        ty('groups', 'Ubuntu\'da yönetici izni veren grup `sudo` grubudur. Listede bu grubu bul.', 'On Ubuntu, the group that gives administrator rights is the group `sudo`. Find this group in the list.'),
        ty('ssh fedora-lab', 'Fedora sunucusuna yine bağlan.', 'Connect to the Fedora server again.'),
        ty('rpm -qf /usr/bin/bash', 'Fedora\'da aynı soruyu `rpm -qf` sorar. Cevap paket adı ve sürümüdür.', 'On Fedora, `rpm -qf` asks the same question. The answer is the package name and its version.'),
        ty('groups', 'Fedora\'da yönetici grubu `wheel` grubudur.', 'On Fedora, the administrator group is the group `wheel`.'),
        ty('exit', 'Fedora\'dan çık.', 'Leave Fedora.'),
        quiz(
          'Arch\'ta `/usr/bin/ls` dosyasının hangi paketten geldiğini hangi komut gösterir?',
          'On Arch, which command shows the package of the file `/usr/bin/ls`?',
          [['`pacman -Qo /usr/bin/ls`', '`pacman -Qo /usr/bin/ls`'], ['`dpkg -S /usr/bin/ls`', '`dpkg -S /usr/bin/ls`'], ['`rpm -qf /usr/bin/ls`', '`rpm -qf /usr/bin/ls`']],
          0,
          'Doğru. `-Q` yerel veritabanını sorgular, `o` (owner) dosyanın sahibini bulur. `dpkg` Debian ailesinin, `rpm` Red Hat ailesinin aracıdır.',
          'Correct. `-Q` queries the local database, and `o` (owner) finds the owner of the file. `dpkg` is the tool of the Debian family, `rpm` is the tool of the Red Hat family.',
        ),
        quiz(
          'Bir Debian sunucusunda `tree` programını hangi komut kurar?',
          'On a Debian server, which command installs the program `tree`?',
          [['`sudo apt install tree`', '`sudo apt install tree`'], ['`sudo dnf install tree`', '`sudo dnf install tree`'], ['`sudo pacman -S tree`', '`sudo pacman -S tree`']],
          0,
          'Doğru. Debian ve Ubuntu aynı aileden. İkisi de `apt` kullanır.',
          'Correct. Debian and Ubuntu are in the same family. Both use `apt`.',
        ),
      ],
    },
  ],
};
