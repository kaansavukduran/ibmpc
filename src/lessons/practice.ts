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

// ------------------------------------------------------------------ log files
// The practice lesson "find errors in log files": the files, then a kit of commands for
// each shell (the hints and the solutions). The checks look at the result.
const LOG_WEB = '09:00 INFO start\n09:05 ERROR disk full\n09:10 INFO user login\n09:15 ERROR timeout\n09:20 ERROR disk full\n';
const LOG_DB = '10:00 INFO start\n10:30 ERROR lock wait\n';

export interface LogTask {
  /** the hint that names the tool */
  hint: T;
  /** the command(s) of the solution, after a cd into the folder; one per line */
  sol: string;
}

export interface LogKit {
  shell: string;
  /** the tools of this shell, for the first text */
  tools: T;
  /** line endings of the files (Windows: \r\n) */
  crlf?: boolean;
  /** cd into the folder */
  cd: string;
  archive: LogTask;
  count: LogTask;
  all?: LogTask;
  pipe: LogTask & { ok: (out: string) => boolean };
  quiz: { text: T; options: T[]; answer: number; explain: T };
}

const clean = (s: string | null) => (s ?? '').replace(/^﻿/, '').replace(/\0/g, '').trim();

export function logsPractice(id: string, k: LogKit): Lesson {
  const task = (tr: string, en: string, check: (c: CheckCtx) => boolean, x: LogTask): Step => ({
    kind: 'task',
    text: t(tr, en),
    check,
    hints: [x.hint, { tr: `\`${x.sol.split('\n').join('`, sonra `')}\``, en: `\`${x.sol.split('\n').join('`, then `')}\`` }],
    solution: `${k.cd}\n${x.sol}`,
  });
  const nl = (s: string) => (k.crlf ? s.replace(/\n/g, '\r\n') : s);
  return {
    id,
    title: t('Uygulama: kayıt dosyalarında hata ara', 'Practice: find errors in log files'),
    challenge: true,
    cwd: 'kayitlar',
    setup: (fs, home) => {
      fs.mkdir(`${home}/kayitlar`, true);
      fs.writeFile(`${home}/kayitlar/web.log`, nl(LOG_WEB));
      fs.writeFile(`${home}/kayitlar/db.log`, nl(LOG_DB));
      fs.writeFile(`${home}/kayitlar/notlar.txt`, nl('Pazartesi yedek al.\n'));
    },
    steps: [
      {
        kind: 'explain',
        text: t(
          `Bu bir **uygulama** dersi. Bir sunucunun kayıt (log) dosyalarında hataları bul. ${k.shell} içinde ${k.tools.tr} kullanırsın.\n\nKomutları sen seçersin. Sonuç doğruysa görev tamamlanır. İpucu düğmesi 3 denemeden sonra açılır.`,
          `This is a **practice** lesson. Find the errors in the log files of a server. In ${k.shell} you use ${k.tools.en}.\n\nYou choose the commands. If the result is correct, the task is complete. The hint button opens after 3 tries.`,
        ),
      },
      task(
        'Bir `arsiv` klasörü oluştur. Sonra **yalnız** `.log` dosyalarını bir joker (`*`) ile oraya kopyala.',
        'Create a folder `arsiv`. Then copy **only** the `.log` files into it with a wildcard (`*`).',
        (c) => c.exists('kayitlar/arsiv/web.log') && c.exists('kayitlar/arsiv/db.log') && !c.exists('kayitlar/arsiv/notlar.txt') && c.runs.some((r) => r.line.includes('*')),
        k.archive,
      ),
      task(
        '`web.log` içinde `ERROR` geçen satırları say. Sayıyı `hata-sayisi.txt` dosyasına yaz.',
        'Count the lines with `ERROR` in `web.log`. Write the number into the file `hata-sayisi.txt`.',
        (c) => clean(c.read('kayitlar/hata-sayisi.txt')) === '3',
        k.count,
      ),
      ...(k.all
        ? [
            task(
              'İki `.log` dosyasındaki bütün `ERROR` satırlarını tek bir `hatalar.txt` dosyasına yaz.',
              'Write all the `ERROR` lines of the two `.log` files into one file `hatalar.txt`.',
              (c) => clean(c.read('kayitlar/hatalar.txt')).split(/\r?\n/).filter((l) => l.includes('ERROR')).length === 4,
              k.all,
            ),
          ]
        : []),
      task(
        'Hangi hata en çok tekrar ediyor? `web.log` içindeki `disk full` satırlarını bir boru (`|`) kullanarak say.',
        'Which error repeats most? Count the `disk full` lines in `web.log` with a pipe (`|`).',
        (c) => c.runs.some((r) => r.line.includes('|') && /disk full/i.test(r.line) && r.code === 0 && k.pipe.ok(r.out.replace(/\x1b\[[0-9;]*m/g, ''))),
        k.pipe,
      ),
      { kind: 'quiz', ...k.quiz },
    ],
  };
}

/** the log lesson for the POSIX-style shells (grep, wc) */
export function posixLogKit(shell: string): LogKit {
  return {
    shell,
    tools: t('`grep`, yönlendirme (`>`), boru (`|`) ve joker (`*`)', '`grep`, redirection (`>`), the pipe (`|`) and wildcards (`*`)'),
    cd: 'cd ~/kayitlar',
    archive: { hint: t('Joker `*` her adla eşleşir. `*.log`, `.log` ile biten bütün adları seçer.', 'The wildcard `*` matches any name. `*.log` selects all names that end in `.log`.'), sol: 'mkdir -p arsiv\ncp *.log arsiv' },
    count: { hint: t('`grep -c` eşleşen satırları sayar. `>` çıktıyı bir dosyaya yazar.', '`grep -c` counts the matching lines. `>` writes the output into a file.'), sol: 'grep -c ERROR web.log > hata-sayisi.txt' },
    all: { hint: t('`grep` birden çok dosya alır. Joker burada da çalışır.', '`grep` takes many files. The wildcard works here too.'), sol: 'grep ERROR *.log > hatalar.txt' },
    pipe: { hint: t('Boşluklu bir aramayı tırnak içine al: `"disk full"`. `wc -l` satırları sayar.', 'Put a search with a space in quotes: `"disk full"`. `wc -l` counts lines.'), sol: 'grep "disk full" web.log | wc -l', ok: (o) => o.trim() === '2' },
    quiz: {
      text: t('`grep ERROR *.log` komutunda jokeri kim açar?', 'In `grep ERROR *.log`, who expands the wildcard?'),
      options: [t('Kabuk, `grep` çalışmadan önce', 'The shell, before `grep` runs'), t('`grep` kendisi', '`grep` itself'), t('Hiç kimse: `*` düz bir harftir', 'Nobody: `*` is a plain character')],
      answer: 0,
      explain: t('Kabuk `*.log` yerine eşleşen adları koyar: `grep` yalnız `db.log` ve `web.log` adlarını görür.', 'The shell puts the matching names in place of `*.log`: `grep` sees only the names `db.log` and `web.log`.'),
    },
  };
}
