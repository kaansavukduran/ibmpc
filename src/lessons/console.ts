// The Linux text console (tty) and a comparison of the package managers (Linux path).
import type { Module, Step } from './types';
import type { T } from '../i18n';

const t = (tr: string, en: string): T => ({ tr, en });
const ex = (tr: string, en: string): Step => ({ kind: 'explain', text: t(tr, en) });
const ty = (cmd: string, tr: string, en: string, accept?: string[]): Step => ({ kind: 'type', cmd, text: t(tr, en), accept });
const key = (k: string | string[], label: string, tr: string, en: string): Step => ({ kind: 'key', key: k, label, text: t(tr, en) });
const quiz = (tr: string, en: string, options: [string, string][], answer: number, exTr: string, exEn: string): Step => ({
  kind: 'quiz',
  text: t(tr, en),
  options: options.map(([a, b]) => t(a, b)),
  answer,
  explain: t(exTr, exEn),
});

export const CONSOLE: Module[] = [
  {
    id: 'm25',
    title: t('Metin konsolu ve paket yöneticileri', 'Text console and package managers'),
    only: 'linux',
    lessons: [
      {
        id: 'm25.l1',
        title: t('Metin konsolu (tty)', 'The text console (tty)'),
        steps: [
          ex(
            'Linux\'ta pencere olmadan da terminal kullanabilirsin. Buna **metin konsolu** veya **sanal konsol** (virtual console, tty) denir. Masaüstü donduğunda veya grafik sürücüsü bozulduğunda işe yarar.\n\nUbuntu 24.04\'te:\n\n- tty1: giriş ekranı (GDM)\n- tty2: masaüstün ve bu terminal penceresi\n- tty3 - tty6: metin konsolları\n\nGeçmek için **Ctrl+Alt+F3** tuşlarına bas. Masaüstüne dönmek için **Ctrl+Alt+F2** tuşlarına bas.',
            'On Linux, you can use a terminal without a window too. This is the **text console** or **virtual console** (tty). It is useful when the desktop freezes or the graphics driver is broken.\n\nOn Ubuntu 24.04:\n\n- tty1: the login screen (GDM)\n- tty2: your desktop and this terminal window\n- tty3 - tty6: text consoles\n\nTo go there, press **Ctrl+Alt+F3**. To go back to the desktop, press **Ctrl+Alt+F2**.',
          ),
          ty('tty', '`tty` bu kabuğun bağlı olduğu terminal aygıtını yazar. Pencere içindeki terminal bir **sözde terminaldir** (pseudo-terminal): `/dev/pts/0`.', '`tty` prints the terminal device of this shell. A terminal in a window is a **pseudo-terminal**: `/dev/pts/0`.'),
          ex(
            'Dikkat: bilgisayarın Linux ise Ctrl+Alt+F3 tuşları tarayıcıya ulaşmaz. Kendi bilgisayarının gerçek tty3 ekranı açılır. Geri dönmek için Ctrl+Alt+F2 (bazı sistemlerde F1 veya F7) tuşlarına bas.\n\nBu durumda terminalin altındaki **Ctrl+Alt+F3** düğmesine tıkla veya komutu kullan: `sudo chvt 3`. `chvt` (change virtual terminal) konsolu değiştirir ve yönetici izni ister.',
            'Caution: if your computer runs Linux, Ctrl+Alt+F3 does not reach the browser. The real tty3 screen of your computer opens. To come back, press Ctrl+Alt+F2 (F1 or F7 on some systems).\n\nIn that case, click the **Ctrl+Alt+F3** button below the terminal, or use the command: `sudo chvt 3`. `chvt` (change virtual terminal) changes the console and needs administrator rights.',
          ),
          key('vt 3', 'Ctrl+Alt+F3', 'tty3\'e geç: Ctrl+Alt+F3 tuşlarına bas veya `sudo chvt 3` yaz. Ekran siyah olur ve `login:` görünür.', 'Go to tty3: press Ctrl+Alt+F3 or type `sudo chvt 3`. The screen becomes black and `login:` shows.'),
          key('login tty3', 'Enter', 'Giriş yap: kullanıcı adını yaz ve Enter tuşuna bas. Kullanıcı adın, komut isteminde `@` işaretinden önceki addır. Sonra herhangi bir parola yaz. Parola ekranda görünmez.', 'Log in: type the user name and press Enter. Your user name is the name before `@` in the prompt. Then type any password. The password does not show on the screen.'),
          ty('tty', 'Şimdi aygıt `/dev/tty3` olur: gerçek bir konsol.', 'Now the device is `/dev/tty3`: a real console.'),
          ty('echo $TERM', 'Konsolun terminal türü `linux`\'tur. Bu yüzden komut istemi renksizdir.', 'The terminal type of the console is `linux`. For this reason, the prompt has no colour.'),
          key('vt 2', 'Ctrl+Alt+F2', 'Masaüstüne dön: Ctrl+Alt+F2 tuşlarına bas veya `sudo chvt 2` yaz. Terminal penceren olduğu gibi durur.', 'Go back to the desktop: press Ctrl+Alt+F2 or type `sudo chvt 2`. Your terminal window is as it was.'),
          ex(
            'tty3\'teki oturum açık kalır. Kapatmak için oraya dön ve `exit` yaz. Konsol yine `login:` sorar.\n\nSunucularda genellikle masaüstü yoktur. Sunucunun ekranına bağlandığında bu konsolu görürsün.',
            'The session on tty3 stays open. To close it, go back there and type `exit`. The console asks `login:` again.\n\nServers usually have no desktop. When you connect to the screen of a server, you see this console.',
          ),
          quiz(
            'Ubuntu masaüstündeyken metin konsoluna hangi tuşlarla geçersin?',
            'On the Ubuntu desktop, which keys take you to a text console?',
            [['Ctrl+Alt+F3', 'Ctrl+Alt+F3'], ['Ctrl+Alt+T', 'Ctrl+Alt+T'], ['Alt+Tab', 'Alt+Tab']],
            0,
            'Doğru. Ctrl+Alt+T yeni bir terminal penceresi açar. Alt+Tab pencereler arasında geçer.',
            'Correct. Ctrl+Alt+T opens a new terminal window. Alt+Tab goes between windows.',
          ),
        ],
      },
      {
        id: 'm25.l2',
        title: t('Paket yöneticileri', 'Package managers'),
        steps: [
          ex(
            '**Paket yöneticisi**, programları kuran, güncelleyen ve kaldıran programdır. Her sistemin kendi paket yöneticisi vardır. Görevleri aynıdır, komut adları farklıdır.\n\nLinux dağıtımlarında:\n\n| Paket yöneticisi | Sistem | Kur |\n|---|---|---|\n| `apt` | Ubuntu, Debian | `sudo apt install tree` |\n| `dnf` | Fedora, RHEL | `sudo dnf install tree` |\n| `pacman` | Arch | `sudo pacman -S tree` |\n| `apk` | Alpine | `apk add tree` (root olarak) |\n\nDiğer sistemlerde:\n\n| Paket yöneticisi | Sistem | Kur |\n|---|---|---|\n| `pkg` | FreeBSD | `pkg install tree` (root olarak) |\n| `brew` | macOS | `brew install tree` (`sudo` yok) |\n| `winget` | Windows | `winget install <kimlik>` |',
            'A **package manager** is the program that installs, updates and removes programs. Each system has its own package manager. The tasks are the same; the command names are different.\n\nOn Linux distributions:\n\n| Package manager | System | Install |\n|---|---|---|\n| `apt` | Ubuntu, Debian | `sudo apt install tree` |\n| `dnf` | Fedora, RHEL | `sudo dnf install tree` |\n| `pacman` | Arch | `sudo pacman -S tree` |\n| `apk` | Alpine | `apk add tree` (as root) |\n\nOn other systems:\n\n| Package manager | System | Install |\n|---|---|---|\n| `pkg` | FreeBSD | `pkg install tree` (as root) |\n| `brew` | macOS | `brew install tree` (no `sudo`) |\n| `winget` | Windows | `winget install <id>` |',
          ),
          ex(
            'Arama ve bütün paketleri güncelleme:\n\n| Paket yöneticisi | Ara | Hepsini güncelle |\n|---|---|---|\n| `apt` | `apt search` | `sudo apt update`, sonra `sudo apt upgrade` |\n| `dnf` | `dnf search` | `sudo dnf upgrade` |\n| `pacman` | `pacman -Ss` | `sudo pacman -Syu` |\n| `apk` | `apk search` | `apk update`, sonra `apk upgrade` |\n| `pkg` | `pkg search` | `pkg upgrade` |\n| `brew` | `brew search` | `brew update`, sonra `brew upgrade` |\n| `winget` | `winget search` | `winget upgrade --all` |\n\nKaldırmak için: `apt remove`, `dnf remove`, `pacman -R`, `apk del`, `pkg delete`, `brew uninstall`, `winget uninstall`.',
            'Search, and update all the packages:\n\n| Package manager | Search | Update all |\n|---|---|---|\n| `apt` | `apt search` | `sudo apt update`, then `sudo apt upgrade` |\n| `dnf` | `dnf search` | `sudo dnf upgrade` |\n| `pacman` | `pacman -Ss` | `sudo pacman -Syu` |\n| `apk` | `apk search` | `apk update`, then `apk upgrade` |\n| `pkg` | `pkg search` | `pkg upgrade` |\n| `brew` | `brew search` | `brew update`, then `brew upgrade` |\n| `winget` | `winget search` | `winget upgrade --all` |\n\nTo remove: `apt remove`, `dnf remove`, `pacman -R`, `apk del`, `pkg delete`, `brew uninstall`, `winget uninstall`.',
          ),
          ty('apt search tree', 'Ubuntu\'da bir paketi ara. Aramak için yönetici izni gerekmez.', 'Search for a package on Ubuntu. To search, you do not need administrator rights.'),
          ty('apt list --installed', 'Kurulu paketleri listele. Gerçek bir sistemde bu liste çok uzundur. `| less` ile sayfa sayfa okuyabilirsin.', 'List the installed packages. On a real system, this list is very long. You can read it page by page with `| less`.'),
          ex(
            'Arch\'ta `pacman -Sy` ile yalnız listeyi güncelleyip tek bir paket kurma. Arch kısmi güncellemeyi (partial upgrade) desteklemez. Her zaman `pacman -Syu` kullan.\n\nUbuntu\'da `apt update` yalnız listeyi günceller. Programları güncellemez. Programlar için `apt upgrade` gerekir.',
            'On Arch, do not update only the list with `pacman -Sy` and then install one package. Arch does not support a partial upgrade. Always use `pacman -Syu`.\n\nOn Ubuntu, `apt update` updates only the list. It does not update the programs. For the programs, you need `apt upgrade`.',
          ),
          quiz(
            'Fedora\'da `htop` programını hangi komut kurar?',
            'On Fedora, which command installs the `htop` program?',
            [['`sudo dnf install htop`', '`sudo dnf install htop`'], ['`sudo pacman -S htop`', '`sudo pacman -S htop`'], ['`brew install htop`', '`brew install htop`']],
            0,
            'Doğru. `pacman` Arch\'ın, `brew` macOS\'un paket yöneticisidir.',
            'Correct. `pacman` is the package manager of Arch, `brew` is the package manager of macOS.',
          ),
          quiz(
            'Ubuntu\'da `sudo apt update` ne yapar?',
            'On Ubuntu, what does `sudo apt update` do?',
            [['Paket listesini günceller', 'It updates the package list'], ['Bütün programları yeni sürüme yükseltir', 'It upgrades all the programs to the new version'], ['Ubuntu\'yu yeni sürüme yükseltir', 'It upgrades Ubuntu to the new release']],
            0,
            'Doğru. Programları yükseltmek için `sudo apt upgrade` kullanılır. Ubuntu\'nun yeni sürümü için `do-release-upgrade` kullanılır.',
            'Correct. To upgrade the programs, use `sudo apt upgrade`. For a new release of Ubuntu, use `do-release-upgrade`.',
          ),
        ],
      },
    ],
  },
];
