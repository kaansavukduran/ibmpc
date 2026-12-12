// Remote work and terminals inside other programs: ssh, scp, tmux, the VS Code terminal (Linux and macOS paths).
import type { Module, Step } from './types';
import type { T } from '../i18n';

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

export const REMOTE: Module[] = [
  {
    id: 'm14',
    title: t('Uzak sunucu: ssh ve scp', 'Remote server: ssh and scp'),
    lessons: [
      {
        id: 'm14.l1',
        title: t('ssh ile bağlanmak', 'Connecting with ssh'),
        steps: [
          ex(
            "**ssh** (Secure Shell), başka bir bilgisayarda kabuk açar. Bağlantı şifrelidir.\n\nYazım: `ssh kullanici@sunucu`. Kullanıcı adı aynıysa yalnız `ssh sunucu` yeterlidir.\n\nBu derste ağda **`sunucu`** adlı bir Ubuntu sunucusu var. Hesabının parolası her parola kabul edilecek şekilde ayarlandı.",
            '**ssh** (Secure Shell) opens a shell on another computer. The connection is encrypted.\n\nSyntax: `ssh user@server`. If the user name is the same, `ssh server` is enough.\n\nIn this lesson, the network has an Ubuntu server named **`sunucu`**. Your account on it accepts any password.',
          ),
          ex(
            "İlk bağlantıda ssh, sunucunun **anahtar parmak izini** (fingerprint) gösterir ve sorar. `yes` yazınca sunucu `~/.ssh/known_hosts` dosyasına eklenir. Sonraki bağlantılarda soru gelmez.\n\nParmak izi bir gün değişirse ssh bağlanmaz ve uyarı verir. Bu, araya giren bir saldırganı fark etmeni sağlar.\n\nParolayı yazarken ekranda bir şey görünmez.",
            'At the first connection, ssh shows the **key fingerprint** of the server and asks a question. When you type `yes`, the server is added to the file `~/.ssh/known_hosts`. At the next connections, the question does not come.\n\nIf the fingerprint changes one day, ssh does not connect and shows a warning. This lets you find an attacker in the middle.\n\nNothing shows on the screen while you type the password.',
          ),
          task(
            '`sunucu` adlı bilgisayara bağlan. Soruya `yes` yaz, sonra parolanı yaz.',
            'Connect to the computer named `sunucu`. Type `yes` at the question, then type your password.',
            (c) => c.sh.opt.host === 'sunucu',
            [['`ssh sunucu`', '`ssh sunucu`'], ['Soruya tam olarak `yes` yaz.', 'Type exactly `yes` at the question.']],
            'ssh sunucu',
          ),
          ty('hostname', 'İstem değişti. Artık komutlar sunucuda çalışır.', 'The prompt changed. Now the commands run on the server.'),
          ty('ls', 'Bunlar sunucunun dosyaları. Senin bilgisayarındaki dosyalar burada yok.', 'These are the files of the server. The files on your computer are not here.'),
          ty('cat rapor.txt', 'Sunucudaki bir dosyayı oku.', 'Read a file on the server.'),
          ty('exit', 'Bağlantıyı kapat. `logout` ve `Connection to sunucu closed.` yazılır.', 'Close the connection. You see `logout` and `Connection to sunucu closed.`'),
          quiz(
            'ssh ilk bağlantıda neden soru sorar?',
            'Why does ssh ask a question at the first connection?',
            [['Parolayı iki kez almak için', 'To get the password two times'], ['Sunucunun kimliğini (anahtarını) henüz tanımadığı için', 'Because it does not know the identity (key) of the server yet'], ['Bağlantıyı yavaşlatmak için', 'To make the connection slower']],
            1,
            'Doğru. `yes` yazınca anahtar `known_hosts` dosyasına kaydedilir. Sonra ssh her bağlantıda bu anahtarı kontrol eder.',
            'Correct. When you type `yes`, the key is saved in `known_hosts`. Then ssh checks this key at each connection.',
          ),
        ],
      },
      {
        id: 'm14.l2',
        title: t('Anahtarla giriş ve scp', 'Key login and scp'),
        steps: [
          ex(
            "Parola yerine **anahtar çifti** kullanmak daha güvenlidir:\n\n- **Özel anahtar** (`id_ed25519`): bilgisayarında kalır. Kimseyle paylaşma.\n- **Açık anahtar** (`id_ed25519.pub`): sunucuya kopyalanır.\n\n`ssh-keygen` anahtarları oluşturur. `ssh-copy-id` açık anahtarı sunucuya kopyalar. Sonra ssh parola sormaz.",
            'Instead of a password, a **key pair** is safer:\n\n- **Private key** (`id_ed25519`): stays on your computer. Do not share it.\n- **Public key** (`id_ed25519.pub`): is copied to the server.\n\n`ssh-keygen` creates the keys. `ssh-copy-id` copies the public key to the server. After that, ssh does not ask for a password.',
          ),
          ty('ssh-keygen -t ed25519', 'Anahtar oluştur. Dosya adı sorusunda Enter tuşuna bas. Parola cümlesi (passphrase) için iki kez aynı şeyi yaz veya boş bırak.', 'Create a key. At the question for the file name, push Enter. For the passphrase, type the same thing two times or leave it empty.'),
          ty('ls ~/.ssh', 'İki anahtar dosyası oluştu.', 'Two key files were created.'),
          ty('ssh-copy-id sunucu', 'Açık anahtarı sunucuya kopyala. Bu son kez parola sorar.', 'Copy the public key to the server. This is the last time it asks for the password.'),
          ty('ssh sunucu hostname', 'Sunucuda tek bir komut çalıştır. Parola sorulmaz.', 'Run one command on the server. No password is asked.'),
          ex(
            "**scp** dosyaları ssh üzerinden kopyalar. Uzak yol `sunucu:yol` şeklinde yazılır. `sunucu:` tek başına sunucudaki ev klasörüdür.\n\n- Gönder: `scp dosya sunucu:`\n- Al: `scp sunucu:dosya .`",
            '**scp** copies files over ssh. A remote path is written `server:path`. `server:` alone is the home folder on the server.\n\n- Send: `scp file server:`\n- Get: `scp server:file .`',
          ),
          task(
            'Sunucudaki `rapor.txt` dosyasını bulunduğun klasöre kopyala.',
            'Copy the file `rapor.txt` from the server to the folder you are in.',
            (c) => !!c.read('rapor.txt')?.includes('disk:'),
            [['`scp sunucu:KAYNAK HEDEF`', '`scp server:SOURCE TARGET`'], ['`scp sunucu:rapor.txt .`', '`scp sunucu:rapor.txt .`']],
            'scp sunucu:rapor.txt .',
          ),
          ty('cat rapor.txt', 'Dosya artık senin bilgisayarında.', 'The file is now on your computer.'),
          quiz(
            "SSH anahtar çiftinin hangi parçası sunucuya kopyalanır?",
            "Which part of an SSH key pair goes to the server?",
            [["Özel anahtar (`id_ed25519`)", "The private key (`id_ed25519`)"], ["İkisi de", "Both"], ["Açık anahtar (`id_ed25519.pub`)", "The public key (`id_ed25519.pub`)"]],
            2,
            "`ssh-copy-id` açık anahtarı kopyalar. Özel anahtar bilgisayarında kalır; kimseyle paylaşma.",
            "`ssh-copy-id` copies the public key. The private key stays on your computer; do not share it.",
          ),
        ],
      },
    ],
  },
  {
    id: 'm15',
    title: t('tmux ile oturumlar', 'Sessions with tmux'),
    only: 'linux',
    lessons: [
      {
        id: 'm15.l1',
        title: t('Pencereler, ayırma ve geri bağlanma', 'Windows, detach and attach'),
        steps: [
          ex(
            "**tmux** bir **terminal çoğullayıcısıdır**: tek terminalde birçok pencere açar. En önemli özelliği şudur: terminali kapatsan bile oturum çalışmaya devam eder. Sunucuda uzun bir işi tmux içinde başlatırsın, bağlantı koparsa geri bağlanırsın.\n\ntmux kısayolları iki adımdır: önce **önek** tuşu **Ctrl+b**, sonra bir harf. Örnek: Ctrl+b tuşuna bas, bırak, sonra `c` tuşuna bas.\n\nEn altta yeşil **durum çubuğu** vardır. Oturum adını ve pencereleri gösterir. `*` işareti etkin penceredir.",
            '**tmux** is a **terminal multiplexer**: it opens many windows in one terminal. Its most important feature: the session continues to run even if you close the terminal. On a server, you start a long job in tmux. If the connection breaks, you attach again.\n\ntmux shortcuts have two steps: first the **prefix** key **Ctrl+b**, then a letter. Example: push Ctrl+b, release it, then push `c`.\n\nAt the bottom there is a green **status bar**. It shows the session name and the windows. The sign `*` marks the active window.',
          ),
          ty('tmux', 'tmux başlat. En altta durum çubuğu görünür.', 'Start tmux. The status bar shows at the bottom.'),
          ty('echo birinci pencere', 'Bu 0 numaralı pencere.', 'This is window number 0.', ['echo first window']),
          key('tmux c', 'Ctrl+b, c', 'Yeni pencere aç: Ctrl+b, sonra `c`. Durum çubuğunda `1:bash*` görünür.', 'Open a new window: Ctrl+b, then `c`. You see `1:bash*` in the status bar.'),
          key(['tmux n', 'tmux p', 'tmux 0'], 'Ctrl+b, n', 'Önceki pencereye dön: Ctrl+b, sonra `n` (sonraki) veya `p` (önceki) veya pencerenin numarası.', 'Go back to the first window: Ctrl+b, then `n` (next), `p` (previous) or the number of the window.'),
          key('tmux d', 'Ctrl+b, d', 'Oturumdan ayrıl (detach): Ctrl+b, sonra `d`. tmux arka planda çalışmaya devam eder.', 'Detach from the session: Ctrl+b, then `d`. tmux continues to run in the background.'),
          ty('tmux ls', 'Çalışan oturumları listele.', 'List the running sessions.'),
          ty('tmux attach', 'Oturuma geri bağlan. Pencereler olduğu gibi duruyor.', 'Attach to the session again. The windows are as you left them.'),
          quiz(
            'tmux içinde Ctrl+b, sonra `d` ne yapar?',
            'In tmux, what does Ctrl+b, then `d` do?',
            [['Oturumu siler', 'It deletes the session'], ['Oturumdan ayrılır, oturum çalışmaya devam eder', 'It detaches; the session continues to run'], ['Yeni pencere açar', 'It opens a new window']],
            1,
            'Doğru. `tmux attach` ile geri dönersin. Oturumu kapatmak için her pencerede `exit` yaz.',
            'Correct. You come back with `tmux attach`. To end the session, type `exit` in each window.',
          ),
        ],
      },
    ],
  },
  {
    id: 'm16',
    title: t('VS Code terminali', 'The VS Code terminal'),
    lessons: [
      {
        id: 'm16.l1',
        title: t('Düzenleyicinin içindeki terminal', 'The terminal in the editor'),
        steps: [
          ex(
            "**Visual Studio Code** (VS Code) bir kod düzenleyicisidir. İçinde bir **tümleşik terminal** (integrated terminal) vardır. Bu terminal ayrı bir program değildir. Bilgisayarındaki kabuğu (bash, zsh, PowerShell) VS Code'un alt panelinde çalıştırır.\n\nAçmak için menüden **View > Terminal** seç. İngilizce klavyede kısayol **Ctrl+`** tuşudur.\n\nTerminal, açık proje klasöründe başlar. Komutlar normal terminaldeki gibi çalışır.",
            '**Visual Studio Code** (VS Code) is a code editor. It has an **integrated terminal**. This terminal is not a separate program. It runs the shell of your computer (bash, zsh, PowerShell) in the bottom panel of VS Code.\n\nTo open it, select **View > Terminal** in the menu. On an English keyboard, the shortcut is **Ctrl+`**.\n\nThe terminal starts in the open project folder. Commands work as in a normal terminal.',
          ),
          ex(
            "Panelin sağ üstünde düğmeler vardır:\n\n- **+**: yeni terminal aç.\n- **⌄**: başka bir kabuk seç (örnek: bash yerine zsh).\n- **Böl** (split): iki terminali yan yana göster.\n- **Çöp kutusu**: terminali kapat.\n\nVS Code, komutların sonucunu satırın solunda küçük bir işaretle gösterir: mavi daire başarı, kırmızı daire hata demektir.\n\nSağ üstteki **Terminal görünümü** listesinden `VS Code` görünümünü seçerek dene.",
            'At the top right of the panel there are buttons:\n\n- **+**: open a new terminal.\n- **⌄**: select another shell (example: zsh instead of bash).\n- **Split**: show two terminals side by side.\n- **Trash can**: close the terminal.\n\nVS Code shows the result of a command with a small mark at the left of the line: a blue circle means success, a red circle means an error.\n\nTry it: select the `VS Code` look in the **Terminal look** list at the top right.',
          ),
          ty('echo $TERM_PROGRAM', 'VS Code terminalinde bu değişken `vscode` olur. Programlar VS Code içinde çalıştıklarını böyle anlar.', 'In the VS Code terminal, this variable is `vscode`. Programs find out that they run in VS Code this way.'),
          quiz(
            'VS Code terminalinde hangi kabuk çalışır?',
            'Which shell runs in the VS Code terminal?',
            [['VS Code\'un kendi özel kabuğu', 'A special shell of VS Code'], ['Bilgisayarda kurulu bir kabuk (bash, zsh, PowerShell)', 'A shell installed on the computer (bash, zsh, PowerShell)'], ['Yalnız cmd', 'Only cmd']],
            1,
            'Doğru. VS Code yalnız pencereyi sağlar. Kabuk, işletim sisteminin kabuğudur.',
            'Correct. VS Code gives only the window. The shell is the shell of the operating system.',
          ),
        ],
      },
    ],
  },
];
