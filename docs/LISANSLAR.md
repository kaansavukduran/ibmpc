# Lisans kaydı (K2)

Bu dosya, sitede dağıtılan her kod, ROM, disk imajı, BIOS ve yazı tipinin lisansını kaydeder. Kural (PLAN-MUZE bölüm 11): kaydı olmayan dosya depoya girmez.

Kontrol tarihi: 2026-12-09. Paket sürümleri `package.json` ve `node_modules/*/package.json` dosyalarından, FreeDOS lisansları her paketin kendi `APPINFO/*.LSM` kaydındaki `Copying-policy` satırından okundu.

## Müzenin kendi kodu ve içeriği

| Ne | Lisans | Not |
|---|---|---|
| Bu depodaki kod (`src/`, `tools/`, sayfalar) | MIT, [LICENSE](../LICENSE) | Telif: Kaan Savukduran |
| [Terminal Kadıköy](https://github.com/kaansavukduran/terminalkadikoy/tree/a6f8863) 1.39.0 | [MIT](../src/apps/terminal/LICENSE) | 2026-12-12 · Motorlar, komutlar ve dersler ortak. Müze menüsü, kayıt, PWA kapsamı ve laboratuvar yolu uyarlandı. |
| `public/tk-lab` | v86 BSD-2-Clause, SeaBIOS LGPL-3.0, Linux 6.8 ve BusyBox GPL-2.0, Bash GPL-3.0, glibc LGPL | [Kaynak sürümleri ve üretim yordamı](../src/apps/terminal/lab/README.md) · [v86 lisansı](../public/tk-lab/LICENSE.v86) |
| xterm 6.0.0, headless 6.0.0, addon-fit 0.11.0 | MIT | Terminal ve terminal ölçüleri |
| Fontsource 5.3.1 | Cascadia Mono ve DejaVu Mono OFL-1.1, Ubuntu Mono UFL-1.0 (paket beyanları) | Ortak arayüzde teknik değerler ve Terminal profilleri |
| 4.38–4.39 konsol demoları | Müze MIT | Yeni donanım profilleri özgün mini oyunları kullanır. Üçüncü taraf oyun arşivi eklenmedi. |
| `public/roms/muze-demo.nes`, `public/roms/muze-demo.gb` | MIT | Bu proje için yazıldı; üreten betikler `tools/demo-nes.py`, `tools/demo-gb.py`. Logo ya da başka oyunun kodu yok |
| Cihazların 3D modelleri, ekranları, mini oyunları, BASIC yorumlayıcıları, 8080 çekirdeği, assembler ve ayrıştırıcılar | MIT | Hepsi müzenin kendi kodu; gerçek ürünlerin logoları ve bitmapleri kopyalanmadı |

## Kütüphaneler (npm)

| Paket | Sürüm | Lisans | Kullanıldığı yer |
|---|---|---|---|
| [v86](https://github.com/copy/v86) | 0.5.494 | BSD-2-Clause | IBM PC sayfasında x86 emülasyonu |
| [jsnes](https://github.com/bfirsh/jsnes) | 3.1.0 | Apache-2.0 | NES gerçek emülasyonu |
| [gameboy-emulator](https://github.com/roblouie/gameboy-emulator) | 1.1.2 | ISC | Game Boy gerçek emülasyonu |
| [three](https://github.com/mrdoob/three.js) | 0.187.0 | MIT | 3D sahneler |
| @fontsource/press-start-2p | 5.3.1 | SIL OFL 1.1 | Konsol ekranlarında piksel yazı tipi |
| @fontsource/vt323 | 5.3.1 | SIL OFL 1.1 | Terminal ekranlarında yazı tipi |

## BIOS dosyaları (`public/bios`)

| Dosya | Ne | Lisans | Kaynak kodu |
|---|---|---|---|
| `seabios.bin` | SeaBIOS (v86 deposunun `bios/` klasöründen) | LGPL-3.0 | https://www.seabios.org ve https://github.com/coreboot/seabios |
| `vgabios.bin` | SeaVGABIOS (dosyanın içinde "SeaBIOS VBE Adapter" yazıyor) | LGPL-3.0 | Aynı SeaBIOS deposu, `vgasrc/` |

## FreeDOS disketi (`public/disks/freedos-a.img`)

`tools/build-disk.sh` resmî FreeDOS 1.3 paketlerinden üretir: önyükleme kesimi ve çekirdek FD13 Floppy Edition'dan, diğer programlar 1.3 deposundan. Paketlerin hepsi kendi zip dosyasında `SOURCE/` klasörüyle, yani kaynak koduyla birlikte dağıtılıyor; GPL'in kaynak sunma şartı için kaynak yeri aşağıdaki depodur:
https://www.ibiblio.org/pub/micro/pc-stuff/freedos/files/repositories/1.3/

| Paket | Sürüm | Diskteki dosya | Lisans (LSM kaydından) |
|---|---|---|---|
| kernel | 2043 | KERNEL.SYS, DOS/COUNTRY.SYS, DOS/SYS.COM | GPL-2.0 |
| freecom | 0.85a | COMMAND.COM | GPL-2.0 |
| edit | 0.9b | DOS/EDIT.EXE | GPL-2.0 |
| edlin | 2.24 | DOS/EDLIN.EXE | GPL-2.0 |
| tree | 3.7.2a | DOS/TREE.COM | GPL-2.0 (kamu malı findfile ve LGPL catgets ile) |
| xcopy | 1.7 | DOS/XCOPY.EXE | GPL-2.0 |
| diskcopy | beta 0.95 (rev A) | DOS/DISKCOPY.EXE | GPL-2.0 |
| mem | 1.12 | DOS/MEM.EXE | GPL-2.0 |
| more | 4.3a | DOS/MORE.EXE | GPL-2.0 |
| find | 3.0b LFN (rev A) | DOS/FIND.COM | GPL-2.0 |
| sort | 1.5.1a | DOS/SORT.EXE | GPL-2.0 |
| label | 1.5 | DOS/LABEL.EXE | GPL-2.0 |
| format | 0.92 | DOS/FORMAT.EXE | GNU GPL |
| choice | 4.4a | DOS/CHOICE.EXE | GPL-2.0 |
| deltree | 1.02g.mrlg (rev A) | DOS/DELTREE.COM | GPL-2.0 |
| mode | 2015-11-25a | DOS/MODE.COM | GPL-2.0 |
| attrib | 2.1a | DOS/ATTRIB.COM | GPL-2.0 |
| fc | 3.03a | DOS/FC.EXE | GPL-2.0 |
| bwbasic | 3.3 | BASIC/BWBASIC.EXE | GPL-2.0 |
| bwbasic (aynı paket) | CauseWay 3.49 | BASIC/DOS4GW.EXE | Kamu malı. Paketteki `DOS4GW.DOC`: "Renamed CWSTUB.EXE - CauseWay 3.49 Public Domain Version" |
| eliza | 1.01a | OYUNLAR/ELIZA.EXE | Kamu malı |
| hangman | 1.05b | OYUNLAR/HANGMAN.EXE | GPL-2.0 |
| sudoku86 | 1.0.3a | OYUNLAR/SUDOKU86.EXE, SDM2LEV.COM | BSD-2-Clause |
| blkdrop | v0.1 | OYUNLAR/BLKDROP.EXE | BSD-3-Clause |

Disketteki `DERSLER/` ve kök klasördeki metin dosyaları (`tools/disk-files`) bu projenin, MIT.
`public/disks/bos-b.img` boş, biçimlendirilmiş bir 1,44 MB disket: içerik yok.

## Bilinçli olarak dağıtılmayanlar

- Ticari ROM'lar, BIOS'lar ve işletim sistemleri (IBM BIOS, Commodore/Apple/Sinclair ROM'ları, Windows, Mac OS, PlayStation BIOS'u). Bu cihazlar ya müzenin kendi kodlarıyla canlandırılır ya da kullanıcı kendi dosyasını tarayıcıda açar; dosya cihazdan dışarı çıkmaz.
- Ticari oyunlar. Konsollardaki oyunlar müzenin kendi yazdığı mini oyunlar ve demo ROM'lardır.
- Şirket logoları ve ürün görselleri.
