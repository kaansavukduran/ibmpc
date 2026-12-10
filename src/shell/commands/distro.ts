// Package managers of Arch Linux (pacman 7) and Fedora 45 (dnf5, rpm).
import { def, Ctx, Shell, IO } from '../shell';
import { PACKAGES, install } from './system';

const installed = (sh: Shell, pkg: string) => !!sh.fs.lookup(`/usr/bin/${pkg}`);

function uninstall(sh: Shell, pkg: string) {
  const was = sh.fs.asRoot;
  sh.fs.asRoot = true;
  try {
    sh.fs.remove(`/usr/bin/${pkg}`);
  } finally {
    sh.fs.asRoot = was;
  }
}

/** yes/no question; def is the answer for an empty line */
async function ask(ctx: Ctx, q: string, yesDefault: boolean, noconfirm: boolean): Promise<boolean> {
  if (noconfirm) {
    ctx.out(q + (yesDefault ? '\n' : 'y\n'));
    return true;
  }
  const a = await ctx.sh.host.readLine(q);
  if (a === null) {
    ctx.out('\n');
    return false;
  }
  const v = a.trim().toLowerCase();
  return v === '' ? yesDefault : v === 'y' || v === 'yes';
}

// ---------------------------------------------------------------- pacman
/** pacman's progress line: the text, then a bar at the right side of an 80-column line */
const bar = (text: string) => `${text.padEnd(50)} [${'#'.repeat(22)}] 100%\n`;

/** programs of the base packages, for pacman -Qo and rpm -qf */
const COREUTILS = ['ls', 'cat', 'cp', 'mv', 'rm', 'mkdir', 'touch', 'echo', 'pwd', 'head', 'tail', 'sort', 'wc', 'chmod', 'id', 'whoami', 'uname'];
const ARCH_OWNERS: Record<string, string> = { bash: 'bash', grep: 'grep', nano: 'nano', pacman: 'pacman', sudo: 'sudo', ...Object.fromEntries(COREUTILS.map((c) => [c, 'coreutils'])) };
const FEDORA_OWNERS: Record<string, string> = { bash: 'bash', nano: 'nano', dnf: 'dnf5', dnf5: 'dnf5', sudo: 'sudo', ...Object.fromEntries(COREUTILS.map((c) => [c, 'coreutils'])) };

/** packages of a small Arch install, for pacman -Q */
const ARCH_BASE: [string, string][] = [
  ['base', '3-2'], ['bash', '5.3.3-2'], ['coreutils', '9.9-1'], ['grep', '3.12-2'], ['linux', '7.1.3.arch2-2'], ['nano', '8.6-1'], ['pacman', '7.1.0.r9.g54d9411-1'], ['sudo', '1.9.17.p2-2'],
];

