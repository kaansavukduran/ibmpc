// Comparing shells: bash, zsh, fish, PowerShell, cmd (Linux and macOS paths).
import type { Module, Step } from './types';
import type { T } from '../i18n';

const t = (tr: string, en: string): T => ({ tr, en });
const ex = (tr: string, en: string): Step => ({ kind: 'explain', text: t(tr, en) });
const ty = (cmd: string, tr: string, en: string, accept?: string[]): Step => ({ kind: 'type', cmd, text: t(tr, en), accept });
const quiz = (tr: string, en: string, options: [string, string][], answer: number, exTr: string, exEn: string): Step => ({
  kind: 'quiz',
  text: t(tr, en),
  options: options.map(([a, b]) => t(a, b)),
  answer,
  explain: t(exTr, exEn),
});

export const COMPARE: Module[] = [
  {
    id: 'm23',
    title: t('Kabukları karşılaştırma', 'Comparing shells'),
    lessons: [
      {
        id: 'm23.l1',
        title: t('Hangi kabuk, ne zaman?', 'Which shell, and when?'),
        steps: [
          ex(
            '**Kabuk** (shell), yazdığın komutu okuyan ve çalıştıran programdır. Terminal yalnız penceredir. Aynı terminalde farklı kabuklar çalışabilir.\n\n| Kabuk | Nerede varsayılan | Öne çıkan özellik |\n|---|---|---|\n| bash | Ubuntu, Fedora, Arch, WSL, Git Bash | En yaygın betik (script) dili |\n| zsh | macOS (10.15 ve sonrası) | bash ile çok benzer, güçlü tamamlama |\n| fish | Hiçbir sistemde varsayılan değil | Gri öneriler, renkler, kolay sözdizimi |\n| PowerShell | Windows | Metin yerine **nesne** taşır |\n| cmd | Windows (eski) | Eski `.bat` dosyaları |\n| sh (dash, ash) | Debian betikleri, Alpine | Küçük ve hızlı, POSIX kurallarına uyar |',
            'The **shell** is the program that reads and runs the command you type. The terminal is only the window. Different shells can run in the same terminal.\n\n| Shell | Default where | Main feature |\n|---|---|---|\n| bash | Ubuntu, Fedora, Arch, WSL, Git Bash | The most widespread script language |\n| zsh | macOS (10.15 and later) | Very similar to bash, strong completion |\n| fish | Not the default on any system | Grey suggestions, colours, easy syntax |\n| PowerShell | Windows | Carries **objects** instead of text |\n| cmd | Windows (old) | Old `.bat` files |\n| sh (dash, ash) | Debian scripts, Alpine | Small and fast, follows the POSIX rules |',
          ),
          ty('echo $SHELL', '`$SHELL` senin **giriş kabuğunu** (login shell) gösterir.', '`$SHELL` shows your **login shell**.'),
          ty('cat /etc/shells', 'Bu bilgisayarda kullanılabilen kabukları listele.', 'List the shells that you can use on this computer.'),
          ex(
            'Kabuğu değiştirmek için iki yol vardır:\n\n- Yalnız bir kez denemek: kabuğun adını yaz (örnek: `fish`). Çıkmak için `exit` yaz.\n- Kalıcı olarak değiştirmek: `chsh -s /usr/bin/fish`. Değişiklik bir sonraki girişte başlar.\n\nÖnce kabuğu kur. Örnek: {{`sudo apt install fish`|`brew install fish`}}.',
            'There are two ways to change the shell:\n\n- To try it only one time: type the name of the shell (example: `fish`). To leave, type `exit`.\n- To change it permanently: `chsh -s /usr/bin/fish`. The change starts at the next login.\n\nInstall the shell first. Example: {{`sudo apt install fish`|`brew install fish`}}.',
          ),
          quiz(
            'Terminal ile kabuk arasındaki fark nedir?',
            'What is the difference between the terminal and the shell?',
            [['Fark yok, ikisi aynı programdır', 'There is no difference, they are the same program'], ['Terminal penceredir, kabuk komutları çalıştıran programdır', 'The terminal is the window, the shell is the program that runs the commands'], ['Kabuk yalnız Windows\'ta vardır', 'The shell is only on Windows']],
            1,
            'Doğru. Örnek: Windows Terminal içinde PowerShell, cmd veya WSL bash çalışabilir.',
            'Correct. Example: PowerShell, cmd or WSL bash can run inside Windows Terminal.',
          ),
        ],
      },
      {
        id: 'm23.l2',
        title: t('Aynı iş, farklı yazım', 'The same task, different syntax'),
        steps: [
          ex(
            'Aynı iş, Unix kabuklarında:\n\n| İş | bash ve zsh | fish |\n|---|---|---|\n| Değişken | `x=5` | `set x 5` |\n| Ortam değişkeni | `export A=1` | `set -gx A 1` |\n| Son çıkış kodu | `$?` | `$status` |\n| Dosya var mı? | `[ -f a.txt ]` | `test -f a.txt` |\n| Ayar dosyası | `~/.bashrc`, `~/.zshrc` | `~/.config/fish/config.fish` |\n\nAynı iş, Windows kabuklarında:\n\n| İş | PowerShell | cmd |\n|---|---|---|\n| Değişken | `$x = 5` | `set x=5` |\n| Değişkeni yaz | `$x` | `echo %x%` |\n| Ortam değişkeni | `$env:A = 1` | `set A=1` |\n| Son çıkış kodu | `$LASTEXITCODE` | `%ERRORLEVEL%` |\n| Dosya var mı? | `Test-Path a.txt` | `if exist a.txt` |\n| Dosyaları listele | `Get-ChildItem` | `dir` |',
            'The same task in the Unix shells:\n\n| Task | bash and zsh | fish |\n|---|---|---|\n| Variable | `x=5` | `set x 5` |\n| Environment variable | `export A=1` | `set -gx A 1` |\n| Last exit code | `$?` | `$status` |\n| Does a file exist? | `[ -f a.txt ]` | `test -f a.txt` |\n| Settings file | `~/.bashrc`, `~/.zshrc` | `~/.config/fish/config.fish` |\n\nThe same task in the Windows shells:\n\n| Task | PowerShell | cmd |\n|---|---|---|\n| Variable | `$x = 5` | `set x=5` |\n| Print the variable | `$x` | `echo %x%` |\n| Environment variable | `$env:A = 1` | `set A=1` |\n| Last exit code | `$LASTEXITCODE` | `%ERRORLEVEL%` |\n| Does a file exist? | `Test-Path a.txt` | `if exist a.txt` |\n| List the files | `Get-ChildItem` | `dir` |',
          ),
          ty('x=5; echo "x: $x"', 'bash ve zsh yazımını dene. `=` işaretinin iki yanında boşluk olmaz.', 'Try the bash and zsh syntax. There is no space on the two sides of `=`.'),
          ty('for f in elma armut; do echo "$f"; done', 'bash ve zsh döngüsü `do` ve `done` kullanır. fish `end` kullanır: `for f in elma armut; echo $f; end`', 'The bash and zsh loop uses `do` and `done`. fish uses `end`: `for f in elma armut; echo $f; end`'),
          ty('ls /yok; echo $?', 'Hata sonrası çıkış kodunu gör. 0 başarı demektir. fish\'te `$status` yazılır.', 'See the exit code after an error. 0 means success. In fish, you write `$status`.'),
          ex(
            'En büyük fark **borudadır** (pipe):\n\n- bash, zsh, fish ve cmd borudan **metin** gönderir. `grep`, `awk` metni satır satır işler.\n- PowerShell borudan **nesne** gönderir. Her nesnenin özellikleri (properties) vardır. Örnek: `Get-Process | Sort-Object CPU` sütunu metinden kesmeden sıralar.\n\nBetik yazarken: başka bilgisayarlarda da çalışacaksa `sh` veya `bash` seç. Windows yönetimi için PowerShell seç.',
            'The biggest difference is in the **pipe**:\n\n- bash, zsh, fish and cmd send **text** through the pipe. `grep` and `awk` process the text line by line.\n- PowerShell sends **objects** through the pipe. Each object has properties. Example: `Get-Process | Sort-Object CPU` sorts without cutting the column out of the text.\n\nWhen you write a script: if it must also run on other computers, choose `sh` or `bash`. For Windows administration, choose PowerShell.',
          ),
          quiz(
            'fish kabuğunda son komutun çıkış kodunu hangi değişken verir?',
            'In the fish shell, which variable gives the exit code of the last command?',
            [['`$?`', '`$?`'], ['`$status`', '`$status`'], ['`%ERRORLEVEL%`', '`%ERRORLEVEL%`']],
            1,
            'Doğru. fish `$status` kullanır. bash ve zsh `$?`, cmd `%ERRORLEVEL%` kullanır.',
            'Correct. fish uses `$status`. bash and zsh use `$?`, cmd uses `%ERRORLEVEL%`.',
          ),
          quiz(
            'PowerShell borusunun bash borusundan farkı nedir?',
            'What is the difference between the PowerShell pipe and the bash pipe?',
            [['PowerShell nesne taşır, bash metin taşır', 'PowerShell carries objects, bash carries text'], ['PowerShell boru kullanmaz', 'PowerShell does not use pipes'], ['Fark yoktur', 'There is no difference']],
            0,
            'Doğru. Bu yüzden PowerShell\'de sütun kesmek için `awk` gerekmez. Özelliğin adını yazarsın.',
            'Correct. Thus in PowerShell you do not need `awk` to cut a column. You write the name of the property.',
          ),
        ],
      },
    ],
  },
];
