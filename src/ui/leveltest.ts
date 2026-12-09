// The level test of the onboarding: six questions from easy to hard; the score chooses the first module.
import type { T } from '../i18n';

export type TestFamily = 'unix' | 'ps' | 'cmd';

export interface TestQuestion {
  q: T;
  options: T[];
  answer: number;
}

const t = (tr: string, en: string): T => ({ tr, en });
const same = (s: string): T => ({ tr: s, en: s });
const q = (tr: string, en: string, options: T[], answer: number): TestQuestion => ({ q: t(tr, en), options, answer });

const UNIX: TestQuestion[] = [
  q('Hangi komut bulunduğun klasörü yazar?', 'Which command prints the folder you are in?', [same('`ls`'), same('`pwd`'), same('`cd`')], 1),
  q('`cd ..` ne yapar?', 'What does `cd ..` do?', [t('Bir üst klasöre geçer', 'It goes to the parent folder'), t('Ana klasöre geçer', 'It goes to the home folder'), t('Klasörü siler', 'It deletes the folder')], 0),
  q('`ls -a` başka neyi de gösterir?', 'What else does `ls -a` show?', [t('Dosya boyutlarını', 'The file sizes'), t('Adı nokta ile başlayan gizli dosyaları', 'The hidden files whose name starts with a dot'), t('Yalnız klasörleri', 'Only the folders')], 1),
  q('`grep hata log.txt | wc -l` ne yazar?', 'What does `grep hata log.txt | wc -l` print?', [t('`hata` geçen satırların sayısını', 'The number of lines with `hata`'), t('`log.txt` dosyasının bütün satırlarını', 'All the lines of `log.txt`'), t('`hata` kelimesinin ilk satırını', 'The first line with the word `hata`')], 0),
  q('`chmod +x betik.sh` ne yapar?', 'What does `chmod +x betik.sh` do?', [t('Betiği çalıştırır', 'It runs the script'), t('Betiğe çalıştırma izni verir', 'It gives the script the permission to run'), t('Betiği yönetici yapar', 'It makes the script an administrator')], 1),
  q('`komut 2>/dev/null` ne yapar?', 'What does `command 2>/dev/null` do?', [t('Hata iletilerini atar', 'It discards the error messages'), t('Komutu 2 kez çalıştırır', 'It runs the command 2 times'), t('Çıktıyı `null` dosyasına yazar', 'It writes the output to the file `null`')], 0),
];

const PS: TestQuestion[] = [
  q('Hangi komut bulunduğun klasörü yazar?', 'Which command prints the folder you are in?', [same('`Get-ChildItem`'), same('`Get-Location`'), same('`Set-Location`')], 1),
  q('`cd ..` ne yapar?', 'What does `cd ..` do?', [t('Bir üst klasöre geçer', 'It goes to the parent folder'), t('C: sürücüsüne geçer', 'It goes to the C: drive'), t('Klasörü siler', 'It deletes the folder')], 0),
  q('`Get-ChildItem -Force` başka neyi de gösterir?', 'What else does `Get-ChildItem -Force` show?', [t('Gizli dosyaları', 'The hidden files'), t('Yalnız klasörleri', 'Only the folders'), t('Silinen dosyaları', 'The deleted files')], 0),
  q('`Get-Process | Sort-Object CPU -Descending` ne yapar?', 'What does `Get-Process | Sort-Object CPU -Descending` do?', [t('Süreçleri durdurur', 'It stops the processes'), t('Süreçleri işlemci kullanımına göre, en çoktan başlayarak sıralar', 'It sorts the processes by CPU use, the highest first'), t('İşlemci hızını yazar', 'It prints the CPU speed')], 1),
  q('`$env:PATH` nedir?', 'What is `$env:PATH`?', [t('Bir ortam değişkeni', 'An environment variable'), t('Bir dosya adı', 'A file name'), t('Bir cmdlet', 'A cmdlet')], 0),
  q('`.ps1` betikleri neden çalışmayabilir?', 'Why can `.ps1` scripts fail to run?', [t('Yürütme ilkesi (execution policy) izin vermez', 'The execution policy does not allow them'), t('PowerShell betik çalıştıramaz', 'PowerShell cannot run scripts'), t('Betik adı büyük harfle başlamalıdır', 'The script name must start with a capital letter')], 0),
];

const CMD: TestQuestion[] = [
  q('Hangi komut bulunduğun klasörü yazar?', 'Which command prints the folder you are in?', [t('Yalnız `cd`', 'Only `cd`'), same('`dir`'), same('`md`')], 0),
  q('`cd ..` ne yapar?', 'What does `cd ..` do?', [t('Bir üst klasöre geçer', 'It goes to the parent folder'), t('C: sürücüsüne geçer', 'It goes to the C: drive'), t('Klasörü siler', 'It deletes the folder')], 0),
  q('`dir /a` başka neyi de gösterir?', 'What else does `dir /a` show?', [t('Gizli ve sistem dosyalarını', 'The hidden and system files'), t('Yalnız klasörleri', 'Only the folders'), t('Dosyaların içini', 'The contents of the files')], 0),
  q('`findstr hata log.txt` ne yazar?', 'What does `findstr hata log.txt` print?', [t('`hata` geçen satırları', 'The lines with `hata`'), t('`hata` geçen dosyaların adlarını', 'The names of the files with `hata`'), t('Satır sayısını', 'The number of lines')], 0),
  q('`%ERRORLEVEL%` neyi tutar?', 'What does `%ERRORLEVEL%` hold?', [t('Son komutun çıkış kodunu', 'The exit code of the last command'), t('Hata sayısını', 'The number of errors'), t('Son hata iletisini', 'The last error message')], 0),
  q('`komut >nul 2>&1` ne yapar?', 'What does `command >nul 2>&1` do?', [t('Bütün çıktıyı ve hataları gizler', 'It hides all the output and the errors'), t('Komutu iki kez çalıştırır', 'It runs the command two times'), t('Çıktıyı `nul` adlı dosyaya kaydeder', 'It saves the output in a file named `nul`')], 0),
];

export function testFor(f: TestFamily): TestQuestion[] {
  return f === 'ps' ? PS : f === 'cmd' ? CMD : UNIX;
}

/** 0-2 correct: the beginning; 3-4: the middle; 5-6: the advanced modules */
export function levelOf(correct: number): 0 | 1 | 2 {
  return correct >= 5 ? 2 : correct >= 3 ? 1 : 0;
}