def('pacman', { env: 'arch', dir: '/usr/bin', fn: async (ctx) => {
  const { sh } = ctx;
  const noconfirm = ctx.args.includes('--noconfirm');
  const args = ctx.args.filter((a) => a !== '--noconfirm' && a !== '--needed');
  const op = args.find((a) => /^-[A-Za-z]+$/.test(a)) ?? '';
  const targets = args.filter((a) => !a.startsWith('-'));
  const L = op.slice(1);
  const slow = (s: string, ms = 120) => sh.sleep(ms).then(() => ctx.out(s));
  if (!op) {
    if (ctx.args.includes('--version') || ctx.args.includes('-V')) {
      ctx.out('\n .--.                  Pacman v7.1.0 - libalpm v16.0.1\n/ _.-\' .-.  .-.  .-.   Copyright (C) 2006-2025 Pacman Development Team\n\\  \'-. \'-\'  \'-\'  \'-\'   Copyright (C) 2002-2006 Judd Vinet\n \'--\'\n                       This program may be freely redistributed under\n                       the terms of the GNU General Public License.\n\n');
      return 0;
    }
    ctx.err('error: no operation specified (use -h for help)\n');
    return 1;
  }
  const kind = L[0];
  if (kind === 'h') {
    ctx.out('usage:  pacman <operation> [...]\noperations:\n    pacman {-h --help}\n    pacman {-V --version}\n    pacman {-D --database} <options> <package(s)>\n    pacman {-F --files}    [options] [file(s)]\n    pacman {-Q --query}    [options] [package(s)]\n    pacman {-R --remove}   [options] <package(s)>\n    pacman {-S --sync}     [options] [package(s)]\n    pacman {-T --deptest}  [options] [package(s)]\n    pacman {-U --upgrade}  [options] <file(s)>\n\nuse \'pacman {-h --help}\' with an operation for available options\n');
    return 0;
  }
  // ----- -Q: the local database
  if (kind === 'Q') {
    const local: [string, string][] = [...ARCH_BASE, ...Object.entries(PACKAGES).filter(([k]) => installed(sh, k)).map(([k, p]) => [k, p.arch] as [string, string])].sort((a, b) => a[0].localeCompare(b[0]));
    if (!targets.length) {
      for (const [k, v] of local) ctx.out(`${k} ${v}\n`);
      return 0;
    }
    if (L.includes('o')) {
      // -Qo: the package that owns a file
      let code = 0;
      for (const t of targets) {
        const abs = sh.abs(t);
        if (!sh.fs.lookup(abs)) {
          ctx.err(`error: failed to read file '${t}': No such file or directory\n`);
          code = 1;
          continue;
        }
        const name = abs.startsWith('/usr/bin/') ? abs.slice(9) : '';
        const owner = ARCH_OWNERS[name] ?? (PACKAGES[name] && installed(sh, name) ? name : null);
        const hit = owner ? local.find(([k]) => k === owner) : null;
        if (hit) ctx.out(`${abs} is owned by ${hit[0]} ${hit[1]}\n`);
        else {
          ctx.err(`error: No package owns ${abs}\n`);
          code = 1;
        }
      }
      return code;
    }
    let code = 0;
    for (const t of targets) {
      const hit = local.find(([k]) => k === t);
      if (!hit) {
        ctx.err(`error: package '${t}' was not found\n`);
        code = 1;
        continue;
      }
      if (L.includes('i')) {
        const p = PACKAGES[t];
        ctx.out(`Name            : ${t}\nVersion         : ${hit[1]}\nDescription     : ${p ? p.desc.arch : t}\nArchitecture    : x86_64\nURL             : https://archlinux.org/packages/?name=${t}\nLicenses        : GPL-2.0-or-later\nInstalled Size  : ${p ? p.kib : 1024}.00 KiB\nInstall Reason  : Explicitly installed\n\n`);
      } else ctx.out(`${hit[0]} ${hit[1]}\n`);
    }
    return code;
  }
  // ----- -S: the sync databases
  if (kind === 'S') {
    if (L.includes('s')) {
      const q = targets[0] ?? '';
      let hit = false;
      for (const [k, p] of Object.entries(PACKAGES)) {
        if (!k.includes(q) && !p.desc.arch.toLowerCase().includes(q.toLowerCase())) continue;
        hit = true;
        ctx.out(`\x1b[1m\x1b[35mextra/\x1b[0m\x1b[1m${k} \x1b[32m${p.arch}\x1b[0m${installed(sh, k) ? ' \x1b[1m\x1b[36m[installed]\x1b[0m' : ''}\n    ${p.desc.arch}\n`);
      }
      return hit ? 0 : 1;
    }
    if (L.includes('i')) {
      const p = PACKAGES[targets[0] ?? ''];
      if (!p) {
        ctx.err(`error: package '${targets[0] ?? ''}' was not found\n`);
        return 1;
      }
      ctx.out(`Repository      : extra\nName            : ${targets[0]}\nVersion         : ${p.arch}\nDescription     : ${p.desc.arch}\nArchitecture    : x86_64\nDownload Size   : ${(p.kib / 2.1).toFixed(2)} KiB\nInstalled Size  : ${p.kib.toFixed(2)} KiB\n\n`);
      return 0;
    }
    if (!sh.root) {
      ctx.err('error: you cannot perform this operation unless you are root.\n');
      return 1;
    }
    if (L.includes('y')) {
      await slow(':: Synchronizing package databases...\n', 200);
      await slow(' core is up to date\n', 250);
      await slow(' extra is up to date\n', 250);
    }
    if (L.includes('u') && !targets.length) {
      await slow(':: Starting full system upgrade...\n', 200);
      await slow(' there is nothing to do\n', 300);
      return 0;
    }
    if (!targets.length) {
      if (L.includes('y')) return 0;
      ctx.err('error: no targets specified (use -h for help)\n');
      return 1;
    }
    for (const t of targets) {
      if (!PACKAGES[t]) {
        ctx.err(`error: target not found: ${t}\n`);
        return 1;
      }
    }
    for (const t of targets) if (installed(sh, t)) ctx.err(`warning: ${t}-${PACKAGES[t].arch} is up to date -- reinstalling\n`);
    const size = targets.reduce((n, t) => n + PACKAGES[t].kib, 0) / 1024;
    await slow('resolving dependencies...\nlooking for conflicting packages...\n', 300);
    ctx.out(`\nPackages (${targets.length}) ${targets.map((t) => `${t}-${PACKAGES[t].arch}`).join('  ')}\n\nTotal Download Size:   ${(size / 2.1).toFixed(2)} MiB\nTotal Installed Size:  ${size.toFixed(2)} MiB\n\n`);
    if (!(await ask(ctx, ':: Proceed with installation? [Y/n] ', true, noconfirm))) return 1;
    await slow(':: Retrieving packages...\n', 200);
    for (const t of targets) await slow(` ${t}-${PACKAGES[t].arch}-x86_64 downloading...\n`, 400);
    const n = targets.length;
    for (const s of ['checking keys in keyring', 'checking package integrity', 'loading package files', 'checking for file conflicts', 'checking available disk space']) await slow(bar(`(${n}/${n}) ${s}`), 150);
    await slow(':: Processing package changes...\n', 150);
    for (let i = 0; i < n; i++) {
      await slow(bar(`(${i + 1}/${n}) ${installed(sh, targets[i]) ? 'reinstalling' : 'installing'} ${targets[i]}`), 250);
      install(ctx, targets[i], '/usr/bin');
    }
    await slow(':: Running post-transaction hooks...\n(1/1) Arming ConditionNeedsUpdate...\n', 200);
    return 0;
  }
  // ----- -R: remove
  if (kind === 'R') {
    if (!sh.root) {
      ctx.err('error: you cannot perform this operation unless you are root.\n');
      return 1;
    }
    if (!targets.length) {
      ctx.err('error: no targets specified (use -h for help)\n');
      return 1;
    }
    for (const t of targets) {
      if (!PACKAGES[t] || !installed(sh, t)) {
        ctx.err(`error: target not found: ${t}\n`);
        return 1;
      }
    }
    const size = targets.reduce((n, t) => n + PACKAGES[t].kib, 0) / 1024;
    await slow('checking dependencies...\n', 300);
    ctx.out(`\nPackages (${targets.length}) ${targets.map((t) => `${t}-${PACKAGES[t].arch}`).join('  ')}\n\nTotal Removed Size:  ${size.toFixed(2)} MiB\n\n`);
    if (!(await ask(ctx, ':: Do you want to remove these packages? [Y/n] ', true, noconfirm))) return 1;
    await slow(':: Processing package changes...\n', 150);
    const n = targets.length;
    for (let i = 0; i < n; i++) {
      await slow(bar(`(${i + 1}/${n}) removing ${targets[i]}`), 250);
      uninstall(sh, targets[i]);
    }
    await slow(':: Running post-transaction hooks...\n(1/1) Arming ConditionNeedsUpdate...\n', 200);
    return 0;
  }
  ctx.err(`pacman: invalid option -- '${L[0]}'\n`);
  return 1;
} });

