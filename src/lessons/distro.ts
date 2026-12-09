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
