// The Nushell path: a shell where commands give structured data (tables, records, lists).
// The expected output follows the Nushell book and the docs of version 0.117.
import type { Module, Step, CheckCtx } from './types';
import type { T } from '../i18n';
import type { VFS } from '../shell/vfs';
import { downloadsPractice, WILD_SHELL, logsPractice } from './practice';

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
const ok = (c: CheckCtx) => c.runs.length > 0 && c.runs.every((r) => r.code === 0);
/** the value of a Nushell variable as plain JS data */
const nuVar = (c: CheckCtx, name: string): unknown => (c.sh as any).varJs?.(name);

const files = (fs: VFS, home: string, map: Record<string, string>) => {
  for (const [p, content] of Object.entries(map)) {
    const full = `${home}/${p}`;
    fs.mkdir(full.slice(0, full.lastIndexOf('/')), true);
    fs.writeFile(full, content);
  }
};

const KISILER = 'ad,sehir,yas\nAli,Istanbul,34\nAyse,Ankara,28\nMehmet,Izmir,45\nZeynep,Istanbul,22\nCan,Bursa,31\n';
const SEHIRLER = `[
  {"ad": "Istanbul", "nufus": 15655924, "bolge": "Marmara"},
  {"ad": "Ankara", "nufus": 5803482, "bolge": "Ic Anadolu"},
  {"ad": "Izmir", "nufus": 4479525, "bolge": "Ege"},
  {"ad": "Bursa", "nufus": 3238618, "bolge": "Marmara"}
]
`;