// ---------------------------------------------------------------- dnf5
const FEDORA_BASE: [string, string, string][] = [
  ['bash', '5.3.0-2.fc45', 'anaconda'], ['coreutils', '9.8-3.fc45', 'anaconda'], ['dnf5', '5.2.17.0-1.fc45', 'anaconda'], ['kernel', '7.2.15-300.fc45', 'anaconda'], ['nano', '8.6-1.fc45', 'anaconda'], ['sudo', '1.9.17-4.p2.fc45', 'anaconda'],
];
const kib = (n: number) => `${n.toFixed(1)} KiB`;
const REPOS = 'Updating and loading repositories:\nRepositories loaded.\n';

const dnf = async (ctx: Ctx) => {
  const { sh } = ctx;
  const yes = ctx.args.includes('-y') || ctx.args.includes('--assumeyes');
  const args = ctx.args.filter((a) => !a.startsWith('-') || a === '--installed');
  const [sub, ...rest] = args;
  const targets = rest.filter((a) => !a.startsWith('-'));
  const slow = (s: string, ms = 120) => sh.sleep(ms).then(() => ctx.out(s));
  if (ctx.args.includes('--version')) {
    ctx.out('dnf5 version 5.2.17.0\ndnf5 plugin API version 2.0\nlibdnf5 version 5.2.17.0\nlibdnf5 plugin API version 2.1\n');
    return 0;
  }
  if (!sub) {
    ctx.err('Missing command. Add "--help" for more information about the arguments.\n');
    return 2;
  }
  const needRoot = ['install', 'remove', 'upgrade', 'update', 'reinstall', 'autoremove', 'erase'].includes(sub);
  if (needRoot && !sh.root) {
    ctx.err('This command has to be run with superuser privileges (under the root user on most systems).\n');
    return 1;
  }
  const head = (verb: string) => `Package                 Arch   Version                 Repository      Size\n${verb}:\n`;
  const row = (t: string, repo: string) => ` ${t.padEnd(23)}x86_64 ${PACKAGES[t].fedora.padEnd(23)} ${repo.padEnd(11)}${kib(PACKAGES[t].kib).padStart(9)}\n`;
  if (sub === 'install' || sub === 'reinstall') {
    await slow(REPOS, 500);
    if (!targets.length) {
      ctx.err('Missing positional argument "specs" for command "install". Add "--help" for more information about the arguments.\n');
      return 2;
    }
    const missing = targets.filter((t) => !PACKAGES[t]);
    if (missing.length) {
      ctx.err(`Failed to resolve the transaction:\n${missing.map((t) => `No match for argument: ${t}`).join('\n')}\nYou can try to add to command line:\n  --skip-unavailable to skip unavailable packages\n`);
      return 1;
    }
    const todo = targets.filter((t) => !installed(sh, t));
    for (const t of targets) if (installed(sh, t)) ctx.err(`Package "${t}-${PACKAGES[t].fedora}.x86_64" is already installed.\n`);
    if (!todo.length) {
      ctx.out('\nNothing to do.\n');
      return 0;
    }
    const total = todo.reduce((n, t) => n + PACKAGES[t].kib, 0);
    ctx.out(head('Installing') + todo.map((t) => row(t, 'fedora')).join('') + `\nTransaction Summary:\n Installing:         ${todo.length} package${todo.length > 1 ? 's' : ''}\n\nTotal size of inbound packages is ${Math.round(total / 2.1)} KiB. Need to download ${Math.round(total / 2.1)} KiB.\nAfter this operation, ${Math.round(total)} KiB extra will be used (install ${Math.round(total)} KiB, remove 0 B).\n`);
    if (!(await ask(ctx, 'Is this ok [y/N]: ', false, yes))) {
      ctx.err('Operation aborted by the user.\n');
      return 1;
    }
    for (let i = 0; i < todo.length; i++) await slow(`[${i + 1}/${todo.length}] ${todo[i]}-0:${PACKAGES[todo[i]].fedora}.x86_64 100% | 512.0 KiB/s | ${kib(PACKAGES[todo[i]].kib / 2.1)} | 00m00s\n`, 400);
    ctx.out('Running transaction\n');
    const steps = ['Verify package files', 'Prepare transaction', ...todo.map((t) => `Installing ${t}-0:${PACKAGES[t].fedora}.x86_64`)];
    for (let i = 0; i < steps.length; i++) {
      await slow(`[${i + 1}/${steps.length}] ${steps[i]} 100%\n`, 200);
      if (i >= 2) install(ctx, todo[i - 2], '/usr/bin');
    }
    ctx.out('Complete!\n');
    return 0;
  }
  if (sub === 'remove' || sub === 'erase') {
    await slow(REPOS, 300);
    const todo = targets.filter((t) => PACKAGES[t] && installed(sh, t));
    for (const t of targets) if (!todo.includes(t)) ctx.err(`No packages to remove for argument: ${t}\n`);
    if (!todo.length) {
      ctx.out('\nNothing to do.\n');
      return 0;
    }
    const total = todo.reduce((n, t) => n + PACKAGES[t].kib, 0);
    ctx.out(head('Removing') + todo.map((t) => row(t, 'fedora')).join('') + `\nTransaction Summary:\n Removing:           ${todo.length} package${todo.length > 1 ? 's' : ''}\n\nAfter this operation, ${Math.round(total)} KiB will be freed (install 0 B, remove ${Math.round(total)} KiB).\n`);
    if (!(await ask(ctx, 'Is this ok [y/N]: ', false, yes))) {
      ctx.err('Operation aborted by the user.\n');
      return 1;
    }
    ctx.out('Running transaction\n');
    const steps = ['Prepare transaction', ...todo.map((t) => `Removing ${t}-0:${PACKAGES[t].fedora}.x86_64`)];
    for (let i = 0; i < steps.length; i++) {
      await slow(`[${i + 1}/${steps.length}] ${steps[i]} 100%\n`, 200);
      if (i >= 1) uninstall(sh, todo[i - 1]);
    }
    ctx.out('Complete!\n');
    return 0;
  }
  if (sub === 'upgrade' || sub === 'update' || sub === 'check-upgrade' || sub === 'makecache') {
    await slow(REPOS, 600);
    if (sub === 'makecache') ctx.out('Metadata cache created.\n');
    else if (sub === 'upgrade' || sub === 'update') ctx.out('Nothing to do.\n');
    return 0;
  }
  if (sub === 'search') {
    await slow(REPOS, 400);
    const q = (targets[0] ?? '').toLowerCase();
    const hits = Object.entries(PACKAGES).filter(([k, p]) => k.includes(q) || p.desc.fedora.toLowerCase().includes(q));
    if (!hits.length) {
      ctx.err(`No matches found.\n`);
      return 1;
    }
    ctx.out('Matched fields: name (exact)\n');
    for (const [k, p] of hits) ctx.out(` \x1b[1m${k}\x1b[0m.x86_64: ${p.desc.fedora}\n`);
    return 0;
  }
  if (sub === 'list') {
    const all = [...FEDORA_BASE, ...Object.entries(PACKAGES).filter(([k]) => installed(sh, k)).map(([k, p]) => [k, p.fedora, 'fedora'] as [string, string, string])].sort((a, b) => a[0].localeCompare(b[0]));
    const shown = targets.length ? all.filter(([k]) => targets.includes(k)) : all;
    if (!shown.length) {
      ctx.err('No matching packages to list\n');
      return 1;
    }
    ctx.out('Installed packages\n');
    for (const [k, v, r] of shown) ctx.out(`${(k + '.x86_64').padEnd(24)}${v.padEnd(24)}${r}\n`);
    return 0;
  }
  if (sub === 'info') {
    const p = PACKAGES[targets[0] ?? ''];
    if (!p) {
      ctx.err('No matching packages to list\n');
      return 1;
    }
    ctx.out(`${installed(sh, targets[0]) ? 'Installed' : 'Available'} packages\nName            : ${targets[0]}\nVersion         : ${p.fedora.split('-')[0]}\nRelease         : ${p.fedora.split('-')[1]}\nArchitecture    : x86_64\nRepository      : fedora\nSummary         : ${p.desc.fedora}\n`);
    return 0;
  }
  ctx.err(`Unknown argument "${sub}" for command "dnf5". Add "--help" for more information about the arguments.\n`);
  return 2;
};
def('dnf', { env: 'fedora', dir: '/usr/bin', fn: dnf });
def('dnf5', { env: 'fedora', dir: '/usr/bin', fn: dnf });

