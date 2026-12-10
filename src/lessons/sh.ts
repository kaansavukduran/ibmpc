// The sh path: POSIX sh as Debian and Ubuntu ship it (dash), and how it differs from bash.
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
const key = (k: string | string[], label: string, tr: string, en: string): Step => ({ kind: 'key', key: k, label, text: t(tr, en) });
const quiz = (tr: string, en: string, options: [string, string][], answer: number, exTr: string, exEn: string): Step => ({
  kind: 'quiz',
  text: t(tr, en),
  options: options.map(([a, b]) => t(a, b)),
  answer,
  explain: t(exTr, exEn),
});

const out = (c: CheckCtx) => c.runs.map((r) => r.out).join('');

const files = (fs: VFS, home: string, map: Record<string, [string, number?]>) => {
  for (const [p, [content, mode]] of Object.entries(map)) {
    const full = `${home}/${p}`;
    fs.mkdir(full.slice(0, full.lastIndexOf('/')), true);
    fs.writeFile(full, content);
    if (mode) fs.lookup(full)!.mode = mode;
  }
};

const SELAM = '#!/bin/sh\n# selam.sh: prints a greeting\necho "Merhaba, $1"\n';
const HATALI = 'echo bir\nyanlis_komut\necho uc\n';
const TUR = `#!/bin/sh
# tur.sh: tells the kind of each file name
for f in "$@"; do
  case $f in
    *.txt) echo "$f: metin" ;;
    *.sh) echo "$f: betik" ;;
    *) echo "$f: bilinmiyor" ;;
  esac
done
`;

