// bash on Windows: WSL 2 (Ubuntu in Windows Terminal) and Git Bash (MSYS2 in MinTTY).
import type { Module, Step, CheckCtx } from './types';
import type { T } from '../i18n';
import type { VFS } from '../shell/vfs';
import { downloadsPractice, WILD_SHELL, logsPractice, posixLogKit } from './practice';

const t = (tr: string, en: string): T => ({ tr, en });
const ex = (tr: string, en: string): Step => ({ kind: 'explain', text: t(tr, en) });
const ty = (cmd: string, tr: string, en: string, accept?: string[]): Step => ({ kind: 'type', cmd, text: t(tr, en), accept });
const task = (tr: string, en: string, check: (c: CheckCtx) => boolean, hints: [string, string][], solution: string): Step => ({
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

const ok = (c: CheckCtx) => c.runs.length > 0 && c.runs.every((r) => r.code === 0);

/** a git repository "proje" with one commit (the data format of the simulated git) */
function repoWithOneCommit(fs: VFS, home: string) {
  const user = home.slice(home.lastIndexOf('/') + 1);
  fs.mkdir(`${home}/proje/.git/refs/heads`, true);
  fs.writeFile(`${home}/proje/notlar.txt`, 'Merhaba\n');
  fs.writeFile(`${home}/proje/.git/HEAD`, 'ref: refs/heads/main\n');
  fs.writeFile(`${home}/.gitconfig`, `[user]\n\tname = ${user}\n\temail = ${user}@example.com\n`);
  const c = { hash: 'a3f9c2e1b7d04f5a8c6e9b2d1f0a7c3e5b8d4f6a', parent: null, msg: 'İlk not', author: user, email: `${user}@example.com`, time: Date.now() - 3600e3, tree: { 'notlar.txt': 'Merhaba\n' } };
  fs.writeFile(`${home}/proje/.git/index`, JSON.stringify({ branch: 'main', index: { 'notlar.txt': 'Merhaba\n' }, commits: [c], refs: { main: c.hash } }));
}

// ============================================================ WSL
export const WSL: Module[] = [
  {
    id: 'wsl0',
    title: t('WSL: Windows içinde Linux', 'WSL: Linux inside Windows'),
    lessons: [
      {
        id: 'wsl0.l1',
        title: t('WSL nedir?', 'What is WSL?'),
        steps: [
          ex(
            "**WSL** (Windows Subsystem for Linux), Windows içinde gerçek bir Linux çalıştırır. WSL 2 küçük bir sanal makine kullanır. İçinde gerçek bir Linux çekirdeği (kernel) vardır.\n\nBu pencere **Windows Terminal**'dir. İçinde **Ubuntu** ve **bash** çalışıyor. Linux yolundaki komutların hepsi burada da çalışır.\n\nWSL'i kurmak için Windows'ta PowerShell'i yönetici olarak aç ve `wsl --install` yaz.",
            "**WSL** (Windows Subsystem for Linux) runs a real Linux inside Windows. WSL 2 uses a small virtual machine. It contains a real Linux kernel.\n\nThis window is **Windows Terminal**. It runs **Ubuntu** and **bash**. All commands of the Linux path also work here.\n\nTo install WSL, open PowerShell on Windows as administrator and type `wsl --install`.",
          ),
          ty('uname -r', 'Çekirdek sürümünü yaz. Sonunda `microsoft-standard-WSL2` vardır.', 'Print the kernel version. It ends with `microsoft-standard-WSL2`.'),
          ty('cat /etc/os-release', 'Linux dağıtımının adını gör.', 'See the name of the Linux distribution.'),
          ty('hostname', 'Bilgisayarın adı Windows bilgisayarının adıdır.', 'The computer name is the name of the Windows computer.'),
          quiz(
            'WSL 2 içinde hangi kabuk çalışıyor?',
            'Which shell runs in WSL 2?',
            [['PowerShell', 'PowerShell'], ['Ubuntu içinde bash', 'bash in Ubuntu'], ['cmd', 'cmd']],
            1,
            'Doğru. WSL bir Linux dağıtımı çalıştırır. Ubuntu\'nun varsayılan kabuğu bash\'tir.',
            "Correct. WSL runs a Linux distribution. The default shell of Ubuntu is bash.",
          ),
        ],
      },
      {
        id: 'wsl0.l2',
        title: t('Windows dosyaları: /mnt/c', 'Windows files: /mnt/c'),
        steps: [
          ex(
            'Windows\'un `C:` sürücüsü WSL içinde `/mnt/c` klasöründedir. Windows\'taki ev klasörün `/mnt/c/Users/{user}` olur.\n\nLinux ev klasörün (`{home}`) ise Linux tarafındadır.',
            "The `C:` drive of Windows is in the folder `/mnt/c` in WSL. Your home folder on Windows is `/mnt/c/Users/{user}`.\n\nYour Linux home folder (`{home}`) is on the Linux side.",
          ),
          ty('ls /mnt/c', 'C: sürücüsünün içeriğini listele.', 'List the content of the C: drive.'),
          ty('cd /mnt/c/Users/{user}', 'Windows ev klasörüne gir.', 'Go into the Windows home folder.'),
          ty('ls -l', 'Uzun listeyi gör. Windows dosyaları `rwxrwxrwx` izinleriyle görünür.', 'See the long list. Windows files show with the permissions `rwxrwxrwx`.'),
          ty('cat -A Documents/rapor.txt', '`cat -A` gizli karakterleri gösterir. Satır sonundaki `^M$`, Windows satır sonudur (CRLF).', '`cat -A` shows hidden characters. The `^M$` at the end of a line is the Windows line end (CRLF).'),
          ex(
            "Windows dosyalarında satırlar `\\r\\n` (CRLF) ile biter. Linux'ta satırlar yalnız `\\n` (LF) ile biter. Bu fark bazı betiklerde hataya yol açar.\n\nMicrosoft, Linux projelerini Linux tarafında (`~` içinde) tutmayı önerir. `/mnt/c` üzerindeki işlemler daha yavaştır.",
            'In Windows files, lines end with `\\r\\n` (CRLF). In Linux, lines end with only `\\n` (LF). This difference causes errors in some scripts.\n\nMicrosoft recommends that you keep Linux projects on the Linux side (in `~`). Operations on `/mnt/c` are slower.',
          ),
          task(
            'Windows belgelerindeki `rapor.txt` dosyasını Linux ev klasörüne kopyala.',
            'Copy the file `rapor.txt` from the Windows documents to the Linux home folder.',
            (c) => c.exists(`${c.home}/rapor.txt`),
            [
              ['`cp` kullan. Hedef `~` olsun.', 'Use `cp`. The target is `~`.'],
              ['`cp /mnt/c/Users/{user}/Documents/rapor.txt ~`', '`cp /mnt/c/Users/{user}/Documents/rapor.txt ~`'],
            ],
            'cp /mnt/c/Users/{user}/Documents/rapor.txt ~',
          ),
          quiz(
            "`cat -A` çıktısında satır sonundaki `^M$` ne gösterir?",
            "In the output of `cat -A`, what does `^M$` at the end of a line show?",
            [["Dosya bozuktur", "The file is damaged"], ["Windows satır sonu (CRLF, `\\r\\n`)", "The Windows line end (CRLF, `\\r\\n`)"], ["Satırda boşluk vardır", "The line has a space"]],
            1,
            "Linux satırları yalnız `\\n` (LF) ile biter. Linux projelerini Linux tarafında (`~`) tut.",
            "Linux lines end with only `\\n` (LF). Keep Linux projects on the Linux side (`~`).",
          ),
        ],
      },
      {
        id: 'wsl0.l3',
        title: t('Windows programlarını çalıştırma', 'Running Windows programs'),
        steps: [
          ex(
            "WSL içinden Windows programlarını çalıştırabilirsin. Adın sonuna `.exe` yaz. Örnek: `explorer.exe`, `notepad.exe`, `cmd.exe`.\n\nWSL, Windows'un `PATH` klasörlerini Linux `PATH` değişkeninin sonuna ekler.",
            'You can run Windows programs from WSL. Write `.exe` at the end of the name. Example: `explorer.exe`, `notepad.exe`, `cmd.exe`.\n\nWSL adds the `PATH` folders of Windows to the end of the Linux `PATH` variable.',
          ),
          ty('explorer.exe .', '`.` bulunduğun klasördür. Bu komut Windows Gezgini\'ni bu klasörde açar.', '`.` is the folder you are in. This command opens Windows Explorer in this folder.'),
          ty('echo $?', 'Çıkış kodunu gör. `explorer.exe` başarılı olsa da `1` verir. Bu bilinen bir durumdur.', 'See the exit code. `explorer.exe` gives `1` even when it is successful. This is a known behavior.'),
          ty('cmd.exe /c ver', '`cmd.exe /c` bir cmd komutunu çalıştırır ve çıkar.', '`cmd.exe /c` runs a cmd command and exits.'),
          ex(
            "cmd, Linux klasörlerini (`\\\\wsl.localhost\\...`) çalışma klasörü olarak kullanamaz. Bu yüzden bir uyarı yazar ve `C:\\Windows` klasöründe başlar.\n\n`wslpath` bir yolu iki biçim arasında çevirir.",
            "cmd cannot use Linux folders (`\\\\wsl.localhost\\...`) as its working folder. Thus it writes a warning and starts in the folder `C:\\Windows`.\n\n`wslpath` changes a path between the two forms.",
          ),
          ty('wslpath -w ~', '`-w` bir Linux yolunu Windows yoluna çevirir.', '`-w` changes a Linux path into a Windows path.'),
          ty("wslpath -u 'C:\\Users'", '`-u` bir Windows yolunu Linux yoluna çevirir. Ters eğik çizgi (`\\`) için tek tırnak kullan.', "`-u` changes a Windows path into a Linux path. Use single quotes for the backslash (`\\`)."),
          quiz(
            'WSL içinden Windows Not Defteri\'ni nasıl açarsın?',
            'How do you open Windows Notepad from WSL?',
            [['`notepad`', '`notepad`'], ['`notepad.exe`', '`notepad.exe`'], ['`start notepad`', '`start notepad`']],
            1,
            'Doğru. WSL içinde Windows programlarının adına `.exe` eklenir.',
            'Correct. In WSL, you add `.exe` to the names of Windows programs.',
          ),
        ],
      },
    ],
  },
];

// ============================================================ Git Bash
export const GITBASH: Module[] = [
  {
    id: 'g0',
    title: t("Git Bash'e giriş", 'Getting started with Git Bash'),
    lessons: [
      {
        id: 'g0.l1',
        title: t('Git Bash nedir?', 'What is Git Bash?'),
        steps: [
          ex(
            "**Git Bash**, Windows için Git (Git for Windows) ile gelir. İçinde **bash** ve sık kullanılan Linux komutları (`ls`, `cat`, `grep`...) vardır. Bu araçlar **MSYS2** projesinden gelir.\n\nPencere **MinTTY** adlı bir terminaldir.\n\nİstem iki satırdır:\n\n- `{user}@{host}`: kullanıcı ve bilgisayar\n- `UCRT64`: MSYS2 ortamının adı\n- `~`: bulunduğun klasör\n- İkinci satırda `$`",
            "**Git Bash** comes with Git for Windows. It contains **bash** and frequently used Linux commands (`ls`, `cat`, `grep`...). These tools come from the **MSYS2** project.\n\nThe window is a terminal with the name **MinTTY**.\n\nThe prompt has two lines:\n\n- `{user}@{host}`: user and computer\n- `UCRT64`: the name of the MSYS2 environment\n- `~`: the folder you are in\n- `$` on the second line",
          ),
          ty('pwd', 'Bulunduğun klasörü yaz. Windows ev klasörün `/c/Users/{user}` olarak görünür.', 'Print the folder you are in. Your Windows home folder shows as `/c/Users/{user}`.'),
          ty('pwd -W', '`-W` aynı yolu Windows biçiminde yazar.', '`-W` writes the same path in the Windows form.'),
          ty('uname', 'Sistemin adını gör. Linux değil, `MINGW64_NT` yazar.', 'See the name of the system. It is not Linux; it writes `MINGW64_NT`.'),
          quiz(
            'Git Bash\'te `C:\\Users` klasörünün yolu nedir?',
            'In Git Bash, what is the path of the folder `C:\\Users`?',
            [['`/mnt/c/Users`', '`/mnt/c/Users`'], ['`/c/Users`', '`/c/Users`'], ['`C:/Users` yalnız', 'Only `C:/Users`']],
            1,
            'Doğru. Git Bash sürücüleri `/c`, `/d` gibi klasörlerle gösterir. `/mnt/c` biçimi WSL içindir.',
            'Correct. Git Bash shows drives as folders like `/c` and `/d`. The form `/mnt/c` is for WSL.',
          ),
        ],
      },
      {
        id: 'g0.l2',
        title: t('Sürücüler ve Windows programları', 'Drives and Windows programs'),
        steps: [
          ty('cd /c', 'C: sürücüsünün köküne git.', 'Go to the root of the C: drive.'),
          ty('ls', 'İçeriği listele. Adında boşluk olan klasörler tırnak içinde görünür.', 'List the content. Folders with a space in their name show in quotes.'),
          ty('cd C:/Users', 'Git Bash Windows yollarını da kabul eder. Ters eğik çizgi yerine `/` kullan.', 'Git Bash also accepts Windows paths. Use `/` instead of the backslash.'),
          ty('pwd', 'Yol yine `/c/...` biçiminde görünür.', 'The path shows in the `/c/...` form again.'),
          ty('cd ~', 'Ev klasörüne dön.', 'Go back to the home folder.'),
          ex(
            "Git Bash'te Windows programlarını `.exe` olmadan da çalıştırabilirsin: `notepad`, `explorer .`\n\ncmd komutu çalıştırmak için `cmd //c` yaz. Tek `/c` yazarsan Git Bash onu `C:/` yoluna çevirir. Bu yüzden eğik çizgiyi iki kez yaz.",
            'In Git Bash you can run Windows programs without `.exe` too: `notepad`, `explorer .`\n\nTo run a cmd command, write `cmd //c`. If you write one `/c`, Git Bash changes it into the path `C:/`. Thus write the slash two times.',
          ),
          ty('cmd //c ver', 'Windows sürümünü cmd ile yaz.', 'Print the Windows version with cmd.'),
          ty('ls -l', 'Uzun listede grup sütununda `197121` gibi bir sayı görünür. Bu, Windows grubunun numarasıdır.', 'In the long list, a number such as `197121` shows in the group column. This is the number of the Windows group.'),
          task(
            '`C:\\Users\\{user}\\Documents` klasörüne git.',
            'Go to the folder `C:\\Users\\{user}\\Documents`.',
            (c) => c.cwd === `${c.home}/Documents`,
            [
              ['`/c/Users/...` biçimini kullan veya `~` ile başla.', 'Use the `/c/Users/...` form, or start with `~`.'],
              ['`cd ~/Documents`', '`cd ~/Documents`'],
            ],
            'cd ~/Documents',
          ),
          quiz(
            "Git Bash'te C: sürücüsünün kökü hangi yoldur?",
            "In Git Bash, which path is the root of the C: drive?",
            [["`/mnt/c`", "`/mnt/c`"], ["`C:\\`", "`C:\\`"], ["`/c`", "`/c`"]],
            2,
            "Git Bash sürücüleri `/c`, `/d` olarak gösterir. `/mnt/c` WSL biçimidir.",
            "Git Bash shows drives as `/c`, `/d`. `/mnt/c` is the WSL form.",
          ),
        ],
      },
    ],
  },
  {
    id: 'g1',
    title: t('git ile ilk depo', 'A first repository with git'),
    lessons: [
      {
        id: 'g1.l1',
        title: t('Kimliğini ayarla', 'Set your identity'),
        steps: [
          ex(
            '**git** bir **sürüm denetim** programıdır. Dosyalardaki değişiklikleri kaydeder. Her kayda **commit** denir.\n\nHer commit, yazarın adını ve e-postasını taşır. İlk iş olarak bunları ayarla.',
            '**git** is a **version control** program. It records the changes in files. Each record is called a **commit**.\n\nEach commit carries the name and the e-mail of its author. First, set these.',
          ),
          ty('git --version', 'git sürümünü gör.', 'See the git version.'),
          ty('git config --global user.name "{user}"', 'Adını ayarla. `--global` ayarı bütün depolar için yapar.', 'Set your name. `--global` makes the setting for all repositories.'),
          task(
            'E-posta adresini `{user}@example.com` olarak ayarla.',
            'Set your e-mail address to `{user}@example.com`.',
            (c) => /email\s*=\s*\S+@\S+/.test(c.read('.gitconfig') ?? ''),
            [
              ['Ad için kullandığın komutu `user.email` ile kullan.', 'Use the command for the name with `user.email`.'],
              ['`git config --global user.email "{user}@example.com"`', '`git config --global user.email "{user}@example.com"`'],
            ],
            'git config --global user.email "{user}@example.com"',
          ),
          ty('git config --global --list', 'Ayarları listele.', 'List the settings.'),
          quiz(
            "`git config --global user.name` ayarı nerede geçerlidir?",
            "Where is the setting `git config --global user.name` valid?",
            [["Bu kullanıcının bütün depolarında", "In all repositories of this user"], ["Yalnız bu depoda", "Only in this repository"], ["Bilgisayardaki bütün kullanıcılarda", "For all users of the computer"]],
            0,
            "`--global` senin kullanıcı ayarındır. Yalnız bir depo için `--global` olmadan yaz.",
            "`--global` is your user setting. For one repository only, write it without `--global`.",
          ),
        ],
      },
      {
        id: 'g1.l2',
        title: t('init, add, commit', 'init, add, commit'),
        setup: (fs, home) => {
          // the identity from the previous lesson
          const user = home.slice(home.lastIndexOf('/') + 1);
          fs.writeFile(`${home}/.gitconfig`, `[user]\n\tname = ${user}\n\temail = ${user}@example.com\n`);
        },
        steps: [
          ty('mkdir proje', 'Bir proje klasörü yap.', 'Make a project folder.'),
          ty('cd proje', 'Klasöre gir.', 'Go into the folder.'),
          ty('git init', '`git init` bu klasörü bir **depo** (repository) yapar. git, verilerini `.git` klasörüne yazar.', '`git init` makes this folder a **repository**. git writes its data into the folder `.git`.'),
          ex(
            'İstemin sonunda şimdi `(main)` görünür. Bu, şu anki **dalın** (branch) adıdır. Git Bash bunu her istemde gösterir.',
            'Now `(main)` shows at the end of the prompt. This is the name of the current **branch**. Git Bash shows it in each prompt.',
          ),
          ty('echo "Merhaba" > notlar.txt', 'Bir dosya yap.', 'Make a file.'),
          ty('git status', '`git status` deponun durumunu yazar. Yeni dosya **izlenmeyen** (untracked) olarak kırmızı görünür.', '`git status` writes the state of the repository. The new file shows in red as **untracked**.'),
          ty('git add notlar.txt', '`git add` dosyayı bir sonraki commit için **hazırlar** (stage). Windows\'ta satır sonu (LF, CRLF) uyarısı görünebilir.', '`git add` **stages** the file for the next commit. On Windows, a line-end (LF, CRLF) warning can show.'),
          ty('git status', 'Dosya şimdi yeşil görünür: commit için hazır.', 'The file now shows in green: ready for the commit.'),
          ty('git commit -m "İlk not"', '`git commit -m` hazırlanan değişiklikleri bir mesajla kaydeder.', '`git commit -m` records the staged changes with a message.'),
          ty('git log --oneline', 'Commit geçmişini kısa biçimde gör.', 'See the commit history in the short form.'),
          quiz(
            'Bir dosyayı commit\'e eklemeden önce hangi komutu çalıştırırsın?',
            'Which command do you run before you add a file to a commit?',
            [['`git init`', '`git init`'], ['`git add`', '`git add`'], ['`git log`', '`git log`']],
            1,
            'Doğru. `git add` dosyayı hazırlar. Sonra `git commit` onu kaydeder.',
            'Correct. `git add` stages the file. Then `git commit` records it.',
          ),
        ],
      },
    ],
  },
  {
    id: 'g2',
    title: t('Değişiklikler ve dallar', 'Changes and branches'),
    lessons: [
      {
        id: 'g2.l1',
        title: t('Değişikliği görme: diff', 'Seeing a change: diff'),
        setup: (fs, home) => repoWithOneCommit(fs, home),
        cwd: 'proje',
        steps: [
          ty('echo "Ekmek al" >> notlar.txt', 'Dosyaya bir satır ekle.', 'Add a line to the file.'),
          ty('git status', 'Dosya **değiştirildi** (modified) olarak kırmızı görünür.', 'The file shows in red as **modified**.'),
          ty('git diff', '`git diff` değişen satırları gösterir. `+` eklenen satırdır, `-` silinen satırdır.', '`git diff` shows the changed lines. `+` is an added line, `-` is a deleted line.'),
          ty('git commit -am "Alışveriş notu"', '`-a` izlenen ve değişen dosyaları hazırlar. `-m` mesajı verir. İkisi birlikte `-am` olur.', '`-a` stages the tracked files that changed. `-m` gives the message. Together they become `-am`.'),
          ty('git log', 'Tam geçmişi gör: commit numarası (hash), yazar, tarih ve mesaj.', 'See the full history: the commit number (hash), author, date and message.'),
          quiz(
            "`git diff` çıktısında `+` ile başlayan satır nedir?",
            "In the output of `git diff`, what is a line that starts with `+`?",
            [["Silinen satır", "A deleted line"], ["Eklenen satır", "An added line"], ["Bir yorum", "A comment"]],
            1,
            "`+` eklenen, `-` silinen satırdır.",
            "`+` is an added line, `-` a deleted line.",
          ),
        ],
      },
      {
        id: 'g2.l2',
        title: t('Dallar', 'Branches'),
        setup: (fs, home) => repoWithOneCommit(fs, home),
        cwd: 'proje',
        steps: [
          ex(
            'Bir **dal** (branch), ayrı bir çalışma hattıdır. Ana dalı bozmadan yeni bir şey denersin.',
            'A **branch** is a separate line of work. You try a new thing without a change to the main branch.',
          ),
          ty('git switch -c deneme', '`git switch -c` yeni bir dal yapar ve ona geçer. İstemde `(deneme)` görünür.', '`git switch -c` makes a new branch and goes to it. `(deneme)` shows in the prompt.'),
          ty('echo "Yeni fikir" > fikir.txt', 'Bu dalda bir dosya yap.', 'Make a file on this branch.'),
          ty('git add fikir.txt', 'Dosyayı hazırla.', 'Stage the file.'),
          ty('git commit -m "Fikir eklendi"', 'Kaydet.', 'Record it.'),
          ty('git switch main', 'Ana dala dön. `fikir.txt` bu dalda yoktur.', 'Go back to the main branch. `fikir.txt` is not on this branch.'),
          ty('ls', 'Klasörü listele ve `fikir.txt` dosyasının olmadığını gör.', 'List the folder and see that `fikir.txt` is not there.'),
          ty('git branch', '`git branch` dalları listeler. `*` şu anki daldır.', '`git branch` lists the branches. `*` is the current branch.'),
          task(
            '`deneme` dalına geri geç.',
            'Go back to the branch `deneme`.',
            (c) => ok(c) && /deneme/.test(c.runs.map((r) => r.line).join('\n')) && /"branch":"deneme"/.test(c.read('proje/.git/index') ?? ''),
            [
              ['`git switch` kullan.', 'Use `git switch`.'],
              ['`git switch deneme`', '`git switch deneme`'],
            ],
            'git switch deneme',
          ),
          quiz(
            '`git switch -c yeni` ne yapar?',
            'What does `git switch -c yeni` do?',
            [['`yeni` adında bir dal yapar ve ona geçer', 'It makes a branch with the name `yeni` and goes to it'], ['`yeni` dalını siler', 'It deletes the branch `yeni`'], ['Bir commit yapar', 'It makes a commit']],
            0,
            'Doğru. `-c` (create) yeni dalı yapar.',
            'Correct. `-c` (create) makes the new branch.',
          ),
        ],
      },
    ],
  },
];


// practice lessons: a real job with known commands, hints after some tries
GITBASH.find((m) => m.id === 'g0')!.lessons.push(downloadsPractice('g0.c1', { shell: 'Git Bash', look: 'ls -R ~/indirilenler', wild: WILD_SHELL }));
GITBASH.find((m) => m.id === 'g2')!.lessons.push(logsPractice('g2.c1', posixLogKit('Git Bash')));
