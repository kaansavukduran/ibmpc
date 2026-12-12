# Gerçek Linux laboratuvarı / Real Linux lab

Uygulamadaki "Gerçek Linux" sekmesi, tarayıcıda [v86](https://github.com/copy/v86) ile 32-bit (i686) bir bilgisayar çalıştırır.
The "Real Linux" tab runs a 32-bit (i686) computer in the browser with [v86](https://github.com/copy/v86).

## Bileşenler / Components (`public/tk-lab/`)

| Dosya / file | Kaynak / source | Lisans / licence |
|---|---|---|
| `libv86.mjs`, `v86.wasm` | v86 0.5.494 (npm `v86`) | BSD-2-Clause (`LICENSE.v86`) |
| `seabios.bin`, `vgabios.bin` | v86 deposu / repository (`bios/`), SeaBIOS | LGPL-3.0 |
| `bzImage` | Ubuntu `linux-source-6.8.0` (6.8.0-155.155), `kernel.config` | GPL-2.0 |
| `initramfs.cpio.gz` | Ubuntu `busybox` 1.36.1, `bash` 5.2.21; glibc 2.39 (Ubuntu 24.04) ile statik / static | GPL-2.0, GPL-3.0, LGPL-2.1 |

Kaynak kod / source code:

- https://archive.ubuntu.com/ubuntu/pool/main/l/linux/ (`linux-source-6.8.0`)
- https://archive.ubuntu.com/ubuntu/pool/main/b/busybox/
- https://archive.ubuntu.com/ubuntu/pool/main/b/bash/
- https://archive.ubuntu.com/ubuntu/pool/main/g/glibc/
- https://github.com/copy/v86

## Yeniden derleme / Rebuild

Ubuntu 24.04 (x86-64) üzerinde / on Ubuntu 24.04 (x86-64):

```sh
sudo apt-get install -y build-essential gcc-multilib bc bison flex libelf-dev cpio linux-source-6.8.0
lab/build.sh
```

`build.sh`, kaynakları indirir, SHA-256 değerlerini denetler ve `public/tk-lab/bzImage` ile `public/tk-lab/initramfs.cpio.gz` dosyalarını yazar.
`build.sh` downloads the sources, checks their SHA-256 values and writes `public/tk-lab/bzImage` and `public/tk-lab/initramfs.cpio.gz`.

- `kernel.config`: `tinyconfig` ve seri konsol, initramfs, proc, sysfs, devtmpfs, pty, Unix soketleri. `COMPAT_32BIT_TIME` gereklidir: glibc'nin i386 `pselect` çağrısı bunu kullanır; bu olmadan bash satır düzenleyicisi çalışmaz.
- `init`: dosya sistemlerini bağlar, `tk.user`, `tk.rows`, `tk.cols` çekirdek parametrelerini okur, kullanıcıyı ve örnek dosyaları oluşturur, `su -` ile bash açar.
- `profile`: `PATH`, `TERM`, renkli istem (Ubuntu ile aynı), `ls` ve `ll` takma adları.

## Sınırlar / Limits

- İnternet yok / no network.
- root ve `sudo` yok / no root, no `sudo`.
- Dosyalar yalnız bellekte; sayfa yenilenince silinir / files live in memory only.
- Pencere boyutu açılışta çekirdek parametresiyle, sonra ikinci seri bağlantı noktasıyla (ttyS1) gider; `init` bunu `stty` ile konsola yazar / the window size goes at boot as a kernel parameter, then on the second serial port (ttyS1); `init` sets it with `stty`.
- Komutların çoğu BusyBox'tır; seçenekleri GNU coreutils'ten farklı olabilir / most commands are BusyBox applets.