def('rpm', { env: 'fedora', dir: '/usr/bin', fn: (ctx) => {
  const { sh } = ctx;
  const a = ctx.args;
  if (a[0] === '-qa') {
    for (const [k, v] of FEDORA_BASE) ctx.out(`${k}-${v}.x86_64\n`);
    for (const [k, p] of Object.entries(PACKAGES)) if (installed(sh, k)) ctx.out(`${k}-${p.fedora}.x86_64\n`);
    return 0;
  }
  if (a[0] === '-qf') {
    // the package that owns a file
    let code = 0;
    for (const t of a.slice(1)) {
      const abs = sh.abs(t);
      if (!sh.fs.lookup(abs)) {
        ctx.out(`error: file ${abs}: No such file or directory\n`);
        code = 1;
        continue;
      }
      const name = abs.startsWith('/usr/bin/') ? abs.slice(9) : '';
      const owner = FEDORA_OWNERS[name];
      const base = owner ? FEDORA_BASE.find(([k]) => k === owner) : null;
      if (base) ctx.out(`${base[0]}-${base[1]}.x86_64\n`);
      else if (PACKAGES[name] && installed(sh, name)) ctx.out(`${name}-${PACKAGES[name].fedora}.x86_64\n`);
      else {
        ctx.out(`file ${abs} is not owned by any package\n`);
        code = 1;
      }
    }
    return code;
  }
  if (a[0] === '-q') {
    let code = 0;
    for (const t of a.slice(1)) {
      const base = FEDORA_BASE.find(([k]) => k === t);
      if (base) ctx.out(`${t}-${base[1]}.x86_64\n`);
      else if (PACKAGES[t] && installed(sh, t)) ctx.out(`${t}-${PACKAGES[t].fedora}.x86_64\n`);
      else {
        ctx.out(`package ${t} is not installed\n`);
        code = 1;
      }
    }
    return code;
  }
  ctx.err('rpm: no operation specified\n');
  return 1;
} });

