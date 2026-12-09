// FreeBSD: freebsd-version, pkg(8) and su(1).
import { def, Ctx, Shell } from '../shell';
import { PACKAGES, install } from './system';

const PKG_VERSION: Record<string, string> = { tree: '2.2.1', cowsay: '3.8.4' };
const installed = (sh: Shell, pkg: string) => !!sh.fs.lookup(`/usr/local/bin/${pkg}`);

def('freebsd-version', { env: 'freebsd', dir: '/bin', fn: (ctx) => {
  // -k: kernel, -r: running kernel, -u: userland
  const flags = ctx.args.join('').replace(/-/g, '') || 'u';
  for (const f of flags) {
    if (!'kru'.includes(f)) {
      ctx.err(`freebsd-version: illegal option -- ${f}\nusage: freebsd-version [-kru] [-j jail]\n`);
      return 1;
    }
    ctx.out('15.1-RELEASE\n');
  }
  return 0;
} });

async function ask(ctx: Ctx, q: string, yes: boolean): Promise<boolean> {
  if (yes) return true;
  const a = await ctx.sh.host.readLine(q);
  if (a === null) {
    ctx.out('\n');
    return false;
  }
  return /^y(es)?$/i.test(a.trim());
}

const REPO = 'Updating FreeBSD repository catalogue...\nFreeBSD repository is up to date.\nUpdating FreeBSD-base repository catalogue...\nFreeBSD-base repository is up to date.\nAll repositories are up to date.\n';

