#!/bin/bash
# Builds the image of the real Linux lab (public/tk-lab/) from Ubuntu 24.04 source packages.
# Needs: Ubuntu 24.04 (x86_64) with gcc-multilib libc6-dev-i386 flex bison bc cpio ncurses-bin,
# and the package linux-source-6.8.0. Output: bzImage and initramfs.cpio.gz in public/tk-lab/.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
OUT=$HERE/../../../../public/tk-lab
W=${WORK:-/tmp/tk-lab}
mkdir -p "$W" && cd "$W"
A=https://archive.ubuntu.com/ubuntu/pool/main/b

# 1. sources (Ubuntu archive) and their SHA-256
[ -f busybox_1.36.1.orig.tar.bz2 ] || curl -sLO $A/busybox/busybox_1.36.1.orig.tar.bz2
[ -f bash_5.2.21.orig.tar.xz ] || curl -sLO $A/bash/bash_5.2.21.orig.tar.xz
sha256sum -c <<SUM
b8cc24c9574d809e7279c3be349795c5d5ceb6fdf19ca709f80cde50e47de314  busybox_1.36.1.orig.tar.bz2
ec21ab4efd6bd7a6e2802fbda622b81bfc43a8095d721234d4bf075797683014  bash_5.2.21.orig.tar.xz
SUM
[ -d linux-source-6.8.0 ] || tar xjf /usr/src/linux-source-6.8.0.tar.bz2

# 2. BusyBox 1.36.1, static, i686
rm -rf busybox-1.36.1 && tar xjf busybox_1.36.1.orig.tar.bz2
(cd busybox-1.36.1 && make defconfig >/dev/null &&
  sed -i 's/^# CONFIG_STATIC is not set/CONFIG_STATIC=y/; s/^CONFIG_TC=y/# CONFIG_TC is not set/;
    s/^CONFIG_EXTRA_CFLAGS=""/CONFIG_EXTRA_CFLAGS="-m32 -march=i686"/; s/^CONFIG_EXTRA_LDFLAGS=""/CONFIG_EXTRA_LDFLAGS="-m32"/' .config &&
  make -j"$(nproc)" >/dev/null)

# 3. bash 5.2.21, static, i686 (configure runs its tests as 32-bit programs: no --host)
rm -rf bash-5.2.21 && tar xJf bash_5.2.21.orig.tar.xz
(cd bash-5.2.21 && CC="gcc -m32 -march=i686" CFLAGS=-Os ./configure --enable-static-link --without-bash-malloc --disable-nls >/dev/null &&
  make -j"$(nproc)" >/dev/null && strip bash)

# 4. Linux 6.8 (Ubuntu linux-source-6.8.0), i386, small configuration (lab/kernel.config)
cp "$HERE/kernel.config" linux-source-6.8.0/.config
(cd linux-source-6.8.0 && make ARCH=i386 olddefconfig >/dev/null && make ARCH=i386 -j"$(nproc)" bzImage >/dev/null)

# 5. the root file system in memory (initramfs)
R=$W/root && rm -rf "$R"
mkdir -p "$R"/{bin,sbin,etc,proc,sys,dev,tmp,root,home,usr/bin,usr/sbin,var/log}
chmod 1777 "$R/tmp"
cp busybox-1.36.1/busybox bash-5.2.21/bash "$R/bin/"
install -m 755 "$HERE/init" "$R/init"
cp "$HERE/profile" "$R/etc/profile"
# bash's own termcap library reads /etc/termcap (there is no ncurses in the image)
for t in xterm-256color xterm linux vt100 dumb; do infocmp -C -r $t; done > "$R/etc/termcap"
echo 'root:x:0:0:root:/root:/bin/bash' > "$R/etc/passwd"
echo 'root:x:0:' > "$R/etc/group"
echo 'root:!:1::::::' > "$R/etc/shadow" && chmod 600 "$R/etc/shadow"
(cd "$R" && find . | cpio -o -H newc --owner=0:0 2>/dev/null | gzip -9 > "$OUT/initramfs.cpio.gz")
cp linux-source-6.8.0/arch/x86/boot/bzImage "$OUT/bzImage"
ls -la "$OUT"
