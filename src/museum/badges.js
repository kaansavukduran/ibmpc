// Mastery badges (plan section 8.3). Each one is a closed-book exam: the lesson's own checks run, but the card shows
// only the goal: no step text, no "why", no "do it for me" (except steps listed in allowDo, which only set the stage).
export const BADGES = [
  { id: "bios", d: "win3", l: 1, title: "BIOS'ta açılış sırasını değiştirebilirim", titleEn: "I can change the boot order in the BIOS",
    goal: "Açılışta BIOS kurulumuna gir, önyükleme sırasını değiştir ve kaydet. Sistem açılmazsa nedenini bul, sırayı düzelt ve masaüstüne kadar aç.",
    goalEn: "Enter BIOS setup during start-up, change the boot order and save. If the system will not start, find out why, fix the order and get all the way to the desktop." },
  { id: "dos", d: "win3", l: 2, title: "MS-DOS'ta gezinebilirim", titleEn: "I can find my way around MS-DOS",
    goal: "Komut isteminde bulunduğun dizini göster, dizindeki dosyaları listele, deneme adlı bir dizin oluştur, sonra Windows'u başlat.",
    goalEn: "At the prompt, show the current directory, list the files in it, create a directory called deneme, then start Windows." },
  { id: "bash", d: "linux", l: 2, title: "bash kabuğunu kullanabilirim", titleEn: "I can use the bash shell",
    goal: "Bulunduğun dizini yazdır, dosyaları listele, deneme dizinini oluşturup içine gir. İçinde merhaba yazan not.txt dosyasını yönlendirmeyle (>) oluştur ve içeriğini ekrana yaz.",
    goalEn: "Print the current directory, list the files, create the deneme directory and go into it. Inside it, create not.txt containing merhaba with a redirect (>), then print its contents." },
  { id: "basic", d: "c64", l: 2, title: "BASIC'te program yazabilirim", titleEn: "I can write a BASIC program",
    goal: "Ekrana durmadan DUNYA yazan iki satırlık bir program yaz (satır 10 ve 20). Çalıştır, durdur ve programı listele.",
    goalEn: "Write a two-line program (lines 10 and 20) that prints DUNYA forever. Run it, stop it and list it." },
  { id: "tape", d: "spectrum", l: 5, title: "Kasetle çalışabilirim", titleEn: "I can work with cassette tape",
    goal: "Kasetteki ilk programı yükle ve çalıştır. Sonra kendi programını BENIM adıyla kasete kaydet.",
    goalEn: "Load the first program on the tape and run it. Then save your own program to tape under the name BENIM." },
  { id: "cpu", d: "altair", l: 4, allowDo: [1], title: "8080'i komut komut izleyebilirim", titleEn: "I can follow the 8080 instruction by instruction",
    goal: "CPU penceresini aç ve toplama programını yükle (bu adımda ⚡ serbest). Sonra programı tek tek komutlarla çalıştır: 5 ile 7'nin toplamı A yazmacına, ardından 0082 adresine yazılana kadar.",
    goalEn: "Open the CPU window and load the addition program (⚡ is allowed for this step). Then run it one instruction at a time until the sum of 5 and 7 is in register A and then stored at address 0082." },
  { id: "ibmpc", quiz: true, title: "Gerçek 5150'yi kullanabilirim", titleEn: "I can use a real 5150",
    goal: "IBM PC kursundaki bölüm sorularının hepsini tam puanla bitir. Makinede gerçek DOS çalışır; cevaplar sen seçene kadar gizlidir.",
    goalEn: "Finish every chapter quiz of the IBM PC course with a full score. The machine runs real DOS; answers stay hidden until you pick." },
  { id: "pc-post", app:"pctopla", href:"./pc-topla.html?build=compact",
    title: "Bir PC toplayabilirim", titleEn: "I can build a PC", where:"PC Topla · Montaj",whereEn:"PC Builder · Assembly",
    goal:"Uyumluluk hatalarını gider, rehberli veya serbest montajı kendin bitir ve POST’u geç.",
    goalEn:"Clear compatibility errors, finish a guided or free assembly yourself and pass POST." },
  { id: "pc", lab: 3, title: "Üç dönemde parça seçebilirim", titleEn: "I can choose parts across three eras",
    goal: "Atölyede üç farklı dönem için uyumlu bir PC topla: hiçbir uyumsuzluk hatası kalmasın.",
    goalEn: "In the workshop, build a compatible PC for three different eras, with no compatibility error left." },
];

// earned badges live in the shared progress record (src/shared/progress.ts), which the apps write to as well
export { earnedBadges, earnBadge } from "../shared/progress.ts";
/** Eras with a finished build in the workshop (lab.js stores them under atolye-built). */
export function labBuilt() { try { return Object.keys(JSON.parse(localStorage.getItem("atolye-built") || "{}")).length; } catch { return 0; } }
/** IBM PC course (ibm-pc.html, tutor.js): [full-score chapter quizzes, chapters with a quiz]. Loads the lesson data on demand. */
export async function ibmQuiz() {
  const { CHAPTERS } = await import("../lessons.js");
  let saved = {}; try { saved = JSON.parse(localStorage.getItem("ibmpc-kurs-v2") || "{}").quiz || {}; } catch { /* none */ }
  const withQuiz = CHAPTERS.filter((c) => c.quiz?.length);
  return [withQuiz.filter((c) => saved[c.id]?.score === c.quiz.length).length, withQuiz.length];
}