/** Fedora: PackageKit's command-not-found handler offers to install the program */
export async function fedoraCnf(sh: Shell, name: string, io: IO): Promise<string | null> {
  const msg = `bash: ${name}: command not found...\n`;
  const p = PACKAGES[name];
  if (!p) return msg;
  io.err(msg);
  const a = await sh.host.readLine(`Install package '${name}' to provide command '${name}'? [N/y] `);
  if (a === null || a.trim().toLowerCase() !== 'y') {
    if (a === null) io.out('\n');
    return '';
  }
  const slow = (s: string, ms = 200) => sh.sleep(ms).then(() => io.out(s));
  await slow('\n\n * Waiting in queue... \n * Loading list of packages.... \n', 400);
  io.out(`The following packages have to be installed:\n ${name}-${p.fedora}.x86_64\t${p.desc.fedora}\n`);
  const b = await sh.host.readLine('Proceed with changes? [N/y] ');
  if (b === null || b.trim().toLowerCase() !== 'y') return '';
  for (const s of [' * Waiting in queue... ', ' * Waiting for authentication... ', ' * Downloading packages... ', ' * Requesting data... ', ' * Testing changes... ', ' * Installing packages... ']) await slow(s + '\n', 250);
  const was = sh.fs.asRoot;
  sh.fs.asRoot = true;
  try {
    sh.fs.writeFile(`/usr/bin/${name}`, '#!binary\n');
    sh.fs.lookup(`/usr/bin/${name}`)!.mode = 0o755;
  } finally {
    sh.fs.asRoot = was;
  }
  return '';
}