export const SH: Module[] = [
  // ------------------------------------------------------------ 0
  {
    id: 's0',
    title: t("sh'ye giriş", 'Getting started with sh'),
    lessons: [
      {
        id: 's0.l1',
        title: t('sh nedir?', 'What is sh?'),
        steps: [
          ex(
            'Bu pencerede **sh** çalışıyor. sh, **POSIX** standardındaki temel kabuktur. POSIX, Unix benzeri sistemlerin ortak kurallarıdır.\n\nUbuntu ve Debian\'da `/bin/sh` aslında **dash** programıdır. dash küçük ve hızlıdır. Sistem betiklerinin çoğu onunla çalışır.\n\nİstem yalnızca `$ ` işaretidir. bash\'teki kullanıcı adı ve klasör adı burada yoktur.',
            'This window runs **sh**. sh is the basic shell of the **POSIX** standard. POSIX is the set of common rules for Unix-like systems.\n\nOn Ubuntu and Debian, `/bin/sh` is really the program **dash**. dash is small and fast. Most system scripts run with it.\n\nThe prompt is only `$ `. The user name and folder name that bash shows are not here.',
          ),
          ty('echo $0', '`$0` çalışan kabuğun adını verir. Yaz ve Enter tuşuna bas.', '`$0` gives the name of the running shell. Type it and press Enter.'),
          ty('ls -l /usr/bin/sh', '`/usr/bin/sh` dosyasına bak. Ok işareti (`->`) bir **bağlantıyı** gösterir: sh, dash\'e bağlıdır.', 'Look at the file `/usr/bin/sh`. The arrow (`->`) shows a **link**: sh points to dash.'),
          quiz(
            "Ubuntu'da `/bin/sh` hangi programdır?",
            'On Ubuntu, which program is `/bin/sh`?',
            [['bash', 'bash'], ['dash', 'dash'], ['zsh', 'zsh']],
            1,
            "Doğru: dash. Kullanıcıların giriş kabuğu bash'tir, ama `/bin/sh` dash'e bağlıdır.",
            'Correct: dash. The login shell of users is bash, but `/bin/sh` points to dash.',
          ),
        ],
      },
      {
        id: 's0.l2',
        title: t('Satır düzenleme yok', 'No line editing'),
        steps: [
          ex(
            "bash'te **↑** tuşu önceki komutu getirir. **Tab** adı tamamlar. dash bunları yapmaz. dash satırı terminal sürücüsünden düz metin olarak okur.\n\nBir tuşa basınca terminal o tuşun **kodunu** satıra yazar.",
            'In bash, the **↑** key brings back the previous command. **Tab** completes a name. dash does not do this. dash reads the line from the terminal driver as plain text.\n\nWhen you press a key, the terminal writes the **code** of that key into the line.',
          ),
          key('up', '↑', '**Yukarı ok** tuşuna bas. Satırda `^[[A` görünür.', 'Press the **Up arrow** key. The line shows `^[[A`.'),
          ex(
            '`^[` Esc karakteridir. `[A` yukarı okun kodudur. Bu satırı çalıştırırsan dash `^[[A` adlı bir komut arar ve bulamaz.\n\nSatırı silmek için **Ctrl+U** kullan. Ctrl+U, Backspace ve Ctrl+W dash\'te de çalışır, çünkü bu tuşları terminal sürücüsü yönetir.',
            '`^[` is the Esc character. `[A` is the code of the Up arrow. If you run this line, dash looks for a command named `^[[A` and does not find it.\n\nTo delete the line, use **Ctrl+U**. Ctrl+U, Backspace and Ctrl+W also work in dash, because the terminal driver handles these keys.',
          ),
          key('ctrl-u', 'Ctrl+U', 'Bir şey yaz. Sonra **Ctrl+U** ile satırı sil.', 'Type something. Then delete the line with **Ctrl+U**.'),
          ty('foo', 'Olmayan bir komut yaz: `foo`. Hata mesajına bak.', 'Type a command that does not exist: `foo`. Look at the error message.'),
          ex(
            'dash hatası şöyledir: `sh: 3: foo: not found`. Ortadaki sayı **satır numarasıdır**. dash okuduğu her satırı sayar. Betiklerde bu sayı hatanın yerini gösterir.\n\nbash aynı hata için `foo: command not found` yazar.',
            'The dash error looks like this: `sh: 3: foo: not found`. The number in the middle is the **line number**. dash counts each line it reads. In scripts, this number shows where the error is.\n\nFor the same error, bash writes `foo: command not found`.',
          ),
          quiz(
            'dash isteminde **↑** tuşu ne yapar?',
            'At the dash prompt, what does the **↑** key do?',
            [['Önceki komutu getirir', 'It brings back the previous command'], ['Satıra `^[[A` yazar', 'It writes `^[[A` into the line'], ['Satırı siler', 'It deletes the line']],
            1,
            'Doğru. dash geçmiş tutmaz. Önceki komutu yeniden yazman gerekir.',
            'Correct. dash keeps no history. You must type the previous command again.',
          ),
        ],
      },
    ],
  },
  // ------------------------------------------------------------ 1
  {
    id: 's1',
    title: t('Klasörler ve dosyalar', 'Folders and files'),
    lessons: [
      {
        id: 's1.l1',
        title: t('Gezinme', 'Moving around'),
        steps: [
          ty('pwd', '`pwd` bulunduğun klasörü yazar.', '`pwd` prints the folder you are in.'),
          ty('ls', '`ls` klasördeki dosyaları listeler. Bu komutlar her kabukta aynıdır, çünkü bunlar kabuk değil ayrı programlardır.', '`ls` lists the files in the folder. These commands are the same in every shell, because they are separate programs, not the shell.'),
          ty('cd Documents', '`cd` klasör değiştirir. `Documents` klasörüne gir.', '`cd` changes the folder. Go into the `Documents` folder.'),
          ty('cd olmayan', 'Olmayan bir klasöre girmeyi dene.', 'Try to go into a folder that does not exist.'),
          ex(
            'dash her `cd` hatası için aynı mesajı yazar: `cd: can\'t cd to olmayan`. Nedeni söylemez.\n\nbash nedeni yazar: `No such file or directory` (böyle bir dosya veya klasör yok) ya da `Not a directory` (bu bir klasör değil).',
            'dash writes the same message for each `cd` error: `cd: can\'t cd to olmayan`. It does not give the reason.\n\nbash writes the reason: `No such file or directory` or `Not a directory`.',
          ),
          ty('cd', 'Ek olmadan `cd` seni ev klasörüne (home) götürür.', '`cd` with nothing after it takes you to your home folder.'),
          task(
            '`/tmp` klasörüne git.',
            'Go to the `/tmp` folder.',
            (c) => c.cwd === '/tmp',
            [['Tam yol `/` ile başlar.', 'A full path starts with `/`.'], ['`cd /tmp` yaz.', 'Type `cd /tmp`.']],
            'cd /tmp',
          ),
          quiz(
            "dash'te `cd olmayan` hangi iletiyi yazar?",
            "In dash, what message does `cd olmayan` print?",
            [["`cd: can't cd to olmayan`; nedeni yazmaz", "`cd: can't cd to olmayan`; it does not give the reason"], ["`No such file or directory`", "`No such file or directory`"], ["Hiçbir şey yazmaz", "Nothing"]],
            0,
            "dash her `cd` hatası için aynı iletiyi yazar. bash nedeni de yazar: `No such file or directory`.",
            "dash prints the same message for each `cd` error. bash also gives the reason: `No such file or directory`.",
          ),
        ],
      },
      {
        id: 's1.l2',
        title: t('Dosya oluşturma ve yönlendirme', 'Creating files and redirection'),
        steps: [
          ty('mkdir proje', '`proje` adlı bir klasör oluştur.', 'Create a folder named `proje`.'),
          ty('echo merhaba > proje/not.txt', '`>` komutun çıktısını bir dosyaya yazar. Dosya varsa içeriği silinir.', '`>` writes the output of a command to a file. If the file exists, its content is deleted.'),
          ty('cat proje/not.txt', '`cat` ile dosyayı oku.', 'Read the file with `cat`.'),
          ty('echo x > yok/dosya.txt', 'Olmayan bir klasöre yazmayı dene.', 'Try to write into a folder that does not exist.'),
          ex(
            'dash: `cannot create yok/dosya.txt: Directory nonexistent` (klasör yok). bash aynı hata için `No such file or directory` yazar.\n\nYönlendirme hatasında dash komutu çalıştırmaz ve çıkış kodu **2** olur.',
            'dash: `cannot create yok/dosya.txt: Directory nonexistent`. For the same error, bash writes `No such file or directory`.\n\nAfter a redirection error, dash does not run the command, and the exit code is **2**.',
          ),
          task(
            '`>>` ile `proje/not.txt` dosyasının sonuna `dunya` satırını ekle. Dosyada iki satır olmalı.',
            'With `>>`, add the line `dunya` to the end of `proje/not.txt`. The file must have two lines.',
            (c) => c.read('proje/not.txt') === 'merhaba\ndunya\n',
            [['`>>` dosyanın sonuna ekler.', '`>>` adds to the end of the file.'], ['`echo dunya >> proje/not.txt`', '`echo dunya >> proje/not.txt`']],
            'echo dunya >> proje/not.txt',
          ),
          quiz(
            "`yok` klasörü yokken `echo x > yok/dosya.txt` ne yapar?",
            "When the folder `yok` does not exist, what does `echo x > yok/dosya.txt` do?",
            [["Klasörü ve dosyayı oluşturur", "It creates the folder and the file"], ["`x` metnini ekrana yazar", "It prints `x` on the screen"], ["Hata verir; dosya oluşmaz", "It gives an error; no file is created"]],
            2,
            "Yönlendirme klasör oluşturmaz. Önce `mkdir yok` gerekir.",
            "A redirection does not create folders. First you need `mkdir yok`.",
          ),
        ],
      },
    ],
  },
  // ------------------------------------------------------------ 2
  {
    id: 's2',
    title: t('Değişkenler ve çıktı', 'Variables and output'),
    lessons: [
      {
        id: 's2.l1',
        title: t('Değişkenler', 'Variables'),
        steps: [
          ty('sehir=Istanbul', 'Bir **değişken** bir değeri bir adla saklar. `=` işaretinin iki yanında **boşluk olmaz**.', 'A **variable** keeps a value under a name. There is **no space** on either side of `=`.'),
          ty('sehir = Istanbul', 'Şimdi boşluklu yazmayı dene.', 'Now try it with spaces.'),
          ex(
            'Boşluk varsa sh `sehir` adlı bir **komut** arar: `sh: N: sehir: not found`. Değişken atamasında boşluk kullanma.',
            'With spaces, sh looks for a **command** named `sehir`: `sh: N: sehir: not found`. Do not use spaces in a variable assignment.',
          ),
          ty('echo "$sehir"', 'Değeri okumak için adın önüne `$` koy. Değişkeni çift tırnak içine al: boşluklu değerler bozulmaz.', 'To read the value, put `$` before the name. Put the variable in double quotes: values with spaces stay together.'),
          ty('echo ${#sehir}', '`${#ad}` değerin harf sayısını verir.', '`${#name}` gives the number of characters in the value.'),
          ty('echo ${renk:-mavi}', '`${ad:-yedek}`: değişken boşsa yedek değeri kullanır. `renk` tanımlı değil, bu yüzden `mavi` yazılır.', '`${name:-default}`: if the variable is empty, it uses the default value. `renk` is not set, so `mavi` is printed.'),
          ty('dosya=rapor.txt', 'Bir dosya adı sakla.', 'Keep a file name.'),
          ty('echo ${dosya%.txt}', '`${ad%kalıp}` değerin **sonundan** kalıbı siler. Sonuç: `rapor`.', '`${name%pattern}` removes the pattern from the **end** of the value. Result: `rapor`.'),
          ty('echo ${dosya//r/R}', 'bash\'te `${ad//a/b}` değiştirme yapar. sh\'de dene.', 'In bash, `${name//a/b}` replaces text. Try it in sh.'),
          ex(
            '`Bad substitution`: dash bu biçimi tanımaz. POSIX sh yalnızca şunları bilir: `${ad:-x}`, `${ad:=x}`, `${ad:+x}`, `${ad:?x}`, `${#ad}`, `${ad%x}`, `${ad%%x}`, `${ad#x}`, `${ad##x}`.',
            '`Bad substitution`: dash does not know this form. POSIX sh knows only these: `${name:-x}`, `${name:=x}`, `${name:+x}`, `${name:?x}`, `${#name}`, `${name%x}`, `${name%%x}`, `${name#x}`, `${name##x}`.',
          ),
          task(
            '`yol=belgeler/rapor.pdf` değişkenini oluştur. Sonra `${yol##*/}` ile yalnızca dosya adını (`rapor.pdf`) yaz.',
            'Create the variable `yol=belgeler/rapor.pdf`. Then print only the file name (`rapor.pdf`) with `${yol##*/}`.',
            (c) => out(c).includes('rapor.pdf') && !out(c).includes('belgeler/'),
            [['`##` baştan en uzun eşleşmeyi siler.', '`##` removes the longest match from the start.'], ['`yol=belgeler/rapor.pdf` ve sonra `echo ${yol##*/}`', '`yol=belgeler/rapor.pdf` and then `echo ${yol##*/}`']],
            'yol=belgeler/rapor.pdf\necho ${yol##*/}',
          ),
          quiz(
            "`dosya=rapor.txt` iken `echo ${dosya%.txt}` ne yazar?",
            "When `dosya=rapor.txt`, what does `echo ${dosya%.txt}` print?",
            [["`rapor`", "`rapor`"], ["`.txt`", "`.txt`"], ["`rapor.txt`", "`rapor.txt`"]],
            0,
            "`%` değerin **sonundan** deseni siler. `#` başından siler.",
            "`%` removes the pattern from the **end** of the value. `#` removes it from the start.",
          ),
        ],
      },
      {
        id: 's2.l2',
        title: t('echo ve printf', 'echo and printf'),
        steps: [
          ty('echo "a\\tb"', 'dash\'in `echo` komutu `\\t` (sekme) ve `\\n` (yeni satır) kodlarını her zaman çevirir.', "dash's `echo` always turns `\\t` (tab) and `\\n` (new line) into real characters."),
          ty('echo -e "a\\tb"', "bash'te `-e` bu çeviriyi açar. dash'te dene.", 'In bash, `-e` turns this on. Try it in dash.'),
          ex(
            'dash `-e` seçeneğini tanımaz ve onu metin olarak yazar: `-e a	b`. bash ise `\\t` kodunu yalnızca `-e` ile çevirir.\n\nBu yüzden `echo` farklı kabuklarda farklı sonuç verir. Taşınabilir betiklerde **printf** kullan.',
            'dash does not know the `-e` option and prints it as text: `-e a	b`. bash turns `\\t` into a tab only with `-e`.\n\nSo `echo` gives different results in different shells. In portable scripts, use **printf**.',
          ),
          ty("printf '%s\\n' merhaba", "`printf` bir **biçim** alır. `%s` bir metin yerine geçer. `\\n` satırı bitirir. printf kendiliğinden yeni satır eklemez.", '`printf` takes a **format**. `%s` stands for a text. `\\n` ends the line. printf does not add a new line by itself.'),
          ty("printf '%-6s|%3d\\n' elma 5", '`%-6s`: 6 karakterlik alana sola yaslı metin. `%3d`: 3 karakterlik alana tam sayı.', '`%-6s`: text aligned left in a 6-character field. `%3d`: a whole number in a 3-character field.'),
          task(
            '`printf` ile iki satır yaz: `bir` ve `iki`. Tek komut kullan.',
            'With `printf`, print two lines: `bir` and `iki`. Use one command.',
            (c) => c.runs.some((r) => /^\s*printf\b/.test(r.line)) && out(c).includes('bir\niki\n'),
            [['Biçimdeki her `%s` bir değer alır. Değer çoksa biçim yeniden kullanılır.', 'Each `%s` in the format takes one value. With more values, the format is used again.'], ["`printf '%s\\n' bir iki`", "`printf '%s\\n' bir iki`"]],
            "printf '%s\\n' bir iki",
          ),
          quiz(
            "`printf` satırın sonuna kendisi yeni satır ekler mi?",
            "Does `printf` add a new line at the end by itself?",
            [["Evet, her zaman", "Yes, always"], ["Hayır; biçime `\\n` yazmak gerekir", "No; you must write `\\n` in the format"], ["Yalnız dash'te ekler", "Only in dash"]],
            1,
            "`printf` her kabukta aynı çalışır. Bu yüzden betiklerde `echo` yerine `printf` daha güvenlidir.",
            "`printf` works the same in every shell. So in scripts, `printf` is safer than `echo`.",
          ),
        ],
      },
    ],
  },
  // ------------------------------------------------------------ 3
  {
    id: 's3',
    title: t("bash'e özgü yazımlar", 'Bash-only syntax'),
    lessons: [
      {
        id: 's3.l1',
        title: t("sh'de çalışmayanlar", 'What does not work in sh'),
        setup: (fs, home) => files(fs, home, { 'ayar.sh': ['renk=yesil\n'] }),
        steps: [
          ex(
            "Yalnızca bash'te çalışan yazımlara **bashizm** denir. `#!/bin/sh` ile başlayan bir betikte bashizm hata verir. Şimdi en sık olanları dene.",
            'Syntax that works only in bash is called a **bashism**. In a script that starts with `#!/bin/sh`, a bashism gives an error. Now try the most common ones.',
          ),
          ty('echo {1..3}', "bash'te `{1..3}` → `1 2 3` olur. sh bunu açmaz.", 'In bash, `{1..3}` becomes `1 2 3`. sh does not expand it.'),
          ty('[[ 1 = 1 ]]', '`[[ ]]` bash\'in test yazımıdır. sh onu bir komut adı sanar.', '`[[ ]]` is the test syntax of bash. sh thinks it is a command name.'),
          ty('[ a == a ]', '`[ ]` POSIX testidir. Ama `==` işlecini dene.', '`[ ]` is the POSIX test. But try the `==` operator.'),
          ty('[ a = a ] && echo esit', 'POSIX\'te eşitlik işleci **tek** `=` işaretidir.', 'In POSIX, the equality operator is a **single** `=`.'),
          ty('source ayar.sh', "bash'te `source` bir dosyayı bu kabukta çalıştırır.", 'In bash, `source` runs a file in this shell.'),
          ty('. ./ayar.sh', 'sh\'de aynı iş **nokta** komutuyla yapılır: `. dosya`. Yol için `./` yaz.', 'In sh, you do the same with the **dot** command: `. file`. Write `./` for the path.'),
          ty('echo $renk', 'Dosyadaki değişken artık bu kabukta.', 'The variable from the file is now in this shell.'),
          quiz(
            'Hangisi sh\'de **çalışır**?',
            'Which one **works** in sh?',
            [['`[[ $x = 1 ]]`', '`[[ $x = 1 ]]`'], ['`[ "$x" = 1 ]`', '`[ "$x" = 1 ]`'], ['`echo {a,b}`', '`echo {a,b}`']],
            1,
            'Doğru. `[ ]` ve tek `=` POSIX yazımıdır. Değişkeni tırnak içine almak da boş değerde hatayı önler.',
            'Correct. `[ ]` and a single `=` are POSIX syntax. Quotes around the variable also prevent an error when the value is empty.',
          ),
        ],
      },
      {
        id: 's3.l2',
        title: t('bash ile sh arasında geçiş', 'Switching between bash and sh'),
        steps: [
          ty('bash', '`bash` yaz. sh\'nin içinde yeni bir bash başlar. İstem değişir.', 'Type `bash`. A new bash starts inside sh. The prompt changes.'),
          ty('echo {1..3}', 'bash\'te süslü parantez açılır.', 'In bash, the braces are expanded.'),
          ty('exit', '`exit` bash\'i kapatır. sh\'ye geri dönersin.', '`exit` closes bash. You come back to sh.', ['logout']),
          ty('echo $0', 'Yine sh\'desin.', 'You are in sh again.'),
          ex(
            'Bir betiğin ilk satırı hangi kabuğun onu çalıştıracağını söyler. Bu satıra **shebang** denir:\n\n- `#!/bin/sh` → dash (POSIX). Her Linux\'ta çalışır.\n- `#!/bin/bash` → bash. bashizm kullanabilirsin.\n\n`sh dosya.sh` yazarsan shebang satırı kullanılmaz: dosyayı sh çalıştırır.',
            'The first line of a script says which shell runs it. This line is called the **shebang**:\n\n- `#!/bin/sh` → dash (POSIX). It works on every Linux.\n- `#!/bin/bash` → bash. You can use bashisms.\n\nIf you type `sh file.sh`, the shebang line is not used: sh runs the file.',
          ),
          quiz(
            'İçinde `[[ ]]` olan bir betiğin ilk satırı ne olmalı?',
            'A script uses `[[ ]]`. What must its first line be?',
            [['`#!/bin/sh`', '`#!/bin/sh`'], ['`#!/bin/bash`', '`#!/bin/bash`'], ['İlk satır önemli değil', 'The first line is not important']],
            1,
            'Doğru. `[[ ]]` bash yazımıdır. Betiği bash çalıştırmalı.',
            'Correct. `[[ ]]` is bash syntax. bash must run the script.',
          ),
        ],
      },
    ],
  },
  // ------------------------------------------------------------ 4
  {
    id: 's4',
    title: t('Betikler', 'Scripts'),
    lessons: [
      {
        id: 's4.l1',
        title: t('İlk betik', 'Your first script'),
        setup: (fs, home) => files(fs, home, { 'selam.sh': [SELAM, 0o644] }),
        steps: [
          ty('cat selam.sh', 'Bir **betik**, komutları sırayla çalıştıran bir metin dosyasıdır. Dosyayı oku. `#` ile başlayan satırlar açıklamadır. `$1` betiğe verilen ilk değerdir.', 'A **script** is a text file that runs commands in order. Read the file. Lines that start with `#` are comments. `$1` is the first value given to the script.'),
          ty('sh selam.sh Ayse', '`sh dosya` betiği çalıştırır. `Ayse` değeri `$1` olur.', '`sh file` runs the script. The value `Ayse` becomes `$1`.'),
          ty('./selam.sh Ali', 'Betiği doğrudan çalıştırmayı dene.', 'Try to run the script directly.'),
          ex(
            '`Permission denied`: dosyanın **çalıştırma izni** yok. Çıkış kodu 126 olur. İzni `chmod +x` verir.',
            '`Permission denied`: the file has no **execute permission**. The exit code is 126. `chmod +x` gives the permission.',
          ),
          ty('chmod +x selam.sh', 'Çalıştırma iznini ver.', 'Give the execute permission.'),
          ty('./selam.sh Ali', 'Şimdi yeniden çalıştır. Sistem ilk satırı (`#!/bin/sh`) okur ve betiği sh ile çalıştırır.', 'Now run it again. The system reads the first line (`#!/bin/sh`) and runs the script with sh.'),
          task(
            'Betiği `Deniz` değeriyle çalıştır.',
            'Run the script with the value `Deniz`.',
            (c) => out(c).includes('Merhaba, Deniz'),
            [['Değeri betik adından sonra yaz.', 'Write the value after the script name.'], ['`./selam.sh Deniz`', '`./selam.sh Deniz`']],
            './selam.sh Deniz',
          ),
          quiz(
            "`./selam.sh` neden `Permission denied` verir?",
            "Why does `./selam.sh` give `Permission denied`?",
            [["Dosyanın çalıştırma izni yoktur", "The file has no execute permission"], ["İlk satır yanlıştır", "The first line is wrong"], ["Dosya yoktur", "The file does not exist"]],
            0,
            "`chmod +x selam.sh` izni verir. İzin olmadan da `sh selam.sh` ile çalıştırabilirsin.",
            "`chmod +x selam.sh` gives the permission. Without it, you can still run `sh selam.sh`.",
          ),
        ],
      },
      {
        id: 's4.l2',
        title: t('Hatalar ve satır numaraları', 'Errors and line numbers'),
        setup: (fs, home) => files(fs, home, { 'hatali.sh': [HATALI] }),
        steps: [
          ty('cat -n hatali.sh', '`cat -n` satır numaralarını da yazar. Betikte 3 satır var.', '`cat -n` also prints the line numbers. The script has 3 lines.'),
          ty('sh hatali.sh', 'Betiği çalıştır. Hata mesajına bak.', 'Run the script. Look at the error message.'),
          ex(
            '`hatali.sh: 2: yanlis_komut: not found` → dosya adı, **satır numarası**, komut ve neden. Hatayı 2. satırda ararsın.\n\nAyrıca dikkat et: hatadan sonra betik **durmadı**. 3. satır da çalıştı. Bir hatada durmak istersen betiğin başına `set -e` yaz.',
            '`hatali.sh: 2: yanlis_komut: not found` → file name, **line number**, command and reason. You look for the error on line 2.\n\nAlso note: the script did **not stop** after the error. Line 3 ran too. If you want it to stop at an error, put `set -e` at the start of the script.',
          ),
          ty('echo $?', '`$?` son komutun **çıkış kodunu** verir. 0 = başarılı. Başka bir sayı = hata. Betiğin kodu son komutunun kodudur.', '`$?` gives the **exit code** of the last command. 0 = success. Any other number = error. The code of a script is the code of its last command.'),
          quiz(
            '`deneme.sh: 14: [: x: unexpected operator` mesajında hata nerededir?',
            'In the message `deneme.sh: 14: [: x: unexpected operator`, where is the error?',
            [['deneme.sh dosyasının 14. satırında', 'On line 14 of deneme.sh'], ['14. komutta', 'In the 14th command'], ['14 saniye sonra', 'After 14 seconds']],
            0,
            'Doğru. dash mesajı: dosya adı, satır numarası, komut ve neden.',
            'Correct. A dash message has: file name, line number, command and reason.',
          ),
        ],
      },
      {
        id: 's4.l3',
        title: t('if, for ve case', 'if, for and case'),
        setup: (fs, home) => files(fs, home, { 'tur.sh': [TUR, 0o755], 'notlar.txt': ['alisveris\n'] }),
        steps: [
          ty('if [ -f notlar.txt ]; then echo var; else echo yok; fi', '`if` bir komutun sonucuna bakar. `[ -f dosya ]` dosya varsa başarılıdır. `fi` (if\'in tersi) bloğu bitirir.', '`if` looks at the result of a command. `[ -f file ]` succeeds when the file exists. `fi` (if backwards) ends the block.'),
          ty('for s in 1 2 3; do echo "sayi $s"; done', '`for` bir listedeki her değer için komutları çalıştırır. `done` döngüyü bitirir.', '`for` runs the commands for each value in a list. `done` ends the loop.'),
          ty('cat tur.sh', 'Bu betik `case` kullanır. `case`, bir değeri kalıplarla karşılaştırır. Her kalıp `)` ile, her kol `;;` ile biter. `esac` (case\'in tersi) bloğu bitirir.', 'This script uses `case`. `case` compares a value with patterns. Each pattern ends with `)`, each branch with `;;`. `esac` (case backwards) ends the block.'),
          ty('./tur.sh a.txt b.sh c.png', '`"$@"` betiğe verilen bütün değerlerdir. Betiği üç adla çalıştır.', '`"$@"` is all the values given to the script. Run the script with three names.'),
          task(
            '`notlar.txt` dosyası varsa ekrana `tamam` yazan tek satırlık bir `if` komutu yaz.',
            'Write a one-line `if` command that prints `tamam` if the file `notlar.txt` exists.',
            (c) => c.runs.some((r) => /^\s*if\b/.test(r.line)) && out(c).includes('tamam'),
            [['Biçim: `if KOŞUL; then KOMUT; fi`', 'Form: `if CONDITION; then COMMAND; fi`'], ['`if [ -f notlar.txt ]; then echo tamam; fi`', '`if [ -f notlar.txt ]; then echo tamam; fi`']],
            'if [ -f notlar.txt ]; then echo tamam; fi',
          ),
          quiz(
            "`fi` ve `esac` ne yapar?",
            "What do `fi` and `esac` do?",
            [["Döngüyü yeniden başlatır", "They restart the loop"], ["Hata iletisi yazar", "They print an error message"], ["`if` ve `case` bloklarını bitirir", "They end the `if` and `case` blocks"]],
            2,
            "`fi` `if` sözcüğünün, `esac` `case` sözcüğünün tersidir. `for` döngüsünü `done` bitirir.",
            "`fi` is `if` backwards, `esac` is `case` backwards. `done` ends a `for` loop.",
          ),
        ],
      },
    ],
  },
];

// practice lessons: a real job with known commands, hints after some tries
SH.find((m) => m.id === 's1')!.lessons.push(downloadsPractice('s1.c1', { shell: 'sh (dash)', look: 'ls -R ~/indirilenler', wild: WILD_SHELL }));
SH.find((m) => m.id === 's4')!.lessons.push(logsPractice('s4.c1', posixLogKit('sh (dash)')));
