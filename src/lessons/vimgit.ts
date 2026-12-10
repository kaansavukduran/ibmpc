// The vi/vim editor, git and the network: ping, curl, wget (Linux and macOS paths).
import type { Module, Step, CheckCtx } from './types';
import type { T } from '../i18n';
import type { VFS } from '../shell/vfs';

const t = (tr: string, en: string): T => ({ tr, en });
const ex = (tr: string, en: string): Step => ({ kind: 'explain', text: t(tr, en) });
const ty = (cmd: string, tr: string, en: string, accept?: string[]): Step => ({ kind: 'type', cmd, text: t(tr, en), accept });
const key = (k: string | string[], label: string, tr: string, en: string): Step => ({ kind: 'key', key: k, label, text: t(tr, en) });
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
const ok = (c: CheckCtx) => c.runs.length > 0 && c.runs.every((r) => r.code === 0);
const userOf = (home: string) => home.slice(home.lastIndexOf('/') + 1);
const identity = (fs: VFS, home: string) => {
  const u = userOf(home);
  fs.writeFile(`${home}/.gitconfig`, `[user]\n\tname = ${u}\n\temail = ${u}@example.com\n[init]\n\tdefaultBranch = main\n`);
};
/** a git repository "proje" with one commit (the data format of the simulated git) */
function repo(fs: VFS, home: string) {
  const u = userOf(home);
  identity(fs, home);
  fs.mkdir(`${home}/proje/.git/refs/heads`, true);
  fs.writeFile(`${home}/proje/notlar.txt`, 'Merhaba\n');
  fs.writeFile(`${home}/proje/.git/HEAD`, 'ref: refs/heads/main\n');
  const c = { hash: 'a3f9c2e1b7d04f5a8c6e9b2d1f0a7c3e5b8d4f6a', parent: null, msg: 'İlk not', author: u, email: `${u}@example.com`, time: Date.now() - 3600e3, tree: { 'notlar.txt': 'Merhaba\n' } };
  fs.writeFile(`${home}/proje/.git/index`, JSON.stringify({ branch: 'main', index: { 'notlar.txt': 'Merhaba\n' }, commits: [c], refs: { main: c.hash } }));
}