def('pkg', { env: 'freebsd', dir: '/usr/sbin', fn: async (ctx) => {
  const { sh } = ctx;
  const yes = ctx.args.includes('-y');
  const [sub, ...rest] = ctx.args.filter((a) => a !== '-y');
  const slow = (s: string, ms = 150) => sh.sleep(ms).then(() => ctx.out(s));
  if (!sub) {
    ctx.err('Usage: pkg [-v] [-d] [-l] [-N] [-j <jail name or id>|-c <chroot path>|-r <rootdir>] [-C <configuration file>] [-R <repo config dir>] [-o var=value] [-4|-6] <command> [<args>]\n\nFor more information on available commands and options see \'pkg help\'.\n');
    return 1;
  }
  if (sub === '-v' || sub === '--version') {
    ctx.out('2.4.2\n');
    return 0;
  }
  const needRoot = ['install', 'delete', 'remove', 'upgrade', 'update', 'autoremove'].includes(sub);
  if (needRoot && !sh.root) {
    ctx.err(sub === 'update' ? 'pkg: Insufficient privileges to update the repository catalogue.\n' : sub === 'delete' || sub === 'remove' ? 'pkg: Insufficient privileges to delete packages\n' : 'pkg: Insufficient privileges to install packages\n');
    return 77;
  }
  if (sub === 'update') {
    await slow(REPO, 500);
    return 0;
  }
  if (sub === 'upgrade') {
    await slow(REPO, 500);
    await slow('Checking for upgrades (0 candidates): 100%\nProcessing candidates (0 candidates): 100%\nChecking integrity... done (0 conflicting)\nYour packages are up to date.\n', 300);
    return 0;
  }
  if (sub === 'search') {
    const q = rest[0] ?? '';
    let hit = false;
    for (const [k, p] of Object.entries(PACKAGES)) {
      if (!k.includes(q)) continue;
      hit = true;
      ctx.out(`${`${k}-${PKG_VERSION[k]}`.padEnd(31)}${k === 'tree' ? 'Non-graphical, recursive directory listing command' : p.desc.arch.replace(/ \(.*\)$/, '')}\n`);
    }
    if (!hit) {
      ctx.err('No packages available to install matching \'' + q + '\' have been found in the repositories\n');
      return 1;
    }
    return 0;
  }
  if (sub === 'info') {
    const base = [['pkg', '2.4.2'], ['FreeBSD-runtime', '15.1']];
    if (!rest.length) {
      for (const [k, v] of base) ctx.out(`${`${k}-${v}`.padEnd(31)}${k === 'pkg' ? 'Package manager' : 'FreeBSD runtime'}\n`);
      for (const k of Object.keys(PACKAGES)) if (installed(sh, k)) ctx.out(`${`${k}-${PKG_VERSION[k]}`.padEnd(31)}${k === 'tree' ? 'Non-graphical, recursive directory listing command' : 'Configurable speaking/thinking cow'}\n`);
      return 0;
    }
    const k = rest[0];
    if (!PACKAGES[k] || !installed(sh, k)) {
      ctx.err(`pkg: No package(s) matching ${k}\n`);
      return 70;
    }
    ctx.out(`${k}-${PKG_VERSION[k]}\nName           : ${k}\nVersion        : ${PKG_VERSION[k]}\nInstalled on   : ${new Date().toUTCString()}\nOrigin         : sysutils/${k}\nArchitecture   : FreeBSD:15:amd64\nPrefix         : /usr/local\nRepository     : FreeBSD [pkg+https://pkg.FreeBSD.org/\${ABI}/quarterly]\n`);
    return 0;
  }
  if (sub === 'install' || sub === 'add') {
    await slow(REPO, 500);
    const missing = rest.filter((t) => !PACKAGES[t]);
    if (!rest.length) return 0;
    if (missing.length) {
      ctx.err(`pkg: No packages available to install matching '${missing[0]}' have been found in the repositories\n`);
      return 1;
    }
    const todo = rest.filter((t) => !installed(sh, t));
    if (!todo.length) {
      ctx.out('Checking integrity... done (0 conflicting)\nThe most recent versions of packages are already installed\n');
      return 0;
    }
    const kib = todo.reduce((n, t) => n + PACKAGES[t].kib, 0);
    ctx.out(`The following ${todo.length} package(s) will be affected (of 0 checked):\n\nNew packages to be INSTALLED:\n${todo.map((t) => `\t${t}: ${PKG_VERSION[t]} [FreeBSD]\n`).join('')}\nNumber of packages to be installed: ${todo.length}\n\n${Math.round(kib / 2.1)} KiB to be downloaded.\n\n`);
    if (!(await ask(ctx, 'Proceed with this action? [y/N]: ', yes))) return 1;
    for (let i = 0; i < todo.length; i++) await slow(`[${i + 1}/${todo.length}] Fetching ${todo[i]}-${PKG_VERSION[todo[i]]}.pkg: 100%   ${Math.round(PACKAGES[todo[i]].kib / 2.1)} KiB  48.1kB/s    00:01    \n`, 400);
    ctx.out('Checking integrity... done (0 conflicting)\n');
    for (let i = 0; i < todo.length; i++) {
      await slow(`[${i + 1}/${todo.length}] Installing ${todo[i]}-${PKG_VERSION[todo[i]]}...\n`, 200);
      await slow(`[${i + 1}/${todo.length}] Extracting ${todo[i]}-${PKG_VERSION[todo[i]]}: 100%\n`, 200);
      install(ctx, todo[i], '/usr/local/bin');
    }
    return 0;
  }
  if (sub === 'delete' || sub === 'remove') {
    const todo = rest.filter((t) => PACKAGES[t] && installed(sh, t));
    if (!todo.length) {
      ctx.out('No packages matched for pattern \'' + (rest[0] ?? '') + '\'\n\nChecking integrity... done (0 conflicting)\n0 packages requested for removal: 0 locked, 0 missing\n');
      return 0;
    }
    ctx.out(`Checking integrity... done (0 conflicting)\nDeinstallation has been requested for the following ${todo.length} packages (of 0 packages in the universe):\n\nInstalled packages to be REMOVED:\n${todo.map((t) => `\t${t}: ${PKG_VERSION[t]}\n`).join('')}\nNumber of packages to be removed: ${todo.length}\n\n`);
    if (!(await ask(ctx, 'Proceed with deinstalling packages? [y/N]: ', yes))) return 1;
    for (let i = 0; i < todo.length; i++) {
      await slow(`[${i + 1}/${todo.length}] Deinstalling ${todo[i]}-${PKG_VERSION[todo[i]]}...\n[${i + 1}/${todo.length}] Deleting files for ${todo[i]}-${PKG_VERSION[todo[i]]}: 100%\n`, 300);
      const was = sh.fs.asRoot;
      sh.fs.asRoot = true;
      sh.fs.remove(`/usr/local/bin/${todo[i]}`);
      sh.fs.asRoot = was;
    }
    return 0;
  }
  ctx.err(`pkg: unknown command: ${sub}\n\nFor more information on available commands and options see 'pkg help'.\n`);
  return 1;
} });

