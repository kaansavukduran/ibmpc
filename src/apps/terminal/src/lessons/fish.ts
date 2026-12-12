// The fish path: the friendly interactive shell (fish 3.7), and how it differs from bash.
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
const fishVar = (c: CheckCtx, name: string): string[] | undefined => (c.sh as any).getList?.(name);

const files = (fs: VFS, home: string, map: Record<string, [string, number?]>) => {
  for (const [p, [content, mode]] of Object.entries(map)) {
    const full = `${home}/${p}`;
    fs.mkdir(full.slice(0, full.lastIndexOf('/')), true);
    fs.writeFile(full, content);
    if (mode) fs.lookup(full)!.mode = mode;
  }
};

const SELAM_FISH = `#!/usr/bin/fish
# selam.fish: greets each name
for ad in $argv
    echo "Merhaba, $ad"
end
`;

export const FISH: Module[] = [
  // ------------------------------------------------------------ 0
  {
    id: 'f0',
    title: t("fish'e giriş", 'Getting started with fish'),
    lessons: [
      {
        id: 'f0.l1',
        title: t('fish nedir?', 'What is fish?'),
        steps: [
          ex(
            "Bu pencerede **fish** çalışıyor. Ad, \"friendly interactive shell\" (dost canlısı etkileşimli kabuk) sözlerinden gelir.\n\nfish açılınca bir **karşılama** yazar. İstem `kaan@kadikoy ~>` biçimindedir. `~` ev klasörünü gösterir.\n\nfish, **POSIX** kabuğu değildir. POSIX, Unix benzeri sistemlerin ortak kurallarıdır. fish'in bazı kuralları bash ve sh'den farklıdır. Bu yolda bu farkları öğreneceksin.",
            'This window runs **fish**. The name comes from the words "friendly interactive shell".\n\nWhen fish starts, it writes a **greeting**. The prompt looks like `kaan@kadikoy ~>`. `~` shows the home folder.\n\nfish is not a **POSIX** shell. POSIX is the set of common rules for Unix-like systems. Some rules of fish are different from bash and sh. On this path you learn these differences.',
          ),
          ty('echo $FISH_VERSION', '`$FISH_VERSION` fish sürümünü verir. Yaz ve Enter tuşuna bas.', '`$FISH_VERSION` gives the fish version. Type it and press Enter.'),
          ty('echo $SHELL', '`$SHELL` giriş kabuğunu gösterir. Bu kullanıcının giriş kabuğu fish\'tir.', '`$SHELL` shows the login shell. The login shell of this user is fish.'),
          quiz(
            'fish hangi tür kabuktur?',
            'What kind of shell is fish?',
            [['POSIX kabuğu, bash ile aynı', 'A POSIX shell, the same as bash'], ['Etkileşimli kullanım için yapılmış, POSIX olmayan bir kabuk', 'A shell made for interactive use, not POSIX'], ['Yalnız Windows kabuğu', 'A Windows-only shell']],
            1,
            "Doğru. fish günlük terminal kullanımını kolaylaştırır. Kuralları bash'ten farklıdır.",
            'Correct. fish makes daily terminal use easier. Its rules are different from bash.',
          ),
        ],
      },
      {
        id: 'f0.l2',
        title: t('Renkler ve öneriler', 'Colors and suggestions'),
        steps: [
          ex(
            "fish yazdığın satırı **renklendirir**:\n\n- **Mavi**: geçerli bir komut.\n- **Kırmızı**: fish bu adda bir komut bulamadı.\n- **Camgöbeği**: komutun argümanları.\n- **Altı çizili**: var olan bir dosya veya klasör adı.\n\nBöylece Enter tuşuna basmadan önce yazım hatasını görürsün.",
            'fish **colors** the line you type:\n\n- **Blue**: a valid command.\n- **Red**: fish found no command with this name.\n- **Cyan**: the arguments of the command.\n- **Underlined**: the name of a file or folder that exists.\n\nThus you see a typing error before you press Enter.',
          ),
          ty('echo merhaba', 'Yazarken rengin değişmesine bak. `ec` kırmızıdır, `echo` mavidir. Sonra Enter tuşuna bas.', 'Look at the color while you type. `ec` is red, `echo` is blue. Then press Enter.'),
          ex(
            "fish yazdığın metne uyan eski bir komutu **gri** olarak gösterir. Bu bir **otomatik öneridir** (autosuggestion).\n\nÖneriyi almak için **→** (sağ ok) tuşuna bas. **Ctrl+F** ve **End** tuşları da öneriyi alır.",
            'fish shows an old command that matches your text in **grey**. This is an **autosuggestion**.\n\nTo take the suggestion, press **→** (Right arrow). **Ctrl+F** and **End** also take the suggestion.',
          ),
          key('right', '→', '`ec` yaz. Gri `ho merhaba` görünür. **→** tuşuna bas.', 'Type `ec`. A grey `ho merhaba` appears. Press **→**.'),
          ex(
            '**Tab** tuşu adı tamamlar. Birden çok eşleşme varsa fish satırın altında bir **liste** açar. Ortak başlangıç kalın ve altı çizili görünür.\n\nTab tuşuna tekrar basınca liste içinde ilerlersin. Seçimi Enter ile al.',
            'The **Tab** key completes a name. If there are several matches, fish opens a **list** below the line. The common start is bold and underlined.\n\nPress Tab again to move through the list. Take the selection with Enter.',
          ),
          key('tab', 'Tab', '`cd D` yaz ve **Tab** tuşuna iki kez bas.', 'Type `cd D` and press **Tab** two times.'),
          key('ctrl-c', 'Ctrl+C', 'Satırı iptal etmek için **Ctrl+C** tuşlarına bas. fish satırın sonuna `^C` yazar ve yeni bir istem açar.', 'To cancel the line, press **Ctrl+C**. fish writes `^C` at the end of the line and opens a new prompt.'),
          quiz(
            'Gri öneriyi hangi tuş alır?',
            'Which key takes the grey suggestion?',
            [['Tab', 'Tab'], ['→ (sağ ok)', '→ (Right arrow)'], ['Esc', 'Esc']],
            1,
            'Doğru. → öneriyi alır. Tab ise adı tamamlar.',
            'Correct. → takes the suggestion. Tab completes a name.',
          ),
        ],
      },
    ],
  },
  // ------------------------------------------------------------ 1
  {
    id: 'f1',
    title: t('Klasörler ve dosyalar', 'Folders and files'),
    lessons: [
      {
        id: 'f1.l1',
        title: t('Gezinme', 'Moving around'),
        steps: [
          ty('mkdir -p projeler/web', 'İç içe iki klasör yap. `-p` üst klasörü de yapar.', 'Make two nested folders. `-p` also makes the parent folder.'),
          ty('cd projeler/web', 'Yeni klasöre gir. İstemdeki yola bak.', 'Go into the new folder. Look at the path in the prompt.'),
          ex(
            "İstem `~/p/web` yazar. fish yolu **kısaltır**: son klasör tam görünür, öncekiler yalnız ilk harfleriyle görünür. Bu işi `prompt_pwd` fonksiyonu yapar.\n\nTam yolu görmek için `pwd` kullan.",
            'The prompt shows `~/p/web`. fish **shortens** the path: the last folder shows in full, the folders before it show only their first letter. The function `prompt_pwd` does this.\n\nTo see the full path, use `pwd`.',
          ),
          ty('pwd', 'Tam yolu yaz.', 'Print the full path.'),
          ty('..', "fish'te bir klasör yolunu komut gibi yazabilirsin. `..` yaz: fish üst klasöre geçer. Buna **örtük cd** (implicit cd) denir.", 'In fish you can write a folder path as a command. Type `..`: fish goes to the parent folder. This is called **implicit cd**.'),
          ty('cd -', '`cd -` bir önceki klasöre döner.', '`cd -` goes back to the previous folder.'),
          ty('dirh', '`dirh` klasör geçmişini gösterir. Altı çizili satır şu anki klasördür.', '`dirh` shows the folder history. The underlined line is the current folder.'),
          ty('cd', 'Argümansız `cd` ev klasörüne döner.', '`cd` without an argument goes back to the home folder.'),
          quiz(
            'fish\'te `Documents/` yazıp Enter tuşuna basarsan ne olur?',
            'In fish, what happens when you type `Documents/` and press Enter?',
            [['Hata: komut bulunamadı', 'An error: command not found'], ['fish Documents klasörüne geçer', 'fish goes into the Documents folder'], ['Klasör silinir', 'The folder is deleted']],
            1,
            "Doğru. `/` ile biten bir klasör yolu örtük cd yapar. Yalnız `Documents` yazarsan fish onu bir komut adı sayar.",
            'Correct. A folder path that ends with `/` does an implicit cd. If you write only `Documents`, fish takes it as a command name.',
          ),
        ],
      },
      {
        id: 'f1.l2',
        title: t('Dosyalar ve yönlendirme', 'Files and redirection'),
        steps: [
          ty('echo elma > meyve.txt', '`>` çıktıyı bir dosyaya yazar. Dosya varsa içeriğini siler.', '`>` writes the output to a file. If the file exists, it deletes its content.'),
          ty('echo armut >> meyve.txt', '`>>` çıktıyı dosyanın sonuna ekler.', '`>>` adds the output to the end of the file.'),
          ty('cat meyve.txt', 'Dosyayı oku.', 'Read the file.'),
          ty('ls *.txt', '`*` her metne uyar. `*.txt` adı `.txt` ile biten dosyaları seçer.', '`*` matches any text. `*.txt` selects the files whose names end with `.txt`.'),
          ty('ls *.xyz', 'Hiçbir dosyaya uymayan bir desen dene.', 'Try a pattern that matches no file.'),
          ex(
            "fish komutu **çalıştırmaz** ve `No matches for wildcard` yazar. Alttaki `^~~~^` işaretleri hatalı yeri gösterir.\n\nbash bu durumda deseni olduğu gibi `ls` komutuna verir. Sonra `ls` kendi hatasını yazar.",
            'fish does **not** run the command and writes `No matches for wildcard`. The marks `^~~~^` below show the wrong part.\n\nIn this case bash gives the pattern unchanged to `ls`. Then `ls` writes its own error.',
          ),
          task(
            '`notlar.txt` adlı bir dosya yap. İçine `fish` kelimesini yaz.',
            'Make a file named `notlar.txt`. Write the word `fish` into it.',
            (c) => (c.read('notlar.txt') ?? '').includes('fish'),
            [['`echo` ve `>` kullan.', 'Use `echo` and `>`.']],
            'echo fish > notlar.txt',
          ),
          quiz(
            "fish'te `ls *.xyz` hiçbir dosyaya uymazsa ne olur?",
            "In fish, what happens when `ls *.xyz` matches no file?",
            [["fish komutu çalıştırmaz ve `No matches for wildcard` yazar", "fish does not run the command and prints `No matches for wildcard`"], ["`ls`, `*.xyz` metnini dosya adı olarak alır", "`ls` gets the text `*.xyz` as a file name"], ["`ls` bütün dosyaları listeler", "`ls` lists all files"]],
            0,
            "İkinci davranış bash davranışıdır: bash eşleşmeyen deseni olduğu gibi komuta verir.",
            "The second answer is what bash does: bash gives the pattern to the command as it is.",
          ),
        ],
      },
    ],
  },
  // ------------------------------------------------------------ 2
  {
    id: 'f2',
    title: t('Değişkenler ve listeler', 'Variables and lists'),
    lessons: [
      {
        id: 'f2.l1',
        title: t('set komutu', 'The set command'),
        steps: [
          ex(
            "bash'te değişken `ad=değer` ile yapılır. fish'te her değişken **`set`** komutu ile yapılır:\n\n`set ad değer`",
            'In bash you make a variable with `name=value`. In fish you make every variable with the **`set`** command:\n\n`set name value`',
          ),
          ty('set sehir Istanbul', '`sehir` adlı bir değişken yap.', 'Make a variable named `sehir`.'),
          ty('echo $sehir', 'Değeri `$` ile oku.', 'Read the value with `$`.'),
          ty('sehir=Ankara', 'bash yazımını dene.', 'Try the bash form.'),
          ex(
            "fish bu satırı çalıştırmaz. Hata mesajı doğru komutu da söyler: `set sehir Ankara`.",
            'fish does not run this line. The error message also gives the correct command: `set sehir Ankara`.',
          ),
          ty('set -x RENK mavi', '`-x` değişkeni **dışa aktarır** (export). Böylece fish\'in başlattığı programlar da onu görür.', '`-x` **exports** the variable. Then the programs that fish starts also see it.'),
          ty('env | grep RENK', '`env` dışa aktarılan değişkenleri listeler.', '`env` lists the exported variables.'),
          ty('set -e sehir', '`-e` değişkeni siler (erase).', '`-e` deletes (erases) the variable.'),
          task(
            '`meslek` adlı bir değişken yap. Değeri `yazilimci` olsun.',
            'Make a variable named `meslek`. Its value must be `yazilimci`.',
            (c) => (fishVar(c, 'meslek') ?? []).join(' ') === 'yazilimci',
            [['`set ad değer` biçimini kullan.', 'Use the form `set name value`.']],
            'set meslek yazilimci',
          ),
          quiz(
            "fish'te bir değişken nasıl oluşturulur?",
            "In fish, how do you make a variable?",
            [["`sehir=Ankara`", "`sehir=Ankara`"], ["`set sehir Ankara`", "`set sehir Ankara`"], ["`let sehir = Ankara`", "`let sehir = Ankara`"]],
            1,
            "fish her değişkeni `set` ile yapar. `-x` dışa aktarır, `-e` siler. `let` Nushell biçimidir.",
            "fish makes every variable with `set`. `-x` exports, `-e` erases. `let` is the Nushell form.",
          ),
        ],
      },
      {
        id: 'f2.l2',
        title: t('Listeler', 'Lists'),
        steps: [
          ex(
            "fish'te her değişken bir **listedir**. `set` komutuna birden çok değer verirsen her değer ayrı bir öğe olur.\n\nÖğeleri `[1]`, `[2]` ile seçersin. Sayma **1'den** başlar. `[-1]` son öğedir.",
            'In fish every variable is a **list**. If you give several values to `set`, each value becomes a separate item.\n\nYou select items with `[1]`, `[2]`. Counting starts at **1**. `[-1]` is the last item.',
          ),
          ty('set meyveler elma armut kiraz', 'Üç öğeli bir liste yap.', 'Make a list with three items.'),
          ty('echo $meyveler[2]', 'İkinci öğeyi oku.', 'Read the second item.'),
          ty('echo $meyveler[-1]', 'Son öğeyi oku.', 'Read the last item.'),
          ty('count $meyveler', '`count` öğeleri sayar.', '`count` counts the items.'),
          ty('for m in $meyveler; echo $m; end', '`for` her öğe için gövdeyi çalıştırır. fish döngüyü `end` ile kapatır. `do` ve `done` yoktur.', '`for` runs the body for each item. fish closes the loop with `end`. There is no `do` and no `done`.'),
          ty('echo $PATH', '`PATH` da bir listedir. bash iki nokta (`:`) ile ayırır. fish her klasörü ayrı bir öğe olarak tutar.', '`PATH` is also a list. bash separates it with colons (`:`). fish keeps each folder as a separate item.'),
          task(
            '`renkler` adlı bir liste yap. Öğeleri `kirmizi`, `yesil` ve `mavi` olsun.',
            'Make a list named `renkler`. Its items must be `kirmizi`, `yesil` and `mavi`.',
            (c) => (fishVar(c, 'renkler') ?? []).join(' ') === 'kirmizi yesil mavi',
            [['`set` komutuna üç değer ver.', 'Give three values to `set`.']],
            'set renkler kirmizi yesil mavi',
          ),
          quiz(
            "`set meyveler elma armut kiraz` sonrasında `echo $meyveler[1]` ne yazar?",
            "After `set meyveler elma armut kiraz`, what does `echo $meyveler[1]` print?",
            [["`armut`", "`armut`"], ["`kiraz`", "`kiraz`"], ["`elma`", "`elma`"]],
            2,
            "fish listeleri 1'den sayar. `[-1]` son öğedir.",
            "fish counts list items from 1. `[-1]` is the last item.",
          ),
        ],
      },
      {
        id: 'f2.l3',
        title: t('$status ve komut çıktısı', '$status and command output'),
        steps: [
          ty('false', '`false` her zaman başarısız olur. İstemde kırmızı `[1]` görünür: bu son komutun **çıkış kodudur**.', '`false` always fails. A red `[1]` appears in the prompt: this is the **exit code** of the last command.'),
          ty('echo $status', "fish'te çıkış kodu `$status` değişkenindedir. 0 başarı demektir.", 'In fish the exit code is in the variable `$status`. 0 means success.'),
          ty('echo $?', "bash yazımı olan `$?` değişkenini dene.", 'Try `$?`, the bash form.'),
          ex(
            'fish `$?` kullanmaz ve doğru adı söyler: `$status`. Hata satırı komut satırında kalır. Satırı düzelt ya da **Ctrl+C** ile sil.',
            'fish does not use `$?` and gives the correct name: `$status`. The wrong line stays on the command line. Correct the line or delete it with **Ctrl+C**.',
          ),
          ty('echo (pwd)', "Bir komutun çıktısını kullanmak için onu parantez içine yaz. bash'teki `$(...)` fish 3.4'ten beri de çalışır.", 'To use the output of a command, write it in parentheses. The bash form `$(...)` also works since fish 3.4.'),
          task(
            '`ls` komutunun satır sayısını `n` değişkenine yaz. Bunun için `(ls | count)` kullan.',
            'Put the line count of `ls` into the variable `n`. Use `(ls | count)` for this.',
            (c) => Number((fishVar(c, 'n') ?? [])[0]) > 0,
            [['`set n (...)` biçimini kullan.', 'Use the form `set n (...)`.']],
            'set n (ls | count)',
          ),
          quiz(
            "fish'te son komutun çıkış kodu hangi değişkendedir?",
            "In fish, which variable holds the exit code of the last command?",
            [["`$status`", "`$status`"], ["`$?`", "`$?`"], ["`$exit`", "`$exit`"]],
            0,
            "`$?` bash biçimidir; fish onu kullanmaz ve doğru adı söyler.",
            "`$?` is the bash form; fish does not use it and gives the correct name.",
          ),
        ],
      },
    ],
  },
  // ------------------------------------------------------------ 3
  {
    id: 'f3',
    title: t('Koşullar, fonksiyonlar, araçlar', 'Conditions, functions, tools'),
    lessons: [
      {
        id: 'f3.l1',
        title: t('and, or, if ve switch', 'and, or, if and switch'),
        steps: [
          ty('test -d Documents; and echo var', '`and` önceki komut başarılı olursa çalışır. `or` önceki komut başarısız olursa çalışır.', '`and` runs if the previous command succeeds. `or` runs if the previous command fails.'),
          ty('true && echo evet', "bash'teki `&&` ve `||` fish 3.0'dan beri de çalışır.", 'The bash forms `&&` and `||` also work since fish 3.0.'),
          ty('if test -f meyve.txt; echo var; else; echo yok; end', "fish'te `if` bloğu `end` ile biter. `then` ve `fi` yoktur.", 'In fish an `if` block ends with `end`. There is no `then` and no `fi`.'),
          ty('switch elma; case elma armut; echo meyve; case "*"; echo bilinmiyor; end', "`switch` bash'teki `case` komutunun karşılığıdır. Her `case` bir veya daha çok desen alır.", "`switch` is the fish form of bash's `case`. Each `case` takes one or more patterns."),
          quiz(
            "fish'te bir `if` bloğunu hangi kelime kapatır?",
            'In fish, which word closes an `if` block?',
            [['fi', 'fi'], ['end', 'end'], ['done', 'done']],
            1,
            "Doğru. fish'te her blok (`if`, `for`, `while`, `function`, `switch`, `begin`) `end` ile biter.",
            'Correct. In fish every block (`if`, `for`, `while`, `function`, `switch`, `begin`) ends with `end`.',
          ),
        ],
      },
      {
        id: 'f3.l2',
        title: t('Fonksiyonlar', 'Functions'),
        steps: [
          ex(
            "Bir **fonksiyon**, bir ad altında saklanan komutlardır. fish'te argümanlar `$argv` listesindedir. bash'teki `$1` yerine `$argv[1]` kullanılır.",
            'A **function** is a set of commands stored under a name. In fish the arguments are in the list `$argv`. Instead of bash\'s `$1`, you use `$argv[1]`.',
          ),
          ty('function selam; echo "Merhaba $argv[1]"; end', '`selam` adlı bir fonksiyon yap.', 'Make a function named `selam`.'),
          ty('selam Ali', 'Fonksiyonu bir argüman ile çalıştır.', 'Run the function with an argument.'),
          ty('functions selam', '`functions` fonksiyonun metnini gösterir. fish metni satırlara böler ve girintiler.', '`functions` shows the text of the function. fish splits the text into lines and indents it.'),
          ty('funcsave selam', '`funcsave` fonksiyonu `~/.config/fish/functions/` klasörüne kaydeder. Yeni fish pencereleri onu oradan yükler.', '`funcsave` saves the function in the folder `~/.config/fish/functions/`. New fish windows load it from there.'),
          ty('type ls', "fish'te `ls` bile bir fonksiyondur. Kendisi `command ls` komutunu çalıştırır.", 'In fish even `ls` is a function. It runs the command `command ls`.'),
          task(
            '`ikile` adlı bir fonksiyon yap. Fonksiyon aldığı metni iki kez yazsın. Sonra `ikile fish` komutunu çalıştır.',
            'Make a function named `ikile`. The function must write its text two times. Then run `ikile fish`.',
            (c) => /fish[\s\S]*fish/.test(out(c)) && !!(c.sh as any).fishFuncs?.has('ikile'),
            [
              ['`function ikile; ...; end` biçimini kullan.', 'Use the form `function ikile; ...; end`.'],
              ['Gövdede `echo $argv $argv` kullanabilirsin.', 'In the body you can use `echo $argv $argv`.'],
            ],
            'function ikile; echo $argv $argv; end\nikile fish',
          ),
          quiz(
            "fish fonksiyonunda ilk argüman nasıl okunur?",
            "In a fish function, how do you read the first argument?",
            [["`$1`", "`$1`"], ["`$argv[1]`", "`$argv[1]`"], ["`$arg`", "`$arg`"]],
            1,
            "Argümanlar `$argv` listesindedir. `$1` bash biçimidir.",
            "The arguments are in the list `$argv`. `$1` is the bash form.",
          ),
        ],
      },
      {
        id: 'f3.l3',
        title: t('string ve math', 'string and math'),
        steps: [
          ex(
            "fish metin işleri için tek bir komut kullanır: **`string`**. Hesap için **`math`** kullanır. bash'teki `${#x}`, `${x/a/b}` ve `$((...))` biçimleri fish'te yoktur.",
            'fish uses one command for text jobs: **`string`**. For arithmetic it uses **`math`**. The bash forms `${#x}`, `${x/a/b}` and `$((...))` do not exist in fish.',
          ),
          ty('string upper merhaba', '`string upper` metni büyük harfe çevirir.', '`string upper` changes the text to capital letters.'),
          ty('string length merhaba', '`string length` harf sayısını verir.', '`string length` gives the number of letters.'),
          ty('string replace elma armut "elma suyu"', '`string replace` bir metni başka bir metinle değiştirir.', '`string replace` replaces a text with another text.'),
          ty('string split , a,b,c', '`string split` metni bir ayraçtan böler. Her parça ayrı bir satıra gider.', '`string split` splits the text at a separator. Each part goes to a separate line.'),
          ty("math '3 + 4 * 2'", '`math` bir ifadeyi hesaplar. `*` işaretini tırnak içine al. Yoksa fish onu bir dosya deseni sayar.', '`math` calculates an expression. Put `*` in quotes. If not, fish takes it as a file pattern.'),
          ty('math 10 / 4', '`math` ondalık sonuç da verir. bash\'teki `$((10 / 4))` sonucu 2\'dir.', '`math` also gives decimal results. In bash, `$((10 / 4))` gives 2.'),
          task(
            '`string` ile `kadikoy` kelimesini büyük harfe çevir.',
            'Use `string` to change the word `kadikoy` to capital letters.',
            (c) => out(c).includes('KADIKOY'),
            [['`string upper` kullan.', 'Use `string upper`.']],
            'string upper kadikoy',
          ),
          quiz(
            "fish'te `math 10 / 4` ne yazar?",
            "In fish, what does `math 10 / 4` print?",
            [["`2`", "`2`"], ["Hata", "An error"], ["`2.5`", "`2.5`"]],
            2,
            "`math` ondalık sonuç verir. bash `$((10 / 4))` ile `2` verir.",
            "`math` gives decimal results. bash gives `2` with `$((10 / 4))`.",
          ),
        ],
      },
    ],
  },
  // ------------------------------------------------------------ 4
  {
    id: 'f4',
    title: t("Kısaltmalar ve bash'ten farklar", 'Abbreviations and differences from bash'),
    lessons: [
      {
        id: 'f4.l1',
        title: t('abbr ve alias', 'abbr and alias'),
        steps: [
          ex(
            "Bir **kısaltma** (abbreviation), kısa bir kelimeyi uzun bir komuta çevirir. fish kısaltmayı Boşluk veya Enter tuşuna bastığında **satırda açar**. Böylece çalışacak tam komutu görürsün ve geçmişe tam komut kaydedilir.",
            'An **abbreviation** changes a short word into a long command. fish **expands** the abbreviation on the line when you press Space or Enter. Thus you see the full command that runs, and the history records the full command.',
          ),
          ty("abbr -a l 'ls -la'", '`l` adlı bir kısaltma yap.', 'Make an abbreviation named `l`.'),
          ty('l', '`l` yaz ve Enter tuşuna bas. fish satırı `ls -la` yapar ve çalıştırır.', 'Type `l` and press Enter. fish changes the line to `ls -la` and runs it.', ['ls -la']),
          ty('abbr', 'Argümansız `abbr` tüm kısaltmaları listeler.', '`abbr` without arguments lists all abbreviations.'),
          ty("alias ll2 'ls -l'", "`alias` da çalışır. fish onu bir fonksiyona çevirir. Kısaltmadan farklı olarak satırda açılmaz.", '`alias` also works. fish changes it into a function. Different from an abbreviation, it does not expand on the line.'),
          quiz(
            'Kısaltma ile alias arasındaki fark nedir?',
            'What is the difference between an abbreviation and an alias?',
            [['Fark yoktur', 'There is no difference'], ['Kısaltma satırda tam komuta açılır, alias açılmaz', 'An abbreviation expands to the full command on the line, an alias does not'], ['alias yalnız bash\'te çalışır', 'alias works only in bash']],
            1,
            'Doğru. Kısaltmada geçmişte ve ekranda tam komutu görürsün.',
            'Correct. With an abbreviation you see the full command on the screen and in the history.',
          ),
        ],
      },
      {
        id: 'f4.l2',
        title: t('fish betikleri ve bash', 'fish scripts and bash'),
        setup: (fs, home) => files(fs, home, { 'selam.fish': [SELAM_FISH, 0o755] }),
        steps: [
          ty('cat selam.fish', 'Bir fish betiğine bak. İlk satır (`#!/usr/bin/fish`) betiği fish\'in çalıştıracağını söyler.', 'Look at a fish script. The first line (`#!/usr/bin/fish`) tells that fish runs the script.'),
          ty('./selam.fish Ali Ayse', 'Betiği iki argüman ile çalıştır.', 'Run the script with two arguments.'),
          ty('export EDITOR=nano', "bash'teki `export AD=değer` fish'te de çalışır. fish bunu `set -gx` komutuna çevirir.", 'The bash form `export NAME=value` also works in fish. fish changes it to `set -gx`.'),
          ty("bash -c 'echo $0'", 'Bir bash betiğini fish içinden çalıştırmak için `bash` programını kullan. Tek tırnak, `$0` işaretini fish\'ten korur.', 'To run a bash script from fish, use the `bash` program. The single quotes protect `$0` from fish.'),
          ex(
            "Özet:\n\n- Etkileşimli kullanım için fish kolaydır: renkler, gri öneriler, Tab listesi.\n- Başka bilgisayarlarda da çalışması gereken betikleri **sh** veya **bash** ile yaz. fish çoğu sunucuda kurulu değildir.\n- fish betiklerinde `#!/usr/bin/fish` veya `#!/usr/bin/env fish` kullan.",
            'Summary:\n\n- fish is easy for interactive use: colors, grey suggestions, the Tab list.\n- Write scripts that must also run on other computers with **sh** or **bash**. fish is not installed on most servers.\n- In fish scripts, use `#!/usr/bin/fish` or `#!/usr/bin/env fish`.',
          ),
          quiz(
            'Birçok sunucuda çalışacak bir betik için hangi kabuk daha güvenlidir?',
            'For a script that must run on many servers, which shell is safer?',
            [['fish', 'fish'], ['sh (POSIX)', 'sh (POSIX)'], ['Fark etmez', 'It does not matter']],
            1,
            'Doğru. sh her Unix benzeri sistemde vardır. fish çoğu zaman ayrıca kurulur.',
            'Correct. sh is on every Unix-like system. fish usually must be installed separately.',
          ),
        ],
      },
    ],
  },
];

// practice lessons: a real job with known commands, hints after some tries
FISH.find((m) => m.id === 'f1')!.lessons.push(downloadsPractice('f1.c1', { shell: 'fish', look: 'ls -R ~/indirilenler', wild: { tr: 'fish jokeri komut çalışmadan önce açar: `mv` artık `deniz.jpg` ve `tatil.jpg` adlarını görür. Eşleşen dosya yoksa fish komutu hiç çalıştırmaz ve hata verir.', en: 'fish expands the wildcard before the command runs: `mv` sees the names `deniz.jpg` and `tatil.jpg`. If no file matches, fish does not run the command and gives an error.' } }));
FISH.find((m) => m.id === 'f4')!.lessons.push(logsPractice('f4.c1', posixLogKit('fish')));
