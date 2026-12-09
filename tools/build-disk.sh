#!/usr/bin/env bash
# Builds the virtual PC's floppies from official FreeDOS 1.3 packages.
#   public/disks/freedos-a.img  1.44 MB bootable system disk (drive A:)
#   public/disks/bos-b.img      1.44 MB blank formatted disk (drive B:)
# Needs: curl, unzip, mtools. Sources: https://www.ibiblio.org/pub/micro/pc-stuff/freedos/
set -euo pipefail
export MTOOLS_SKIP_CHECK=1

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WORK="${WORK:-$(mktemp -d)}"
OUT="$ROOT/public/disks"
FILES="$ROOT/tools/disk-files"
MIRROR=https://www.ibiblio.org/pub/micro/pc-stuff/freedos/files
REPO=$MIRROR/repositories/1.3
mkdir -p "$WORK/pkg" "$WORK/x" "$OUT"

fetch() { [ -s "$2" ] || curl -fsSL "$1" -o "$2"; }

# 1. Boot sector + 8086 kernel come from the official boot floppy.
fetch "$MIRROR/distributions/1.3/official/FD13-FloppyEdition.zip" "$WORK/floppy.zip"
unzip -o -q -j "$WORK/floppy.zip" "144m/x86BOOT.img" -d "$WORK"
A="$WORK/a.img"
cp "$WORK/x86BOOT.img" "$A"
# Keep KERNEL.SYS (8086 build) and the boot sector; drop the installer.
mdel -i "$A" ::FDAUTO.BAT ::FDCONFIG.SYS ::SETUP.BAT
mdeltree -i "$A" ::FREEDOS
mlabel -i "$A" ::IBMPC5150

# 2. Packages: group/name  ->  files to take (zip path:disk path)
PKGS="
base/freecom   BIN/COMMAND.COM:/COMMAND.COM
base/kernel    BIN/COUNTRY.SYS:/DOS/COUNTRY.SYS BIN/SYS.COM:/DOS/SYS.COM
base/edit      BIN/EDIT.EXE:/DOS/EDIT.EXE
base/edlin     BIN/EDLIN.EXE:/DOS/EDLIN.EXE
base/tree      BIN/TREE.COM:/DOS/TREE.COM
base/xcopy     BIN/XCOPY.EXE:/DOS/XCOPY.EXE
base/diskcopy  BIN/DISKCOPY.EXE:/DOS/DISKCOPY.EXE
base/mem       BIN/MEM.EXE:/DOS/MEM.EXE
base/more      BIN/MORE.EXE:/DOS/MORE.EXE
base/find      BIN/FIND.COM:/DOS/FIND.COM
base/sort      BIN/SORT.EXE:/DOS/SORT.EXE
base/label     BIN/LABEL.EXE:/DOS/LABEL.EXE
base/format    BIN/FORMAT.EXE:/DOS/FORMAT.EXE
base/choice    BIN/CHOICE.EXE:/DOS/CHOICE.EXE
base/deltree   BIN/DELTREE.COM:/DOS/DELTREE.COM
base/mode      BIN/MODE.COM:/DOS/MODE.COM
base/attrib    BIN/ATTRIB.COM:/DOS/ATTRIB.COM
base/fc        BIN/FC.EXE:/DOS/FC.EXE
devel/bwbasic  DEVEL/BWBASIC/BWBASIC.EXE:/BASIC/BWBASIC.EXE DEVEL/BWBASIC/DOS4GW.EXE:/BASIC/DOS4GW.EXE
games/eliza    GAMES/ELIZA/ELIZA.EXE:/OYUNLAR/ELIZA.EXE
games/hangman  GAMES/HANGMAN/HANGMAN.EXE:/OYUNLAR/HANGMAN.EXE
games/sudoku86 GAMES/SUDOKU86/SUDOKU86.EXE:/OYUNLAR/SUDOKU86.EXE GAMES/SUDOKU86/SDM2LEV.COM:/OYUNLAR/SDM2LEV.COM
games/blkdrop  GAMES/BLKDROP/BLKDROP.EXE:/OYUNLAR/BLKDROP.EXE
"
mmd -i "$A" ::DOS ::BASIC ::OYUNLAR ::DERSLER
echo "$PKGS" | while read -r pkg rest; do
  [ -z "$pkg" ] && continue
  name=$(basename "$pkg")
  fetch "$REPO/$pkg.zip" "$WORK/pkg/$name.zip"
  rm -rf "$WORK/x/$name"; unzip -o -q "$WORK/pkg/$name.zip" -d "$WORK/x/$name"
  for pair in $rest; do
    src=${pair%%:*}; dst=${pair#*:}
    mcopy -o -i "$A" "$WORK/x/$name/$src" "::$dst"
  done
done

# 3. Our own files (DOS line endings).
for f in "$FILES"/root/* "$FILES"/dersler/*; do
  dir=$([ "$(basename "$(dirname "$f")")" = dersler ] && echo /DERSLER || echo)
  sed 's/$/\r/' "$f" > "$WORK/tmp.txt"
  mcopy -o -i "$A" "$WORK/tmp.txt" "::$dir/$(basename "$f")"
done

cp "$A" "$OUT/freedos-a.img"

# 4. Blank B: disk for FORMAT / COPY / DISKCOPY lessons.
B="$OUT/bos-b.img"
rm -f "$B"
mformat -C -f 1440 -v BOS -i "$B" ::

echo "A: $(mdir -i "$OUT/freedos-a.img" :: | tail -1)"
mdir -/ -b -i "$OUT/freedos-a.img" ::
