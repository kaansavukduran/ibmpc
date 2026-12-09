// Terminal multiplexers beyond tmux windows: tmux panes, GNU screen, Zellij (Linux path).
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

export const MUX: Module[] = [
  {
    id: 'm24',
    title: t('Bölmeler, screen ve Zellij', 'Panes, screen and Zellij'),
    only: 'linux',
    lessons: [
      {
        id: 'm24.l1',
        title: t('tmux bölmeleri', 'tmux panes'),
        steps: [
          ex(
            'Bir tmux penceresini **bölmelere** (pane) ayırabilirsin. Her bölmede ayrı bir kabuk çalışır. Örnek: solda bir program, sağda günlük (log) dosyası.\n\n- Ctrl+b, `%`: sağa yeni bölme\n- Ctrl+b, `"`: alta yeni bölme\n- Ctrl+b, `o` veya ok tuşu: başka bölmeye geç\n- Ctrl+b, `z`: bölmeyi büyüt veya eski boyuna getir (zoom)\n- Ctrl+b, `x`: bölmeyi kapat (onay için `y`)\n\nEtkin bölmenin kenarı yeşildir.',
            'You can divide a tmux window into **panes**. A separate shell runs in each pane. Example: a program on the left, a log file on the right.\n\n- Ctrl+b, `%`: a new pane on the right\n- Ctrl+b, `"`: a new pane below\n- Ctrl+b, `o` or an arrow key: go to another pane\n- Ctrl+b, `z`: make the pane full size, or back to its size (zoom)\n- Ctrl+b, `x`: close the pane (`y` to confirm)\n\nThe border of the active pane is green.',
          ),
          ty('tmux', 'tmux başlat.', 'Start tmux.'),
          key('tmux %', 'Ctrl+b, %', 'Pencereyi ikiye böl: Ctrl+b, sonra `%`. Sağda yeni bir bölme açılır.', 'Split the window in two: Ctrl+b, then `%`. A new pane opens on the right.'),
          key('tmux "', 'Ctrl+b, "', 'Sağdaki bölmeyi de böl: Ctrl+b, sonra `"`. Altta yeni bir bölme açılır.', 'Split the right pane too: Ctrl+b, then `"`. A new pane opens below.'),
          key(['tmux o', 'tmux \x1b[D', 'tmux \x1b[A'], 'Ctrl+b, o', 'Başka bölmeye geç: Ctrl+b, sonra `o` veya bir ok tuşu.', 'Go to another pane: Ctrl+b, then `o` or an arrow key.'),
          key('tmux z', 'Ctrl+b, z', 'Bölmeyi büyüt: Ctrl+b, sonra `z`. Durum çubuğunda pencere adının sonunda `Z` görünür. Aynı tuşlar onu eski boyuna getirir.', 'Zoom the pane: Ctrl+b, then `z`. `Z` shows after the window name in the status bar. The same keys make it small again.'),
          key('tmux x', 'Ctrl+b, x, y', 'Bölmeyi kapat: Ctrl+b, sonra `x`. Durum çubuğu `kill-pane 0? (y/n)` diye sorar. `y` tuşuna bas.', 'Close the pane: Ctrl+b, then `x`. The status bar asks `kill-pane 0? (y/n)`. Press `y`.'),
          ty('tmux split-window -h', 'Bölmeyi komutla da açabilirsin. `-h` sağa, `-v` alta böler.', 'You can also open a pane with a command. `-h` splits to the right, `-v` splits below.'),
          ty('tmux kill-server', 'Bütün tmux oturumlarını kapat.', 'Close all the tmux sessions.'),
          quiz(
            'tmux içinde Ctrl+b, sonra `"` ne yapar?',
            'In tmux, what does Ctrl+b, then `"` do?',
            [['Alta yeni bir bölme açar', 'It opens a new pane below'], ['Sağa yeni bir bölme açar', 'It opens a new pane on the right'], ['Yeni bir pencere açar', 'It opens a new window']],
            0,
            'Doğru. `"` alta, `%` sağa böler. Yeni pencere için `c` kullanılır.',
            'Correct. `"` splits below, `%` splits to the right. For a new window, use `c`.',
          ),
        ],
      },
      {
        id: 'm24.l2',
        title: t('GNU screen', 'GNU screen'),
        steps: [
          ex(
            '**GNU screen**, tmux\'tan daha eski bir terminal çoğullayıcısıdır. Eski sunucularda sık bulunur. Ubuntu\'da `sudo apt install screen` ile kurulur. Bu terminalde kuruludur.\n\nscreen\'in önek tuşu **Ctrl+a**\'dır:\n\n- Ctrl+a, `c`: yeni pencere\n- Ctrl+a, `n` / `p`: sonraki / önceki pencere\n- Ctrl+a, `w`: pencere listesi (en alt satırda)\n- Ctrl+a, `d`: oturumdan ayrıl\n\nscreen varsayılan olarak durum çubuğu göstermez.',
            '**GNU screen** is a terminal multiplexer that is older than tmux. It is frequently on old servers. On Ubuntu, install it with `sudo apt install screen`. In this terminal, it is installed.\n\nThe prefix key of screen is **Ctrl+a**:\n\n- Ctrl+a, `c`: new window\n- Ctrl+a, `n` / `p`: next / previous window\n- Ctrl+a, `w`: the list of windows (on the bottom row)\n- Ctrl+a, `d`: detach from the session\n\nBy default, screen shows no status bar.',
          ),
          ty('screen -S calisma', '`-S` oturuma bir ad verir.', '`-S` gives the session a name.', ['screen -S work']),
          ty('echo pencere 0', 'Bu 0 numaralı pencere.', 'This is window number 0.', ['echo window 0']),
          key('screen c', 'Ctrl+a, c', 'Yeni pencere aç: Ctrl+a, sonra `c`.', 'Open a new window: Ctrl+a, then `c`.'),
          key(['screen n', 'screen p', 'screen 0'], 'Ctrl+a, n', 'Diğer pencereye geç: Ctrl+a, sonra `n`.', 'Go to the other window: Ctrl+a, then `n`.'),
          key('screen d', 'Ctrl+a, d', 'Oturumdan ayrıl: Ctrl+a, sonra `d`. `[detached from ...]` yazısı görünür.', 'Detach: Ctrl+a, then `d`. The text `[detached from ...]` shows.'),
          ty('screen -ls', 'Oturumları listele. Her oturumun adı `PID.ad` biçimindedir.', 'List the sessions. The name of each session has the form `PID.name`.'),
          ty('screen -r calisma', '`-r` oturuma geri bağlanır.', '`-r` attaches to the session again.', ['screen -r work', 'screen -r']),
          key('screen d', 'Ctrl+a, d', 'Yine ayrıl: Ctrl+a, sonra `d`.', 'Detach again: Ctrl+a, then `d`.'),
          quiz(
            'screen ile tmux arasındaki tuş farkı nedir?',
            'What is the key difference between screen and tmux?',
            [['screen Ctrl+a, tmux Ctrl+b önekini kullanır', 'screen uses the prefix Ctrl+a, tmux uses Ctrl+b'], ['İkisi de Ctrl+b kullanır', 'Both use Ctrl+b'], ['screen önek kullanmaz', 'screen uses no prefix']],
            0,
            'Doğru. Bu yüzden screen içinde Ctrl+a satırın başına gitmez. Bunun için Ctrl+a, sonra `a` gerekir.',
            'Correct. Thus in screen, Ctrl+a does not go to the start of the line. For that, you need Ctrl+a, then `a`.',
          ),
        ],
      },
      {
        id: 'm24.l3',
        title: t('Zellij', 'Zellij'),
        steps: [
          ex(
            '**Zellij** yeni bir terminal çoğullayıcısıdır. Tuşlarını ekranın altında gösterir. Bu yüzden öğrenmesi kolaydır. Ubuntu deposunda yoktur. Resmî sürüm dosyasıyla veya `cargo install --locked zellij` ile kurulur. Bu terminalde kuruludur.\n\nZellij **kiplerle** (mode) çalışır:\n\n- Ctrl+p: bölme kipi. Sonra `r` sağa, `d` alta, `n` yeni bölme açar. `x` kapatır. `f` büyütür.\n- Ctrl+t: sekme kipi. Sonra `n` yeni sekme açar. Ok tuşları sekme değiştirir.\n- Ctrl+o: oturum kipi. Sonra `d` oturumdan ayrılır.\n- Ctrl+q: Zellij\'den çıkar.\n- Esc: kipten çıkar.',
            '**Zellij** is a new terminal multiplexer. It shows its keys at the bottom of the screen. Thus it is easy to learn. It is not in the Ubuntu archive. Install it with the official release file or with `cargo install --locked zellij`. In this terminal, it is installed.\n\nZellij works with **modes**:\n\n- Ctrl+p: pane mode. Then `r` opens a pane on the right, `d` below, `n` a new pane. `x` closes. `f` makes it full size.\n- Ctrl+t: tab mode. Then `n` opens a new tab. The arrow keys change the tab.\n- Ctrl+o: session mode. Then `d` detaches.\n- Ctrl+q: quits Zellij.\n- Esc: leaves the mode.',
          ),
          ty('zellij', 'Zellij başlat. Üstte sekme çubuğu, altta tuş satırları görünür. Her bölmenin bir çerçevesi vardır.', 'Start Zellij. The tab bar shows at the top, the key rows at the bottom. Each pane has a frame.'),
          key(['zellij pane r', 'zellij pane d', 'zellij pane n'], 'Ctrl+p, r', 'Sağa bölme aç: Ctrl+p, sonra `r`. Alt satır bölme kipinin tuşlarını gösterir.', 'Open a pane on the right: Ctrl+p, then `r`. The bottom row shows the keys of pane mode.'),
          key('zellij tab n', 'Ctrl+t, n', 'Yeni sekme aç: Ctrl+t, sonra `n`. Üstte `Tab #2` görünür.', 'Open a new tab: Ctrl+t, then `n`. `Tab #2` shows at the top.'),
          key('zellij session d', 'Ctrl+o, d', 'Oturumdan ayrıl: Ctrl+o, sonra `d`. `Session detached` yazısı görünür.', 'Detach: Ctrl+o, then `d`. The text `Session detached` shows.'),
          ty('zellij ls', 'Oturumları listele. Zellij oturumlara rastgele ad verir. Örnek: `brave-piano`.', 'List the sessions. Zellij gives random names to sessions. Example: `brave-piano`.'),
          ty('zellij attach', 'Son oturuma geri bağlan.', 'Attach to the last session again.', ['zellij a']),
          key('zellij quit', 'Ctrl+q', 'Zellij\'den çık: Ctrl+q. `Bye from Zellij!` yazısı görünür ve oturum kapanır.', 'Quit Zellij: Ctrl+q. The text `Bye from Zellij!` shows and the session ends.'),
          quiz(
            'Zellij\'de yeni bir sekme nasıl açılır?',
            'How do you open a new tab in Zellij?',
            [['Ctrl+t, sonra n', 'Ctrl+t, then n'], ['Ctrl+b, sonra c', 'Ctrl+b, then c'], ['Ctrl+a, sonra c', 'Ctrl+a, then c']],
            0,
            'Doğru. Ctrl+b, c tmux içindir. Ctrl+a, c screen içindir.',
            'Correct. Ctrl+b, c is for tmux. Ctrl+a, c is for screen.',
          ),
        ],
      },
    ],
  },
];