export const NU: Module[] = [
  // ------------------------------------------------------------ 0
  {
    id: 'n0',
    title: t("Nushell'e giriş", 'Getting started with Nushell'),
    lessons: [
      {
        id: 'n0.l1',
        title: t('Nushell nedir?', 'What is Nushell?'),
        steps: [
          ex(
            "Bu pencerede **Nushell** çalışıyor. Komutun adı `nu`'dur.\n\nbash'te komutlar **metin** verir. Nushell'de komutlar **yapılı veri** verir: **tablo**, **kayıt** (record) ve **liste**. Bu yüzden bir sütunu seçmek veya satırları süzmek için metin kesmen gerekmez.\n\nNushell açılınca bir **karşılama** yazar. İstem `~>` biçimindedir. Sağda tarih ve saat görünür.",
            "This window runs **Nushell**. The name of the command is `nu`.\n\nIn bash, commands give **text**. In Nushell, commands give **structured data**: **tables**, **records** and **lists**. Thus you do not cut text to select a column or to filter rows.\n\nWhen Nushell starts, it writes a **welcome banner**. The prompt looks like `~>`. The date and the time show on the right.",
          ),
          ty('ls', '`ls` klasördeki öğeleri listeler. Çıktı bir **tablodur**: `#` satır numarası, sonra `name`, `type`, `size` ve `modified` sütunları.', '`ls` lists the items in the folder. The output is a **table**: `#` is the row number, then the columns `name`, `type`, `size` and `modified`.'),
          ty('ls | describe', '`describe` verinin **türünü** yazar. `ls` bir `table` verir. Her sütunun türü de görünür.', '`describe` writes the **type** of the data. `ls` gives a `table`. The type of each column shows too.'),
          ty('version | get version', '`version` bir kayıt verir. `get version` bu kayıttan bir alanı alır.', '`version` gives a record. `get version` takes one field from this record.'),
          quiz(
            "Nushell'de `ls` ne verir?",
            'In Nushell, what does `ls` give?',
            [['Düz metin satırları', 'Lines of plain text'], ['Sütunları olan bir tablo', 'A table with columns'], ['Yalnız dosya adlarının sayısı', 'Only the number of file names']],
            1,
            'Doğru. `ls` bir tablo verir. Sonraki komut bu tabloyu sütun ve satırlarıyla alır.',
            'Correct. `ls` gives a table. The next command gets this table with its columns and rows.',
          ),
        ],
      },
      {
        id: 'n0.l2',
        title: t('Renkler, ipuçları ve Tab', 'Colors, hints and Tab'),
        steps: [
          ex(
            'Nushell yazdığın satırı **renklendirir**:\n\n- **Kalın camgöbeği**: Nushell\'in iç komutu (örnek: `ls`).\n- **Yeşil**: metin (string).\n- **Mor**: sayı ve değişken.\n- **Kalın mavi**: bayrak (örnek: `--all`).\n\nBöylece Enter tuşuna basmadan önce satırı kontrol edersin.',
            "Nushell **colors** the line you type:\n\n- **Bold cyan**: a built-in command of Nushell (example: `ls`).\n- **Green**: a text value (string).\n- **Purple**: a number and a variable.\n- **Bold blue**: a flag (example: `--all`).\n\nThus you check the line before you press Enter.",
          ),
          ty('echo "merhaba"', 'Bir metin yaz. Tırnak içindeki metin yeşil görünür.', 'Write a text. The text in quotes shows in green.'),
          ex(
            'Nushell geçmişteki bir komutu **gri** bir **ipucu** (hint) olarak gösterir. İpucu, yazdığın metinle başlayan son komuttur.\n\nİpucunu almak için **→** (sağ ok) tuşuna bas.',
            'Nushell shows a command from the history as a grey **hint**. The hint is the last command that starts with the text you typed.\n\nTo take the hint, press **→** (Right arrow).',
          ),
          key('right', '→', '`ec` yaz. Gri `ho "merhaba"` görünür. **→** tuşuna bas.', 'Type `ec`. A grey `ho "merhaba"` appears. Press **→**.'),
          ex(
            '**Tab** tuşu adı tamamlar. Birden çok eşleşme varsa Nushell satırın altında yeşil bir **menü** açar. İlk seçenek seçili olur.\n\nTab tuşuna tekrar basınca menüde ilerlersin. Seçimi Enter ile al.',
            'The **Tab** key completes a name. If there are several matches, Nushell opens a green **menu** below the line. The first option is selected.\n\nPress Tab again to move through the menu. Take the selection with Enter.',
          ),
          key('tab', 'Tab', '`cd D` yaz ve **Tab** tuşuna iki kez bas.', 'Type `cd D` and press **Tab** two times.'),
          key('ctrl-c', 'Ctrl+C', 'Satırı iptal etmek için **Ctrl+C** tuşlarına bas. Nushell yeni bir istem açar.', 'To cancel the line, press **Ctrl+C**. Nushell opens a new prompt.'),
          quiz(
            "Nushell'de satırın sonundaki gri ipucunu hangi tuş alır?",
            "In Nushell, which key takes the grey hint at the end of the line?",
            [["**→** (sağ ok)", "**→** (right arrow)"], ["**Tab**", "**Tab**"], ["**Esc**", "**Esc**"]],
            0,
            "İpucu geçmişten gelir. **Tab** adları tamamlar ve menü açar.",
            "The hint comes from the history. **Tab** completes names and opens a menu.",
          ),
        ],
      },
    ],
  },
  // ------------------------------------------------------------ 1
  {
    id: 'n1',
    title: t('Klasörler ve dosyalar', 'Folders and files'),
    lessons: [
      {
        id: 'n1.l1',
        title: t('Gezinme', 'Moving around'),
        steps: [
          ty('cd Documents', 'Bir klasöre gir. İstemdeki yol `~/Documents` olur.', 'Go into a folder. The path in the prompt becomes `~/Documents`.'),
          ty('ls', 'Bu klasörün içeriğini listele.', 'List the content of this folder.'),
          ty('pwd', 'Tam yolu yaz.', 'Print the full path.'),
          ty('cd ..', 'Üst klasöre dön.', 'Go back to the parent folder.'),
          ty('cd yok', 'Olmayan bir klasöre girmeyi dene.', 'Try to go into a folder that does not exist.'),
          ex(
            "Nushell hatayı bir **kutu** içinde gösterir. Kutu, hatalı kısmın **altını çizer** ve kısa bir açıklama yazar. `help:` satırı bir çözüm önerir.\n\nHata çıkınca istemin sağında **çıkış kodu** kırmızı görünür.",
            'Nushell shows an error in a **box**. The box **underlines** the wrong part and writes a short explanation. The `help:` line suggests a fix.\n\nAfter an error, the **exit code** shows in red on the right of the prompt.',
          ),
          quiz(
            'Nushell hata kutusunda `help:` satırı ne verir?',
            'In a Nushell error box, what does the `help:` line give?',
            [['Komutun tüm kılavuzunu', 'The full manual of the command'], ['Hatayı düzeltmek için bir öneri', 'A suggestion to fix the error'], ['Hiçbir şey; süs içindir', 'Nothing; it is decoration']],
            1,
            'Doğru. `help:` satırı hatanın olası çözümünü yazar.',
            'Correct. The `help:` line writes a possible fix for the error.',
          ),
        ],
      },
      {
        id: 'n1.l2',
        title: t('Dosya yazma ve okuma', 'Writing and reading files'),
        steps: [
          ty('mkdir notlar', 'Yeni bir klasör yap.', 'Make a new folder.'),
          ex(
            "Nushell'de `>` yönlendirmesi yoktur. Bir değeri dosyaya yazmak için onu `save` komutuna **boru** (`|`) ile gönder.\n\n`open` bir dosyayı okur.",
            'Nushell has no `>` redirection. To write a value to a file, send it to the `save` command with a **pipe** (`|`).\n\n`open` reads a file.',
          ),
          ty('"elma" | save notlar/meyve.txt', 'Bir metni dosyaya kaydet.', 'Save a text to a file.'),
          ty('open notlar/meyve.txt', 'Dosyayı oku.', 'Read the file.'),
          ty('"armut" | save notlar/meyve.txt', 'Aynı dosyaya tekrar kaydetmeyi dene.', 'Try to save to the same file again.'),
          ex(
            '`save` var olan bir dosyanın **üzerine yazmaz**. Bu bir korumadır. Üzerine yazmak için `--force` (`-f`) ekle. Sona eklemek için `--append` (`-a`) kullan.',
            '`save` does **not overwrite** a file that exists. This is a protection. To overwrite, add `--force` (`-f`). To add to the end, use `--append` (`-a`).',
          ),
          ty('"armut" | save -f notlar/meyve.txt', 'Dosyanın üzerine yaz.', 'Overwrite the file.'),
          task(
            '`notlar/liste.txt` dosyasını yap. İçinde `kitap` metni olsun.',
            'Make the file `notlar/liste.txt`. It must contain the text `kitap`.',
            (c) => (c.read('notlar/liste.txt') ?? '').includes('kitap'),
            [
              ['Metni `save` komutuna boru ile gönder.', 'Send the text to `save` with a pipe.'],
              ['`"kitap" | save notlar/liste.txt`', '`"kitap" | save notlar/liste.txt`'],
            ],
            '"kitap" | save notlar/liste.txt',
          ),
          quiz(
            "Nushell'de `save` var olan bir dosyaya ne yapar?",
            "In Nushell, what does `save` do to a file that exists?",
            [["Sessizce üzerine yazar", "It overwrites it without a message"], ["Sona ekler", "It adds to the end"], ["Üzerine yazmaz ve hata verir; `--force` gerekir", "It does not overwrite and gives an error; it needs `--force`"]],
            2,
            "Bu bir korumadır. Üzerine yazmak için `-f`, sona eklemek için `--append` kullan.",
            "This is a protection. Use `-f` to overwrite, `--append` to add to the end.",
          ),
        ],
      },
    ],
  },
  // ------------------------------------------------------------ 2
  {
    id: 'n2',
    title: t('Boru hattı: tablolarla çalışma', 'The pipeline: working with tables'),
    lessons: [
      {
        id: 'n2.l1',
        title: t('Süzme ve sıralama', 'Filtering and sorting'),
        steps: [
          ex(
            "Nushell'de boru (`|`) bir **tabloyu** sonraki komuta gönderir. Sonraki komut sütun adlarını bilir.\n\n`where` satırları bir koşula göre **süzer**. Koşulda sütun adını doğrudan yaz.",
            'In Nushell, the pipe (`|`) sends a **table** to the next command. The next command knows the column names.\n\n`where` **filters** the rows by a condition. Write the column name directly in the condition.',
          ),
          ty('ls | where type == dir', 'Yalnız klasörleri göster.', 'Show only the folders.'),
          ty('ls | where type == file', 'Yalnız dosyaları göster.', 'Show only the files.'),
          ty('ls | sort-by size', '`sort-by` tabloyu bir sütuna göre sıralar. Küçük boyut önce gelir.', '`sort-by` sorts the table by a column. The smaller size comes first.'),
          ty('ls | sort-by size --reverse', '`--reverse` sırayı ters çevirir.', '`--reverse` turns the order around.'),
          ty('ls | where name =~ "D"', '`=~` metnin içinde bir parça arar. Adında `D` olan öğeleri bul.', '`=~` looks for a part in a text. Find the items with `D` in their name.'),
          quiz(
            '`ls | where type == dir` hangi satırları verir?',
            'Which rows does `ls | where type == dir` give?',
            [['Yalnız klasörleri', 'Only the folders'], ['Yalnız dosyaları', 'Only the files'], ['Tüm satırları, sıralı olarak', 'All rows, sorted']],
            0,
            'Doğru. `where` yalnız koşula uyan satırları tutar.',
            'Correct. `where` keeps only the rows that match the condition.',
          ),
        ],
      },
      {
        id: 'n2.l2',
        title: t('Sütun seçme ve sayma', 'Selecting columns and counting'),
        steps: [
          ty('ls | select name size', '`select` yalnız istediğin sütunları tutar.', '`select` keeps only the columns you want.'),
          ty('ls | get name', '`get` bir sütunu **liste** olarak alır. Tablo yerine liste görünür.', '`get` takes one column as a **list**. A list shows instead of a table.'),
          ty('ls | first 3', '`first` ilk satırları alır.', '`first` takes the first rows.'),
          ty('ls | length', '`length` satır sayısını verir.', '`length` gives the number of rows.'),
          ex(
            'Komutları birleştirerek soru sorabilirsin. Örnek: "En büyük iki dosya hangileri?"\n\n`ls | where type == file | sort-by size --reverse | first 2`',
            'You can ask a question when you join commands. Example: "Which are the two largest files?"\n\n`ls | where type == file | sort-by size --reverse | first 2`',
          ),
          task(
            'Ev klasöründeki **klasörlerin sayısını** bul.',
            'Find the **number of folders** in the home folder.',
            (c) => ok(c) && c.runs.some((r) => /where/.test(r.line) && /length/.test(r.line)) && /^\d+\s*$/m.test(out(c)),
            [
              ['Önce klasörleri `where` ile süz.', 'First, filter the folders with `where`.'],
              ['Sonra `length` ile say: `ls | where type == dir | length`', 'Then count with `length`: `ls | where type == dir | length`'],
            ],
            'ls | where type == dir | length',
          ),
          quiz(
            "`ls | get name` ne verir?",
            "What does `ls | get name` give?",
            [["Adların listesini", "A list of the names"], ["Tek sütunlu bir tablo", "A table with one column"], ["Dosya sayısını", "The number of files"]],
            0,
            "`get` bir sütunu liste olarak alır. `select name` tabloyu korur. Sayıyı `length` verir.",
            "`get` takes one column as a list. `select name` keeps a table. `length` gives the number.",
          ),
        ],
      },
    ],
  },
  // ------------------------------------------------------------ 3
  {
    id: 'n3',
    title: t('Veri biçimleri: JSON ve CSV', 'Data formats: JSON and CSV'),
    lessons: [
      {
        id: 'n3.l1',
        title: t('Dosyayı tablo olarak açma', 'Opening a file as a table'),
        setup: (fs, home) => files(fs, home, { 'veri/kisiler.csv': KISILER, 'veri/sehirler.json': SEHIRLER }),
        cwd: 'veri',
        steps: [
          ex(
            '`open` dosyanın **uzantısına** bakar. `.csv`, `.json`, `.tsv` ve `.nuon` dosyalarını okuyup **tabloya** çevirir.\n\nCSV: virgülle ayrılmış değerler. JSON: web servislerinin sık kullandığı bir veri biçimi.',
            '`open` looks at the **extension** of the file. It reads `.csv`, `.json`, `.tsv` and `.nuon` files and changes them into a **table**.\n\nCSV: comma-separated values. JSON: a data format that web services use frequently.',
          ),
          ty('open kisiler.csv', 'CSV dosyasını aç. Nushell başlık satırını sütun adı yapar.', 'Open the CSV file. Nushell makes the header line into the column names.'),
          ty('open kisiler.csv | where yas > 30', 'Yaşı 30\'dan büyük kişileri süz. `yas` bir sayı sütunudur.', 'Filter the people older than 30. `yas` is a number column.'),
          ty('open kisiler.csv | sort-by yas', 'Kişileri yaşa göre sırala.', 'Sort the people by age.'),
          ty('open sehirler.json', 'JSON dosyasını aç. Bu da bir tablo olur.', 'Open the JSON file. This also becomes a table.'),
          ty('open sehirler.json | where bolge == Marmara | get ad', 'Marmara bölgesindeki şehirlerin adlarını al.', 'Get the names of the cities in the Marmara region.'),
          ty('open --raw kisiler.csv', '`--raw` dosyayı tabloya çevirmeden, düz metin olarak verir.', '`--raw` gives the file as plain text, without the change into a table.'),
          quiz(
            "`open kisiler.csv` ne verir?",
            "What does `open kisiler.csv` give?",
            [["Düz metin", "Plain text"], ["Bir tablo; başlık satırı sütun adları olur", "A table; the header line becomes the column names"], ["Hata; önce dönüştürmek gerekir", "An error; you must convert it first"]],
            1,
            "`open` uzantıya bakar. Düz metin için `open --raw` kullan.",
            "`open` looks at the extension. For plain text, use `open --raw`.",
          ),
        ],
      },
      {
        id: 'n3.l2',
        title: t('Biçim değiştirme ve hesap', 'Changing formats and calculating'),
        setup: (fs, home) => files(fs, home, { 'veri/kisiler.csv': KISILER, 'veri/sehirler.json': SEHIRLER }),
        cwd: 'veri',
        steps: [
          ty('open kisiler.csv | to json', '`to json` tabloyu JSON metnine çevirir.', '`to json` changes the table into JSON text.'),
          ty('open kisiler.csv | get yas | math avg', '`math avg` bir sayı listesinin ortalamasını verir.', '`math avg` gives the average of a list of numbers.'),
          ty('open sehirler.json | get nufus | math sum', '`math sum` listeyi toplar.', '`math sum` adds the list.'),
          ty('{ad: "Ali", yas: 34}', 'Bir **kayıt** (record) yaz. Kayıt, adlı alanları olan tek bir değerdir.', 'Write a **record**. A record is one value with named fields.'),
          task(
            '`kisiler.csv` içinden **Istanbul**\'da yaşayan kişileri `istanbul.json` dosyasına JSON olarak kaydet.',
            'From `kisiler.csv`, save the people who live in **Istanbul** to the file `istanbul.json` as JSON.',
            (c) => {
              const s = c.read('veri/istanbul.json');
              if (!s) return false;
              try {
                const v = JSON.parse(s);
                return Array.isArray(v) && v.length === 2 && v.every((r: any) => r.sehir === 'Istanbul');
              } catch {
                return false;
              }
            },
            [
              ['Önce `where sehir == Istanbul` ile süz.', 'First, filter with `where sehir == Istanbul`.'],
              ['Sonra `to json` ve `save` kullan.', 'Then use `to json` and `save`.'],
              ['`open kisiler.csv | where sehir == Istanbul | to json | save istanbul.json`', '`open kisiler.csv | where sehir == Istanbul | to json | save istanbul.json`'],
            ],
            'open kisiler.csv | where sehir == Istanbul | to json | save istanbul.json',
          ),
          quiz(
            '`open kisiler.csv | get yas` ne verir?',
            'What does `open kisiler.csv | get yas` give?',
            [['`yas` sütununun değerlerinden bir liste', 'A list of the values in the `yas` column'], ['Yalnız ilk kişinin yaşı', 'Only the age of the first person'], ['Bir hata', 'An error']],
            0,
            'Doğru. Bir tabloda `get` bir sütunun tüm değerlerini liste olarak verir.',
            'Correct. On a table, `get` gives all the values of a column as a list.',
          ),
        ],
      },
    ],
  },
  // ------------------------------------------------------------ 4
  {
    id: 'n4',
    title: t('Değişkenler ve betikler', 'Variables and scripts'),
    lessons: [
      {
        id: 'n4.l1',
        title: t('let ve mut', 'let and mut'),
        steps: [
          ex(
            "Nushell'de `let` bir **değişken** yapar. Değişkeni kullanmak için adın önüne `$` yaz.\n\n`let` ile yapılan değişken **değişmez** (immutable). Değerini sonra değiştiremezsin. Değişen bir değer için `mut` kullan.",
            'In Nushell, `let` makes a **variable**. To use the variable, write `$` before its name.\n\nA variable made with `let` is **immutable**. You cannot change its value later. For a value that changes, use `mut`.',
          ),
          ty('let x = 5', 'Bir değişken yap. `=` işaretinin iki yanında boşluk olabilir.', 'Make a variable. There can be spaces on the two sides of `=`.'),
          ty('$x * 2', 'Değişkenle hesap yap. Nushell sonucu yazar.', 'Calculate with the variable. Nushell writes the result.'),
          ty('$x = 6', 'Değişkenin değerini değiştirmeyi dene.', 'Try to change the value of the variable.'),
          ty('mut sayac = 1', '`mut` ile değişebilen bir değişken yap.', 'Make a variable that can change, with `mut`.'),
          ty('$sayac += 1', '`+=` değere bir sayı ekler.', '`+=` adds a number to the value.'),
          ty('$sayac', 'Yeni değeri gör.', 'See the new value.'),
          task(
            '`sehir` adında bir değişken yap. Değeri `"Izmir"` olsun.',
            'Make a variable with the name `sehir`. Its value must be `"Izmir"`.',
            (c) => nuVar(c, 'sehir') === 'Izmir',
            [
              ['`let` kullan.', 'Use `let`.'],
              ['`let sehir = "Izmir"`', '`let sehir = "Izmir"`'],
            ],
            'let sehir = "Izmir"',
          ),
          quiz(
            "`let x = 5` sonrasında `$x = 6` ne olur?",
            "After `let x = 5`, what does `$x = 6` do?",
            [["`x` artık 6 olur", "`x` becomes 6"], ["Yeni bir `x` oluşur", "A new `x` is made"], ["Hata verir; `let` değişkeni değişmez, `mut` gerekir", "It gives an error; a `let` variable cannot change, it needs `mut`"]],
            2,
            "`let` değişmez (immutable) değişken yapar. Değişen değişken için `mut` kullan.",
            "`let` makes an immutable variable. For a variable that changes, use `mut`.",
          ),
        ],
      },
      {
        id: 'n4.l2',
        title: t('Kapanışlar, fonksiyonlar ve koşullar', 'Closures, functions and conditions'),
        steps: [
          ex(
            "`each` bir listenin her öğesi için bir **kapanış** (closure) çalıştırır. Kapanış `{ |n| ... }` biçimindedir. `|n|` öğenin adıdır.",
            '`each` runs a **closure** for each item of a list. A closure has the form `{ |n| ... }`. `|n|` is the name of the item.',
          ),
          ty('[1 2 3] | each { |n| $n * 10 }', 'Her sayıyı 10 ile çarp.', 'Multiply each number by 10.'),
          ty('def selam [ad] { $"Merhaba, ($ad)!" }', '`def` bir **fonksiyon** (komut) yapar. `$"..."` metnin içinde `( )` arasındaki değeri yazar.', '`def` makes a **function** (a command). `$"..."` writes the value between `( )` into the text.'),
          ty('selam Ayse', 'Yeni komutu çalıştır.', 'Run the new command.'),
          ty('if 3 > 2 { "evet" } else { "hayir" }', '`if` bir koşula göre bir blok seçer. Sonuç bir değerdir.', '`if` selects a block by a condition. The result is a value.'),
          task(
            '`kare` adında bir komut yap. Komut bir sayının karesini versin. Sonra `kare 7` çalıştır.',
            'Make a command with the name `kare`. The command must give the square of a number. Then run `kare 7`.',
            (c) => ok(c) && /(^|\n)49\s*$/m.test(out(c)),
            [
              ['`def kare [n] { ... }` kullan.', 'Use `def kare [n] { ... }`.'],
              ['`def kare [n] { $n * $n }`, sonra `kare 7`', '`def kare [n] { $n * $n }`, then `kare 7`'],
            ],
            'def kare [n] { $n * $n }\nkare 7',
          ),
          quiz(
            "`[1 2 3] | each { |n| $n * 10 }` ne verir?",
            "What does `[1 2 3] | each { |n| $n * 10 }` give?",
            [["`60`", "`60`"], ["`[10 20 30]`", "`[10 20 30]`"], ["`[1 2 3 10]`", "`[1 2 3 10]`"]],
            1,
            "`each` her öğe için kapanışı (closure) çalıştırır ve sonuçları liste yapar.",
            "`each` runs the closure for each item and makes a list of the results.",
          ),
        ],
      },
      {
        id: 'n4.l3',
        title: t("bash'ten farklar", 'Differences from bash'),
        steps: [
          ex(
            "Nushell bash ile **uyumlu değildir**. bash'te çalışan bazı satırlar Nushell'de hata verir:\n\n- `&&` yoktur. Komutları `;` ile ayır. Mantıksal \"ve\" için `and` yaz.\n- `>` yönlendirmesi yoktur. `save` kullan.\n- `export X=1` yerine `$env.X = 1` yaz.",
            "Nushell is **not compatible** with bash. Some lines that work in bash give an error in Nushell:\n\n- There is no `&&`. Separate commands with `;`. For a logical \"and\", write `and`.\n- There is no `>` redirection. Use `save`.\n- Instead of `export X=1`, write `$env.X = 1`.",
          ),
          ty('mkdir a && cd a', "bash'te çalışan bir satırı dene.", 'Try a line that works in bash.'),
          ty('mkdir a; cd a', '`;` ile ayır. Bu satır çalışır.', 'Separate with `;`. This line works.'),
          ty('$env.RENK = "mavi"', 'Bir **ortam değişkeni** yap. Ortam değişkenleri `$env` kaydındadır.', 'Make an **environment variable**. The environment variables are in the record `$env`.'),
          ty('$env.RENK', 'Değeri oku.', 'Read the value.'),
          quiz(
            "Nushell'de iki komutu sırayla çalıştırmak için ne yazarsın?",
            'In Nushell, what do you write to run two commands one after the other?',
            [['`komut1 && komut2`', '`komut1 && komut2`'], ['`komut1; komut2`', '`komut1; komut2`'], ['`komut1 > komut2`', '`komut1 > komut2`']],
            1,
            'Doğru. `;` komutları sırayla çalıştırır. `&&` Nushell\'de bir hata verir.',
            'Correct. `;` runs the commands one after the other. `&&` gives an error in Nushell.',
          ),
        ],
      },
    ],
  },
];

