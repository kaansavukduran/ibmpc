10 REM Sayi tahmin oyunu
20 RANDOMIZE TIMER
30 S = INT(RND * 100) + 1
40 D = 0
50 PRINT "1 ile 100 arasinda bir sayi tuttum."
60 INPUT "Tahminin"; T
70 D = D + 1
80 IF T < S THEN PRINT "Daha BUYUK": GOTO 60
90 IF T > S THEN PRINT "Daha KUCUK": GOTO 60
100 PRINT "Bildin!"; D; "denemede buldun."
110 END
