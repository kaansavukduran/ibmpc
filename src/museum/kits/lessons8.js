// Shared beginner lessons for Microsoft-BASIC home computers. o: { enter, stop, hello, ready }
export function basicLessons(o = {}) {
  const enter = o.enter || "Enter";
  const stop = o.stop || "Esc";
  return [
    { title: "İlk komutlar", steps: [
      { t: `Yaz: <code>PRINT "MERHABA"</code> ve <b>${enter}</b>.`, type: 'PRINT "MERHABA"\n', check: (S) => S.printed.some((p) => p.includes("MERHABA")),
        why: "PRINT ekrana yazar. Tırnak içindeki her şey olduğu gibi çıkar." },
      { t: "Hesap yaptır: <code>PRINT 7*6</code>", type: "PRINT 7*6\n", check: (S) => S.printed.some((p) => p.trim() === "42") },
      { t: "Bilerek yanlış yaz: <code>PRIMT 1</code>", type: "PRIMT 1\n", check: (S) => S.errors >= 1,
        why: "Bilgisayar yanlış yazılmış komutu anlamaz ve hata mesajı verir. Hiçbir şey bozulmaz." },
    ] },
    { title: "İlk program", steps: [
      { t: 'Satır numarasıyla yaz: <code>10 PRINT "DUNYA"</code>', type: '10 PRINT "DUNYA"\n', check: (S) => S.lines >= 1,
        why: "Başında sayı olan satır hemen çalışmaz; programa eklenir. Numara sırayı belirler." },
      { t: "Yaz: <code>20 GOTO 10</code>", type: "20 GOTO 10\n", check: (S) => S.lines >= 2, why: "GOTO 10 = 10. satıra geri dön. Bu bir sonsuz döngü." },
      { t: "Çalıştır: <code>RUN</code>", type: "RUN\n", check: (S) => S.ran >= 1 },
      { t: `Durdur: <b>${stop}</b> (alttaki ilk özel düğme de olur).`, check: (S) => S.breaks >= 1, doIt: (os) => os.key({ key: "Escape", ctrl: false, alt: false, shift: false }) },
      { t: "Programı listele: <code>LIST</code>", type: "LIST\n", check: (S) => S.listed >= 1 },
    ] },
    { title: "Değişken ve döngü", steps: [
      { t: "Bir kutuya sayı koy: <code>A=5</code>, sonra <code>PRINT A*A</code>", type: "A=5\nPRINT A*A\n", check: (S) => S.printed.some((p) => p.trim() === "25"),
        why: "A bir değişken: içine sayı koyduğun, adı olan bir kutu." },
      { t: "Programı sil: <code>NEW</code>", type: "NEW\n", check: (S) => S.typed.includes("NEW") },
      { t: "Döngü: <code>10 FOR I=1 TO 5</code>, <code>20 PRINT I</code>, <code>30 NEXT I</code>, sonra <code>RUN</code>",
        type: "10 FOR I=1 TO 5\n20 PRINT I\n30 NEXT I\nRUN\n", check: (S) => S.printed.some((p) => p.trim() === "5") && S.ran >= 2,
        why: "FOR ile NEXT arasındaki satırlar I sayacı 1'den 5'e varana kadar tekrar eder." },
    ] },
    { title: "Soru soran program", steps: [
      { t: "Programı sil: <code>NEW</code>", type: "NEW\n", check: (S) => S.typed.filter((t) => t === "NEW").length >= 2 },
      { t: 'Yaz: <code>10 INPUT "ADIN";A$</code>, <code>20 PRINT "MERHABA ";A$</code>, sonra <code>RUN</code>',
        type: '10 INPUT "ADIN";A$\n20 PRINT "MERHABA ";A$\nRUN\n', check: (S) => S.inputs >= 1,
        why: "INPUT program çalışırken senden bilgi ister. Sonu $ olan değişken (A$) yazı tutar." },
      { t: `Bir isim yaz ve <b>${enter}</b>.`, type: "DUNYA\n", check: (S) => S.printed.filter((p) => p === "MERHABA ").length >= 1 },
    ] },
  ];
}
