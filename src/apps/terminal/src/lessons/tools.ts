// Processes and jobs, sed and awk, archives (Linux and macOS paths).
import type { Module, Step } from './types';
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
const strip = (s: string) => s.replace(/\x1b\[[0-9;]*[mK]/g, '');
const CSV = 'ad,puan\nali,70\nayse,90\nmert,55\nzeynep,85\n';
const csv = (fs: VFS, home: string) => fs.writeFile(`${home}/notlar.csv`, CSV);

export const TOOLS: Module[] = [
  {
    id: 'm17',
    title: t('Süreçler ve işler', 'Processes and jobs'),
    only: 'linux',
    lessons: [
      {
        id: 'm17.l1',
        title: t('ps, top ve kill', 'ps, top and kill'),
        steps: [
          ex(
            'Çalışan her programa **süreç** (process) denir. Her sürecin bir numarası vardır: **PID** (process ID).\n\n- `ps`: bu terminaldeki süreçleri gösterir.\n- `ps aux`: bilgisayardaki tüm süreçleri gösterir.\n- `top`: süreçleri canlı bir tabloda gösterir. Çıkmak için `q` tuşuna bas.\n- `kill PID`: sürece "dur" sinyali (SIGTERM) gönderir.',
            'Each running program is a **process**. Each process has a number: the **PID** (process ID).\n\n- `ps`: shows the processes of this terminal.\n- `ps aux`: shows all the processes of the computer.\n- `top`: shows the processes in a live table. To leave, push `q`.\n- `kill PID`: sends the "stop" signal (SIGTERM) to a process.',
          ),
          ty('ps', 'Bu terminalin süreçleri: kabuk ve `ps` komutunun kendisi.', 'The processes of this terminal: the shell and the command `ps` itself.'),
          ty('ps aux', '`USER` süreci çalıştıran kullanıcı, `%CPU` ve `%MEM` işlemci ve bellek kullanımıdır.', '`USER` is the user who runs the process. `%CPU` and `%MEM` are the use of processor and memory.'),
          ty('top', 'Canlı tabloyu aç. Çıkmak için `q` tuşuna bas.', 'Open the live table. To leave, push `q`.'),
          ty('kill -l', 'Sinyallerin listesi. `15) SIGTERM` normal durdurma, `9) SIGKILL` zorla durdurmadır.', 'The list of signals. `15) SIGTERM` is a normal stop. `9) SIGKILL` is a forced stop.'),
          quiz(
            'Bir program `kill PID` ile durmazsa ne yaparsın?',
            'A program does not stop with `kill PID`. What do you do?',
            [['`kill -9 PID` ile zorla durdururum', 'I force it to stop with `kill -9 PID`'], ['Bilgisayarı kapatırım', 'I turn off the computer'], ['`rm PID` yazarım', 'I type `rm PID`']],
            0,
            'Doğru. `-9` (SIGKILL) programa kapanmadan önce temizlik fırsatı vermez. Onu yalnız son çare olarak kullan.',
            'Correct. `-9` (SIGKILL) gives the program no chance to clean up before it stops. Use it only as the last step.',
          ),
        ],
      },
      {
        id: 'm17.l2',
        title: t('Arka plan işleri: &, jobs, fg, bg', 'Background jobs: &, jobs, fg, bg'),
        steps: [
          ex(
            'Bir komutun sonuna **`&`** yazarsan komut **arka planda** çalışır. İstem hemen geri gelir. Kabuk ona bir **iş numarası** verir: `[1]`.\n\n- `jobs`: işleri listele.\n- `fg %1`: 1 numaralı işi öne al (terminal onu bekler).\n- **Ctrl+Z**: öndeki işi durdur (Stopped).\n- `bg %1`: durmuş işi arka planda devam ettir.\n- `kill %1`: işi bitir.',
            'When you put **`&`** at the end of a command, the command runs **in the background**. The prompt comes back at once. The shell gives it a **job number**: `[1]`.\n\n- `jobs`: list the jobs.\n- `fg %1`: bring job 1 to the front (the terminal waits for it).\n- **Ctrl+Z**: stop the front job (Stopped).\n- `bg %1`: continue a stopped job in the background.\n- `kill %1`: end the job.',
          ),
          ty('sleep 300 &', '300 saniye bekleyen bir işi arka planda başlat. `[1]` ve PID yazılır.', 'Start a job that waits 300 seconds, in the background. You see `[1]` and the PID.'),
          ty('jobs', 'İş çalışıyor: `Running`.', 'The job runs: `Running`.'),
          ty('ps', '`sleep` artık süreç listesinde de var.', '`sleep` is now also in the process list.'),
          task(
            'Arka plandaki işi iş numarasıyla bitir.',
            'End the background job with its job number.',
            (c) => c.runs.some((r) => /^kill\s+%1$/.test(r.line.trim()) && r.code === 0),
            [['`kill` komutu `%` ile başlayan iş numarasını da alır.', '`kill` also takes a job number that starts with `%`.'], ['`kill %1`', '`kill %1`']],
            'kill %1',
          ),
          key('ctrl-z', 'Ctrl+Z', '`sleep 100` yaz ve çalıştır. Terminal bekler. Sonra **Ctrl+Z** tuşlarına bas: iş durur ve `Stopped` yazılır.', 'Type `sleep 100` and run it. The terminal waits. Then push **Ctrl+Z**: the job stops and you see `Stopped`.'),
          ty('jobs', 'Durmuş iş listede.', 'The stopped job is in the list.'),
          ty('kill %1', 'İşi bitir. Sonraki istemden önce `Terminated` yazılır.', 'End the job. Before the next prompt you see `Terminated`.'),
          quiz(
            'Ctrl+C ile Ctrl+Z arasındaki fark nedir?',
            'What is the difference between Ctrl+C and Ctrl+Z?',
            [['Fark yok', 'There is no difference'], ['Ctrl+C işi bitirir, Ctrl+Z durdurur (sonra `fg` veya `bg` ile devam eder)', 'Ctrl+C ends the job; Ctrl+Z stops it (it continues later with `fg` or `bg`)'], ['Ctrl+Z dosyayı kaydeder', 'Ctrl+Z saves the file']],
            1,
            'Doğru. Durmuş iş bellekte kalır. `jobs` ile görürsün.',
            'Correct. A stopped job stays in memory. You see it with `jobs`.',
          ),
        ],
      },
    ],
  },
  {
    id: 'm18',
    title: t('Metin işleme: sed ve awk', 'Text processing: sed and awk'),
    lessons: [
      {
        id: 'm18.l1',
        title: t('sed ile bul ve değiştir', 'Find and replace with sed'),
        setup: csv,
        steps: [
          ex(
            "**sed** (stream editor) metni satır satır işler. En çok kullanılan komutu **`s`** (substitute: yerine koy) komutudur:\n\n`sed 's/ESKİ/YENİ/' dosya`\n\nSondaki **`g`** her satırdaki tüm eşleşmeleri değiştirir. `g` yoksa her satırda yalnız ilki değişir.\n\nsed dosyayı değiştirmez. Sonucu ekrana yazar. Sonucu kaydetmek için `>` ile yeni bir dosyaya yönlendir.",
            "**sed** (stream editor) processes text line by line. Its most used command is **`s`** (substitute):\n\n`sed 's/OLD/NEW/' file`\n\nThe **`g`** at the end changes all matches on each line. Without `g`, only the first one on each line changes.\n\nsed does not change the file. It writes the result to the screen. To keep the result, redirect it to a new file with `>`.",
          ),
          ty('cat notlar.csv', 'Virgülle ayrılmış bir tablo (CSV).', 'A table with commas between the values (CSV).'),
          ty("sed 's/ali/Ali/' notlar.csv", '`ali` yerine `Ali` yaz.', 'Write `Ali` instead of `ali`.'),
          ty("sed -n '2,3p' notlar.csv", '`-n` ve `p`: yalnız 2. ve 3. satırları yaz.', '`-n` and `p`: print only lines 2 and 3.'),
          ty("sed '/mert/d' notlar.csv", '`d`: eşleşen satırı sil.', '`d`: delete the matching line.'),
          task(
            'Tüm virgülleri noktalı virgüle (`;`) çevir ve sonucu `yeni.csv` dosyasına kaydet.',
            'Change all commas to semicolons (`;`) and save the result in the file `yeni.csv`.',
            (c) => c.read('yeni.csv') === CSV.replace(/,/g, ';'),
            [["`sed 's/,/;/g' notlar.csv`", "`sed 's/,/;/g' notlar.csv`"], ['Sonuna `> yeni.csv` ekle.', 'Add `> yeni.csv` at the end.']],
            "sed 's/,/;/g' notlar.csv > yeni.csv",
          ),
          quiz(
            "`sed 's/a/b/'` ile `sed 's/a/b/g'` arasındaki fark nedir?",
            "What is the difference between `sed 's/a/b/'` and `sed 's/a/b/g'`?",
            [["`g` her satırdaki bütün eşleşmeleri değiştirir; `g` olmadan yalnız ilki değişir", "`g` changes all matches on each line; without `g`, only the first changes"], ["`g` dosyanın kendisini değiştirir", "`g` changes the file itself"], ["Fark yoktur", "There is no difference"]],
            0,
            "`sed` dosyayı değiştirmez; sonucu ekrana yazar. Sonucu kaydetmek için `>` ile yeni bir dosyaya yönlendir.",
            "`sed` does not change the file; it prints the result. To keep it, send it to a new file with `>`.",
          ),
        ],
      },
      {
        id: 'm18.l2',
        title: t('awk ile sütunlar', 'Columns with awk'),
        setup: csv,
        steps: [
          ex(
            "**awk** satırları **alanlara** (sütunlara) böler. `$1` birinci alan, `$2` ikinci alandır. `$0` satırın tamamıdır.\n\n`-F,` ayırıcıyı virgül yapar. Varsayılan ayırıcı boşluktur.\n\nBir awk programı **desen { eylem }** şeklindedir. Desen doğru olan satırlarda eylem çalışır. `NR` satır numarasıdır.",
            "**awk** splits lines into **fields** (columns). `$1` is the first field, `$2` the second. `$0` is the whole line.\n\n`-F,` makes the comma the separator. The default separator is space.\n\nAn awk program has the form **pattern { action }**. The action runs on lines where the pattern is true. `NR` is the line number.",
          ),
          ty("awk -F, '{print $1}' notlar.csv", 'Yalnız birinci sütunu yaz.', 'Print only the first column.'),
          ty("awk -F, 'NR>1 && $2>=80 {print $1}' notlar.csv", 'Başlık satırını atla. Puanı 80 veya üstü olanların adını yaz.', 'Skip the header line. Print the names with a score of 80 or more.'),
          task(
            'Puanların toplamını yaz (başlık satırı hariç).',
            'Print the sum of the scores (without the header line).',
            (c) => c.runs.some((r) => /^awk/.test(r.line.trim()) && strip(r.out).trim() === '300'),
            [['`NR>1 {t+=$2}` her satırda puanı `t` değişkenine ekler.', '`NR>1 {t+=$2}` adds the score to the variable `t` on each line.'], ["`awk -F, 'NR>1 {t+=$2} END {print t}' notlar.csv`", "`awk -F, 'NR>1 {t+=$2} END {print t}' notlar.csv`"]],
            "awk -F, 'NR>1 {t+=$2} END {print t}' notlar.csv",
          ),
          quiz(
            '`ps aux` çıktısında yalnız PID sütununu (2. sütun) nasıl yazarsın?',
            'How do you print only the PID column (column 2) of `ps aux`?',
            [["`ps aux | awk '{print $2}'`", "`ps aux | awk '{print $2}'`"], ["`ps aux | sed 's/2//'`", "`ps aux | sed 's/2//'`"], ['`ps aux $2`', '`ps aux $2`']],
            0,
            'Doğru. awk varsayılan olarak boşluklardan böler. Çıktıyı `|` ile awk komutuna verirsin.',
            'Correct. By default awk splits at spaces. You give the output to awk with `|`.',
          ),
        ],
      },
    ],
  },
  {
    id: 'm19',
    title: t('Arşivler: tar, gzip, zip', 'Archives: tar, gzip, zip'),
    lessons: [
      {
        id: 'm19.l1',
        title: t('Paketle, sıkıştır, aç', 'Pack, compress, extract'),
        setup: (fs, home) => {
          fs.mkdir(`${home}/proje/src`, true);
          fs.writeFile(`${home}/proje/README.md`, '# Proje\n');
          fs.writeFile(`${home}/proje/src/main.sh`, 'echo merhaba\n');
        },
        steps: [
          ex(
            "**tar** birçok dosyayı tek bir dosyada toplar (arşiv). **gzip** bir dosyayı sıkıştırır. İkisi çoğunlukla birlikte kullanılır: `.tar.gz`.\n\ntar seçenekleri:\n\n- `c` (create): arşiv oluştur.\n- `x` (extract): arşivi aç.\n- `t` (list): içindekileri listele.\n- `z`: gzip ile sıkıştır veya aç.\n- `v` (verbose): dosya adlarını yaz.\n- `f DOSYA`: arşiv dosyasının adı. Her zaman en son yazılır.",
            "**tar** puts many files into one file (an archive). **gzip** compresses a file. They are often used together: `.tar.gz`.\n\ntar options:\n\n- `c` (create): create an archive.\n- `x` (extract): extract an archive.\n- `t` (list): list the contents.\n- `z`: compress or decompress with gzip.\n- `v` (verbose): print the file names.\n- `f FILE`: the name of the archive file. Always write it last.",
          ),
          ty('tar -czvf yedek.tar.gz proje', '`proje` klasörünü sıkıştırılmış bir arşive koy.', 'Put the folder `proje` into a compressed archive.'),
          ty('tar -tzf yedek.tar.gz', 'Arşivi açmadan içindekileri listele.', 'List the contents without extracting the archive.'),
          ty('rm -r proje', 'Klasörü sil. Arşivde bir kopyası var.', 'Delete the folder. The archive has a copy.'),
          task(
            'Arşivi aç ve `proje` klasörünü geri getir.',
            'Extract the archive and bring back the folder `proje`.',
            (c) => c.exists('proje/src/main.sh'),
            [['Oluştururken `c` kullandın. Açmak için `x` kullan.', 'You used `c` to create. To extract, use `x`.'], ['`tar -xzf yedek.tar.gz`', '`tar -xzf yedek.tar.gz`']],
            'tar -xzf yedek.tar.gz',
          ),
          ty('gzip proje/README.md', 'Tek bir dosyayı sıkıştır. Dosya `README.md.gz` olur.', 'Compress one file. The file becomes `README.md.gz`.'),
          ty('gunzip proje/README.md.gz', 'Dosyayı geri aç.', 'Decompress the file.'),
          ty('zip -r proje.zip proje', '**zip** Windows ile en uyumlu biçimdir. `-r` klasörün içine girer.', '**zip** is the format that works best with Windows. `-r` goes into the folder.'),
          ty('unzip -l proje.zip', 'zip arşivinin içini listele.', 'List the contents of the zip archive.'),
          quiz(
            '`tar -xzf arsiv.tar.gz` ne yapar?',
            'What does `tar -xzf arsiv.tar.gz` do?',
            [['Sıkıştırılmış arşivi açar', 'It extracts the compressed archive'], ['Yeni arşiv oluşturur', 'It creates a new archive'], ['Arşivi siler', 'It deletes the archive']],
            0,
            'Doğru. `x` aç, `z` gzip, `f` dosya adı demektir.',
            'Correct. `x` means extract, `z` gzip, `f` the file name.',
          ),
        ],
      },
    ],
  },
];