// practice lessons: a real job with known commands, hints after some tries
NU.find((m) => m.id === 'n1')!.lessons.push(downloadsPractice('n1.c1', { shell: 'Nushell', look: undefined, wild: { tr: 'Nushell jokeri kendisi açar: `mv` bu klasörde adı `.jpg` ile biten dosyaları alır. Joker alt klasörlere inmez.', en: 'Nushell expands the wildcard itself: `mv` takes the files in this folder whose name ends in `.jpg`. The wildcard does not go into subfolders.' } }));
NU.find((m) => m.id === 'n2')!.lessons.push(
  logsPractice('n2.c1', {
    shell: 'Nushell',
    tools: { tr: '`open`, `lines`, `where`, `length` ve `save`', en: '`open`, `lines`, `where`, `length` and `save`' },
    cd: 'cd ~/kayitlar',
    archive: { hint: { tr: 'Joker `*` her adla eşleşir. Nushell `cp` içinde jokeri kendisi açar.', en: 'The wildcard `*` matches any name. Nushell expands the wildcard in `cp` itself.' }, sol: 'mkdir arsiv\ncp *.log arsiv' },
    count: { hint: { tr: '`open web.log | lines` dosyayı satırlara böler. `where $it =~ ERROR` süzer, `length` sayar, `save` dosyaya yazar.', en: '`open web.log | lines` splits the file into lines. `where $it =~ ERROR` filters, `length` counts, `save` writes into a file.' }, sol: 'open web.log | lines | where $it =~ ERROR | length | save hata-sayisi.txt' },
    pipe: { hint: { tr: 'Bir önceki görevle aynı boru, `save` olmadan. Boşluklu metni tırnak içine al.', en: 'The same pipeline as the task before, without `save`. Put the text with a space in quotes.' }, sol: 'open web.log | lines | where $it =~ "disk full" | length', ok: (o) => o.trim() === '2' },
    quiz: {
      text: { tr: '`open web.log | lines` ne verir?', en: 'What does `open web.log | lines` give?' },
      options: [{ tr: 'Her satırı bir öğe olan bir liste', en: 'A list with one item for each line' }, { tr: 'Dosyanın satır sayısı', en: 'The number of lines of the file' }, { tr: 'Bir tablo, her sütun bir kelime', en: 'A table, one column for each word' }],
      answer: 0,
      explain: { tr: '`lines` metni satırlara böler. Sonra `where` ile süzer, `length` ile sayarsın.', en: '`lines` splits the text into lines. Then you filter with `where` and count with `length`.' },
    },
  }),
);