// su: become root (FreeBSD has no sudo in the base system)
def('su', { env: 'freebsd', dir: '/usr/bin', fn: async (ctx) => {
  const { sh } = ctx;
  const args = ctx.args.filter((a) => a !== '-' && a !== '-l' && a !== '-m');
  const cIdx = args.indexOf('-c');
  if (sh.root && cIdx < 0) {
    ctx.err('su: already root\n');
    return 1;
  }
  if (!sh.root) {
    const pw = await sh.host.readLine('Password:', true);
    ctx.out('\n');
    if (!pw) {
      ctx.err('su: Sorry\n');
      return 1;
    }
  }
  if (cIdx >= 0) {
    const cmd = args.slice(cIdx + 1).join(' ');
    const was = sh.root;
    sh.root = true;
    sh.fs.asRoot = true;
    try {
      return await sh.invoke(['sh', '-c', cmd], { stdin: ctx.stdin, out: ctx.out, err: ctx.err, isTTY: ctx.isTTY, inTTY: ctx.inTTY });
    } finally {
      sh.root = was;
      sh.fs.asRoot = was;
    }
  }
  sh.enterRoot();
  return 0;
} });

// tty: the terminal device (FreeBSD's first text console is ttyv0)
def('tty', (ctx) => {
  if (!ctx.inTTY) {
    ctx.out('not a tty\n');
    return 1;
  }
  const vt = ctx.sh.host.ttyName?.();
  if (vt) return ctx.out(vt + '\n'), 0;
  const env = ctx.sh.opt.env;
  ctx.out(env === 'freebsd' ? '/dev/ttyv0\n' : ctx.sh.opt.flavor === 'bsd' ? '/dev/ttys000\n' : '/dev/pts/0\n');
  return 0;
});

const SYSCTL: Record<string, string> = {
  'kern.ostype': 'FreeBSD',
  'kern.osrelease': '15.1-RELEASE',
  'kern.hostname': 'freebsd',
  'hw.machine': 'amd64',
  'hw.ncpu': '4',
  'hw.physmem': '8524431360',
  'hw.model': 'Intel(R) Core(TM) i5-8250U CPU @ 1.60GHz',
  'kern.vt.enable_bell': '0',
};
def('sysctl', { env: 'freebsd', dir: '/sbin', fn: (ctx) => {
  const n = ctx.args.includes('-n');
  const names = ctx.args.filter((a) => !a.startsWith('-'));
  if (!names.length) {
    ctx.err('usage: sysctl [-bdehiNnoqTtWx] [ -B <bufsize> ] [-f filename] name[=value] ...\n       sysctl [-bdehNnoqTtWx] [ -B <bufsize> ] -a\n');
    return 1;
  }
  let code = 0;
  for (const name of names) {
    const keys = Object.keys(SYSCTL).filter((k) => k === name || k.startsWith(name + '.'));
    if (!keys.length) {
      ctx.err(`sysctl: unknown oid '${name}'\n`);
      code = 1;
    }
    for (const k of keys) ctx.out(n ? `${SYSCTL[k]}\n` : `${k}: ${SYSCTL[k]}\n`);
  }
  return code;
} });
