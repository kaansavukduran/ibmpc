// The practice lesson "a messy downloads folder" for the Unix paths that have their own
// lessons (sh, fish, Nushell, Git Bash, FreeBSD, tcsh, OpenBSD, Alpine). The result is
// checked, not the command; the hints open after some tries (Lesson.challenge).
import type { Lesson, Step, CheckCtx } from './types';
import type { T } from '../i18n';

const t = (tr: string, en: string): T => ({ tr, en });
const NOTE = 'Toplantı: Cuma 10:00\nKonu: bütçe\n';

export interface PracticeOpts {
  /** the shell, for the hint texts (fish, Nushell, ...) */
  shell: string;
  /** a command that lists the result, or none */
  look?: string;
  /** a sentence on how this shell expands the wildcard */
  wild: T;
}

export function downloadsPractice(id: string, o: PracticeOpts): Lesson {
  const cd = 'cd ~/indirilenler';
  const task = (tr: string, en: string, check: (c: CheckCtx) => boolean, hints: [string, string][], cmd: string): Step => ({
    kind: 'task',
    text: t(tr, en),
    check,
    hints: hints.map(([a, b]) => t(a, b)),
    solution: `${cd}\n${cmd}`,
  });
  const code = (s: string): [string, string] => [`\`${s}\``, `\`${s}\``];
  return {
    id,
    title: t('Uygulama: dağınık indirilenler klasörü', 'Practice: a messy downloads folder'),
    challenge: true,
    setup: (fs, home) => {
      fs.mkdir(`${home}/indirilenler`, true);
      for (const [n, c] of Object.entries({ 'tatil.jpg': 'jpg', 'deniz.jpg': 'jpg', 'fatura.pdf': 'pdf', 'ozgecmis.pdf': 'pdf', 'kurulum.tmp': 'tmp', 'notlar.txt': NOTE })) fs.writeFile(`${home}/indirilenler/${n}`, c);
    },
    steps: [
      {
        kind: 'explain',
        text: t(
          `Bu bir **uygulama** dersi. Yeni komut yok. ${o.shell} içinde, önceki derslerdeki komutlarla gerçek bir işi kendin yaparsın.\n\nKomutları sen seçersin. Doğru olan, sonuçtur: hangi yoldan gidersen git, sonuç doğruysa görev tamamlanır. İpucu düğmesi 3 denemeden sonra açılır. Önce kendin dene: hatırlamaya çalışmak, öğrendiğini kalıcı yapar.`,
          `This is a **practice** lesson. There is no new command. In ${o.shell}, you do a real job yourself with the commands of the earlier lessons.\n\nYou choose the commands. The result is what counts: if the result is correct, the task is complete, whatever way you use. The hint button opens after 3 tries. Try first yourself: the effort to remember makes what you learned stay.`,
        ),
      },
      { kind: 'type', cmd: 'ls ~/indirilenler', text: t('Önce bak: `indirilenler` klasöründe resimler, belgeler ve gereksiz bir dosya karışık duruyor.', 'Look first: in the `indirilenler` folder, pictures, documents and a file you do not need are mixed.') },
      task(
        '`indirilenler` klasörünün içinde iki klasör oluştur: `resimler` ve `belgeler`.',
        'In the `indirilenler` folder, create two folders: `resimler` and `belgeler`.',
        (c) => c.isDir('indirilenler/resimler') && c.isDir('indirilenler/belgeler'),
        [['Önce `cd ~/indirilenler` ile klasöre gir. `~` ev klasörünün kısa adıdır.', 'First go into the folder with `cd ~/indirilenler`. `~` is the short name of the home folder.'], ['`mkdir` bir komutta birden çok ad alır.', '`mkdir` takes many names in one command.']],
        'mkdir resimler belgeler',
      ),
      task(
        'İki `.jpg` dosyasını `resimler` klasörüne taşı.',
        'Move the two `.jpg` files into the `resimler` folder.',
        (c) => c.exists('indirilenler/resimler/tatil.jpg') && c.exists('indirilenler/resimler/deniz.jpg') && !c.exists('indirilenler/tatil.jpg') && !c.exists('indirilenler/deniz.jpg'),
        [['Taşımak için `mv`. Joker `*` her adla eşleşir: `*.jpg`.', 'Use `mv` to move. The wildcard `*` matches any name: `*.jpg`.'], code('mv *.jpg resimler')],
        'mv *.jpg resimler',
      ),
      task(
        'İki `.pdf` dosyasını `belgeler` klasörüne taşı.',
        'Move the two `.pdf` files into the `belgeler` folder.',
        (c) => c.exists('indirilenler/belgeler/fatura.pdf') && c.exists('indirilenler/belgeler/ozgecmis.pdf') && !c.exists('indirilenler/fatura.pdf') && !c.exists('indirilenler/ozgecmis.pdf'),
        [['Bir önceki görevle aynı yol.', 'The same way as the task before.'], code('mv *.pdf belgeler')],
        'mv *.pdf belgeler',
      ),
      task(
        'Gereksiz `kurulum.tmp` dosyasını sil. Başka bir şeyi silme.',
        'Remove the file `kurulum.tmp` that you do not need. Do not remove anything else.',
        (c) => !c.exists('indirilenler/kurulum.tmp') && c.exists('indirilenler/notlar.txt') && c.isDir('indirilenler/resimler') && c.isDir('indirilenler/belgeler'),
        [['Silmek için `rm`. Geri alma yoktur: adı dikkatli yaz.', 'Use `rm` to remove. There is no undo: write the name carefully.'], code('rm kurulum.tmp')],
        'rm kurulum.tmp',
      ),
      task(
        '`notlar.txt` dosyasının bir kopyasını ev klasörüne `toplanti.txt` adıyla koy. Asıl dosya yerinde kalsın.',
        'Put a copy of `notlar.txt` into the home folder with the name `toplanti.txt`. The original file stays where it is.',
        (c) => c.read('toplanti.txt') === NOTE && c.exists('indirilenler/notlar.txt'),
        [['Kopyalamak için `cp`. Ev klasörünün kısa adı `~`.', 'Use `cp` to copy. The short name of the home folder is `~`.'], code('cp notlar.txt ~/toplanti.txt')],
        'cp notlar.txt ~/toplanti.txt',
      ),
      ...(o.look ? [{ kind: 'type' as const, cmd: o.look, text: t('Sonuca bak: her dosya kendi klasöründe.', 'Look at the result: each file is in its own folder.') }] : []),
      {
        kind: 'quiz',
        text: t('`mv *.jpg resimler` komutunda `*.jpg` neyi seçer?', 'In `mv *.jpg resimler`, what does `*.jpg` select?'),
        options: [t('Bu klasörde adı `.jpg` ile biten bütün dosyaları', 'All files in this folder whose name ends in `.jpg`'), t('Yalnız `*.jpg` adında bir dosyayı', 'Only a file named `*.jpg`'), t('Bilgisayardaki bütün resimleri', 'All pictures on the computer')],
        answer: 0,
        explain: o.wild,
      },
    ],
  };
}

/** the wildcard sentence of the POSIX-style shells */
export const WILD_SHELL: T = t(
  'Kabuk joker karakterini komut çalışmadan önce açar: `mv` artık `deniz.jpg` ve `tatil.jpg` adlarını görür. Joker alt klasörlere inmez.',
  'The shell expands the wildcard before the command runs: `mv` sees the names `deniz.jpg` and `tatil.jpg`. The wildcard does not go into subfolders.',
);