export const VIMGIT: Module[] = [
  {
    id: 'm20',
    title: t('vi ve vim düzenleyicisi', 'The vi and vim editor'),
    lessons: [
      {
        id: 'm20.l1',
        title: t('Kipler: yaz, kaydet, çık', 'Modes: type, save, quit'),
        steps: [
          ex(
            "**vi** hemen her Unix sisteminde bulunan bir metin düzenleyicisidir. **vim** (Vi IMproved), vi'nin gelişmiş sürümüdür. {{Ubuntu `vi` komutuyla küçük bir vim (vim-tiny) açar.|macOS'ta `vi` ve `vim` aynı programı açar.}}\n\nvi **kip** (mode) ile çalışır:\n\n- **Normal kip**: açılışta buradasın. Tuşlar komuttur. Örnek: `x` bir harf siler.\n- **Ekleme kipi** (insert): `i` ile girersin. Tuşlar metin yazar.\n- **Komut satırı**: `:` ile girersin. Örnek: `:wq` kaydeder ve çıkar.\n\n**Esc** her zaman normal kipe döner.",
            "**vi** is a text editor that is on almost every Unix system. **vim** (Vi IMproved) is the improved version of vi. {{Ubuntu opens a small vim (vim-tiny) with the `vi` command.|On macOS, `vi` and `vim` open the same program.}}\n\nvi works with **modes**:\n\n- **Normal mode**: you are here at the start. Keys are commands. Example: `x` deletes a letter.\n- **Insert mode**: you go in with `i`. Keys type text.\n- **Command line**: you go in with `:`. Example: `:wq` saves and quits.\n\n**Esc** always goes back to normal mode.",
          ),
          ty('vi not.txt', 'Yeni bir dosyayı vi ile aç. Boş satırlarda `~` görünür.', 'Open a new file with vi. `~` shows on the empty lines.'),
          key('vim-insert', 'i', '**i** tuşuna bas. Alt satırda `-- INSERT --` görünür. Sonra bir satır yaz (örnek: Merhaba).', 'Press **i**. `-- INSERT --` shows on the bottom line. Then type a line (for example: Hello).'),
          key('vim-esc', 'Esc', 'Normal kipe dönmek için **Esc** tuşuna bas. `-- INSERT --` yazısı kaybolur.', 'Press **Esc** to go back to normal mode. The text `-- INSERT --` goes away.'),
          key(['vim :wq', 'vim :x'], ':wq', 'Şimdi `:wq` yaz ve **Enter** tuşuna bas. `w` kaydeder (write), `q` çıkar (quit).', 'Now type `:wq` and press **Enter**. `w` saves (write), `q` quits.'),
          ty('cat not.txt', 'Dosyanın içeriğini gör.', 'See the content of the file.'),
          quiz(
            'vi açıldığında `dd` yazarsan ne olur?',
            'What happens when you type `dd` after vi opens?',
            [['Metne "dd" yazılır', '"dd" is typed into the text'], ['Satır silinir, çünkü vi normal kipte açılır', 'The line is deleted, because vi opens in normal mode'], ['vi kapanır', 'vi closes']],
            1,
            'Doğru. vi normal kipte açılır. Bu kipte `dd` bir komuttur: satırı siler. Metin yazmak için önce `i` tuşuna bas.',
            'Correct. vi opens in normal mode. In this mode `dd` is a command: it deletes the line. To type text, press `i` first.',
          ),
        ],
      },
      {
        id: 'm20.l2',
        title: t('Silme, geri alma, kaydetmeden çıkma', 'Delete, undo, quit without saving'),
        setup: (fs, home) => fs.writeFile(`${home}/liste.txt`, 'elma\narmut\nkiraz\n'),
        steps: [
          ex(
            'Normal kipte sık kullanılan tuşlar:\n\n- `h` `j` `k` `l`: sol, aşağı, yukarı, sağ (ok tuşları da çalışır)\n- `x`: imlecin altındaki harfi siler\n- `dd`: satırı siler, `p`: silinen satırı yapıştırır\n- `u`: son değişikliği geri alır\n- `/kelime`: metinde arar, `n`: sonraki sonuca gider\n- `gg`: ilk satır, `G`: son satır',
            'Frequently used keys in normal mode:\n\n- `h` `j` `k` `l`: left, down, up, right (the arrow keys work too)\n- `x`: deletes the letter under the cursor\n- `dd`: deletes the line, `p`: pastes the deleted line\n- `u`: undoes the last change\n- `/word`: searches the text, `n`: goes to the next result\n- `gg`: first line, `G`: last line',
          ),
          ty('vi liste.txt', 'Dosyayı aç. Alt satır dosyanın satır ve bayt sayısını gösterir.', 'Open the file. The bottom line shows the line and byte count of the file.'),
          key('vim-dd', 'j, dd', '**j** ile bir satır aşağı in. Sonra **dd** yaz: `armut` satırı silinir.', 'Go one line down with **j**. Then type **dd**: the line `armut` is deleted.'),
          key('vim-undo', 'u', '**u** tuşuna bas. Silinen satır geri gelir.', 'Press **u**. The deleted line comes back.'),
          ex(
            'Şimdi `:q` yazarsan vim çıkmaz. Şu hatayı yazar: `E37: No write since last change (add ! to override)`. Yani: değişiklik kaydedilmedi. `!` işareti "yine de çık" demektir.',
            'If you type `:q` now, vim does not quit. It writes this error: `E37: No write since last change (add ! to override)`. That is: the change is not saved. The `!` sign means "quit anyway".',
          ),
          key('vim :q!', ':q!', '`:q!` yaz ve **Enter** tuşuna bas. vim değişiklikleri kaydetmeden çıkar.', 'Type `:q!` and press **Enter**. vim quits without saving the changes.'),
          ty('cat liste.txt', 'Dosya değişmedi.', 'The file did not change.'),
          quiz(
            'vim içinde kaldın ve çıkmak istiyorsun. Değişiklikleri istemiyorsun. Ne yazarsın?',
            'You are in vim and you want to leave. You do not want the changes. What do you type?',
            [['`Esc`, sonra `:q!`', '`Esc`, then `:q!`'], ['`Ctrl+X`', '`Ctrl+X`'], ['`exit`', '`exit`']],
            0,
            'Doğru. `Esc` normal kipe döner. `:q!` kaydetmeden çıkar. `Ctrl+X` nano içindir.',
            'Correct. `Esc` goes back to normal mode. `:q!` quits without saving. `Ctrl+X` is for nano.',
          ),
        ],
      },
    ],
  },
  {
    id: 'm21',
    title: t('git ile sürüm kontrolü', 'Version control with git'),
    lessons: [
      {
        id: 'm21.l1',
        title: t('Kimlik ve ilk depo', 'Identity and a first repository'),
        steps: [
          ex(
            "**git** bir **sürüm kontrol** programıdır. Dosyalardaki değişiklikleri kaydeder. Her kayda **commit** denir.\n\n{{Ubuntu'da git yoksa `sudo apt install git` ile kurulur. Bu terminalde git kuruludur.|macOS'ta git, Xcode Command Line Tools ile gelir. İlk `git` komutu kurulumu sorabilir. Bu terminalde git kuruludur.}}",
            "**git** is a **version control** program. It records the changes in files. Each record is called a **commit**.\n\n{{If Ubuntu has no git, install it with `sudo apt install git`. In this terminal, git is installed.|On macOS, git comes with the Xcode Command Line Tools. The first `git` command can ask to install them. In this terminal, git is installed.}}",
          ),
          ty('git --version', 'git sürümünü gör.', 'See the git version.'),
          ty('git config --global user.name "{user}"', 'Adını ayarla. Her commit yazarın adını taşır. `--global` ayarı bütün depolar için yapar.', 'Set your name. Each commit carries the name of its author. `--global` makes the setting for all repositories.'),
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
          ty('git config --global init.defaultBranch main', 'Yeni depoların ana dalının adını `main` yap. Bu ayar yoksa git `master` adını kullanır ve bir uyarı (hint) yazar.', 'Make `main` the name of the main branch of new repositories. Without this setting, git uses the name `master` and writes a warning (hint).'),
          ty('mkdir proje', 'Bir proje klasörü yap.', 'Make a project folder.'),
          ty('cd proje', 'Klasöre gir.', 'Go into the folder.'),
          ty('git init', '`git init` bu klasörü bir **depo** (repository) yapar. git, verilerini `.git` klasörüne yazar.', '`git init` makes this folder a **repository**. git writes its data into the folder `.git`.'),
          ty('echo "Merhaba" > notlar.txt', 'Bir dosya yap.', 'Make a file.'),
          ty('git status', '`git status` deponun durumunu yazar. Yeni dosya **izlenmeyen** (untracked) olarak kırmızı görünür.', '`git status` writes the state of the repository. The new file shows in red as **untracked**.'),
          ty('git add notlar.txt', '`git add` dosyayı bir sonraki commit için **hazırlar** (stage).', '`git add` **stages** the file for the next commit.'),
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
      {
        id: 'm21.l2',
        title: t('diff ve dallar', 'diff and branches'),
        setup: (fs, home) => repo(fs, home),
        cwd: 'proje',
        steps: [
          ty('echo "Ekmek al" >> notlar.txt', 'Dosyaya bir satır ekle.', 'Add a line to the file.'),
          ty('git diff', '`git diff` değişen satırları gösterir. `+` eklenen satırdır, `-` silinen satırdır.', '`git diff` shows the changed lines. `+` is an added line, `-` is a deleted line.'),
          ty('git commit -am "Alışveriş notu"', '`-a` izlenen ve değişen dosyaları hazırlar. `-m` mesajı verir. İkisi birlikte `-am` olur.', '`-a` stages the tracked files that changed. `-m` gives the message. Together they become `-am`.'),
          ex(
            'Bir **dal** (branch), ayrı bir çalışma hattıdır. Ana dalı değiştirmeden yeni bir şey denersin.',
            'A **branch** is a separate line of work. You try a new thing without a change to the main branch.',
          ),
          ty('git switch -c deneme', '`git switch -c` yeni bir dal yapar ve ona geçer.', '`git switch -c` makes a new branch and goes to it.'),
          ty('echo "Yeni fikir" > fikir.txt', 'Bu dalda bir dosya yap.', 'Make a file on this branch.'),
          ty('git add fikir.txt', 'Dosyayı hazırla.', 'Stage the file.'),
          ty('git commit -m "Fikir eklendi"', 'Kaydet.', 'Record it.'),
          ty('git switch main', 'Ana dala dön. `fikir.txt` bu dalda yoktur.', 'Go back to the main branch. `fikir.txt` is not on this branch.'),
          ty('git branch', '`git branch` dalları listeler. `*` şu anki daldır.', '`git branch` lists the branches. `*` is the current branch.'),
          task(
            '`deneme` dalına geri geç.',
            'Go back to the branch `deneme`.',
            (c) => ok(c) && /"branch":"deneme"/.test(c.read('proje/.git/index') ?? ''),
            [
              ['`git switch` kullan.', 'Use `git switch`.'],
              ['`git switch deneme`', '`git switch deneme`'],
            ],
            'git switch deneme',
          ),
          quiz(
            "`git switch -c deneme` ne yapar?",
            "What does `git switch -c deneme` do?",
            [["`deneme` dalını siler", "It deletes the branch `deneme`"], ["`deneme` adlı yeni bir dal oluşturur ve ona geçer", "It makes a new branch named `deneme` and goes to it"], ["Değişiklikleri kaydeder", "It records the changes"]],
            1,
            "`-c` (create) yeni dal oluşturur. Dalları `git branch` listeler.",
            "`-c` (create) makes a new branch. `git branch` lists the branches.",
          ),
        ],
      },
    ],
  },
  {
    id: 'm22',
    title: t('Ağ: ping, curl, wget', 'Network: ping, curl, wget'),
    lessons: [
      {
        id: 'm22.l1',
        title: t('ping ve curl', 'ping and curl'),
        steps: [
          ex(
            'Bu derste `site.example` adlı örnek bir web sunucusu kullanırsın. `.example` adları örnekler için ayrılmıştır. Komutlar gerçek internete gitmez.\n\n- `ping`: bir bilgisayar cevap veriyor mu?\n- `curl`: bir adresin (URL) içeriğini getirir.\n- `wget`: bir adresteki dosyayı indirir.',
            'In this lesson you use an example web server with the name `site.example`. The `.example` names are reserved for examples. The commands do not go to the real internet.\n\n- `ping`: does a computer answer?\n- `curl`: gets the content of an address (URL).\n- `wget`: downloads the file at an address.',
          ),
          ty('ping -c 3 site.example', '`-c 3` üç paket gönderir ve durur. `time=` her cevabın kaç milisaniye sürdüğünü gösterir.', '`-c 3` sends three packets and stops. `time=` shows how many milliseconds each answer took.'),
          ty('curl https://site.example/merhaba.txt', '`curl` sayfanın içeriğini ekrana yazar.', '`curl` writes the content of the page on the screen.'),
          ty('curl -I https://site.example/', '`-I` yalnız **başlıkları** (headers) getirir. `200` "tamam" demektir. `content-type` içeriğin türüdür.', '`-I` gets only the **headers**. `200` means "OK". `content-type` is the type of the content.'),
          ty('curl -L http://site.example/merhaba.txt', '`http` adresi `https` adresine **yönlendirir** (301). `-L` yönlendirmeyi izler.', 'The `http` address **redirects** (301) to the `https` address. `-L` follows the redirect.'),
          ty('curl -o hava.json https://site.example/hava.json', '`-o dosya` içeriği bir dosyaya yazar. curl ilerleme tablosunu gösterir.', '`-o file` writes the content into a file. curl shows the progress table.'),
          ty('cat hava.json', 'İndirilen dosyayı oku. Bu bir **JSON** verisidir.', 'Read the downloaded file. This is **JSON** data.'),
          ty('curl -s https://site.example/hava.json | grep derece', '`-s` (silent) ilerleme tablosunu gizler. Çıktıyı borudan başka bir komuta gönderebilirsin.', '`-s` (silent) hides the progress table. You can send the output through a pipe to another command.'),
          task(
            '`https://site.example/dosya.txt` adresini aynı adla (`dosya.txt`) indir.',
            'Download `https://site.example/dosya.txt` with the same name (`dosya.txt`).',
            (c) => /indirildi/.test(c.read('dosya.txt') ?? ''),
            [
              ['Büyük `-O`, sunucudaki dosya adını kullanır.', 'The capital `-O` uses the file name on the server.'],
              ['`curl -O https://site.example/dosya.txt`', '`curl -O https://site.example/dosya.txt`'],
            ],
            'curl -O https://site.example/dosya.txt',
          ),
          quiz(
            '`curl https://yok.example` şunu yazar: `curl: (6) Could not resolve host`. Bu ne demektir?',
            '`curl https://yok.example` writes: `curl: (6) Could not resolve host`. What does this mean?',
            [['Sayfa bulunamadı (404)', 'The page was not found (404)'], ['Ad bir IP adresine çevrilemedi: böyle bir sunucu yok', 'The name could not be changed into an IP address: there is no such server'], ['İnternet çok yavaş', 'The internet is too slow']],
            1,
            'Doğru. `resolve` adı IP adresine çevirmek demektir (DNS: alan adı sistemi). 404 ise sunucu var ama sayfa yok demektir.',
            'Correct. `resolve` means to change the name into an IP address (DNS: Domain Name System). 404 means that the server is there but the page is not.',
          ),
        ],
      },
      {
        id: 'm22.l2',
        title: t('wget ile indirmek', 'Downloading with wget'),
        only: 'linux',
        steps: [
          ex(
            '`wget` dosyayı indirir ve sunucudaki adla kaydeder. Her adımı yazar: ad çözme, bağlantı, cevap, boyut ve ilerleme çubuğu.\n\nmacOS\'ta `wget` yoktur. Orada `curl -O` kullanılır.',
            '`wget` downloads the file and saves it with the name on the server. It writes each step: name resolution, connection, answer, size and the progress bar.\n\nmacOS has no `wget`. There, `curl -O` is used.',
          ),
          ty('wget https://site.example/dosya.txt', 'Dosyayı indir.', 'Download the file.'),
          ty('wget https://site.example/dosya.txt', 'Aynı dosyayı yine indir. wget eski dosyayı silmez. Yeni dosyanın adı `dosya.txt.1` olur.', 'Download the same file again. wget does not delete the old file. The name of the new file is `dosya.txt.1`.'),
          ty('ls', 'İki dosyayı gör.', 'See the two files.'),
          ty('wget -O sayfa.html https://site.example/', '`-O ad` dosyayı istediğin adla kaydeder.', '`-O name` saves the file with the name you want.'),
          quiz(
            '`wget` bir dosyayı indirirken `ERROR 404: Not Found.` yazdı. Ne oldu?',
            '`wget` wrote `ERROR 404: Not Found.` while it downloaded a file. What happened?',
            [['Sunucu var, ama bu adreste dosya yok', 'The server is there, but there is no file at this address'], ['İnternet bağlantısı yok', 'There is no internet connection'], ['Disk dolu', 'The disk is full']],
            0,
            'Doğru. 404 bir HTTP durum kodudur: istenen sayfa sunucuda yok.',
            'Correct. 404 is an HTTP status code: the requested page is not on the server.',
          ),
        ],
      },
    ],
  },
];
