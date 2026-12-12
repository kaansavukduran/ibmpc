// Programs of the Windows side, as bash sees them in WSL 2 and in Git Bash.
import { def, Ctx, Shell } from '../shell';

const BUILD = '10.0.26100.4652';

/** /c/Users/x (Git Bash) or /mnt/c/Users/x (WSL) as C:\Users\x; null if the path is not on a drive */
export function driveOf(p: string, env?: 'wsl' | 'gitbash'): string | null {
  const m = env === 'wsl' ? /^\/mnt\/([a-z])(\/.*)?$/.exec(p) : /^\/([a-z])(\/.*)?$/.exec(p);
  if (!m) return null;
  return `${m[1].toUpperCase()}:${m[2] ?? '/'}`;
}

/** the Windows form of a bash path; sep is '\\' (Windows) or '/' (mixed, as pwd -W prints) */
export function winPath(p: string, sep = '\\', env: 'wsl' | 'gitbash' = 'gitbash'): string {
  const d = driveOf(p, env);
  if (d) return d.replace(/\//g, sep);
  if (env === 'wsl') return `\\\\wsl.localhost\\Ubuntu${p.replace(/\//g, '\\')}`;
  // other Git Bash paths are below C:\Program Files\Git
  return ('C:/Program Files/Git' + (p === '/' ? '/' : p)).replace(/\//g, sep);
}

const CRLF = (s: string) => s.replace(/\r?\n/g, '\r\n');

/** cmd.exe /c <command>: a few internal commands, run from the current folder */
def('cmd.exe', {
  env: 'wsl',
  fn: (ctx) => {
    const { sh } = ctx;
    const env = sh.opt.env;
    const a = [...ctx.args];
    // Git Bash changes a lone "/c" into the path "C:/"; "//c" stays "/c"
    const sw = a[0]?.toLowerCase();
    if (!(sw === '/c' || (env === 'gitbash' && sw === '//c'))) {
      if (env === 'gitbash' && sw === '/c') a[0] = 'C:/';
      ctx.out(CRLF(`Microsoft Windows [Version ${BUILD}]\n(c) Microsoft Corporation. All rights reserved.\n\n`));
      ctx.out(`${cwdOf(sh)}>`);
      ctx.out('\r\n');
      return 0;
    }
    let cwd = cwdOf(sh);
    if (env === 'wsl' && !driveOf(sh.cwd, 'wsl')) {
      ctx.err(CRLF(`'${winPath(sh.cwd, '\\', 'wsl')}'\nCMD.EXE was started with the above path as the current directory.\nUNC paths are not supported.  Defaulting to Windows directory.\n`));
      cwd = 'C:\\Windows';
    }
    const vars: Record<string, string> = { USERNAME: sh.opt.user, USERPROFILE: `C:\\Users\\${sh.opt.user}`, COMPUTERNAME: sh.opt.host, OS: 'Windows_NT', CD: cwd, SYSTEMROOT: 'C:\\Windows', WINDIR: 'C:\\Windows', HOMEDRIVE: 'C:' };
    const line = a.slice(1).join(' ').replace(/%([^%]+)%/g, (m, n: string) => vars[n.toUpperCase()] ?? m);
    const [cmd, ...rest] = line.trim().split(/\s+/);
    switch ((cmd ?? '').toLowerCase()) {
      case 'ver':
        ctx.out(CRLF(`\nMicrosoft Windows [Version ${BUILD}]\n`));
        return 0;
      case 'echo':
        ctx.out(CRLF((rest.length ? line.trim().slice(5) : 'ECHO is on.') + '\n'));
        return 0;
      case 'cd':
        ctx.out(CRLF(cwd + '\n'));
        return 0;
      case 'whoami':
        ctx.out(CRLF(`${sh.opt.host.toLowerCase()}\\${sh.opt.user}\n`));
        return 0;
      case 'hostname':
        ctx.out(CRLF(sh.opt.host + '\n'));
        return 0;
      case '':
        return 0;
      default:
        ctx.err(CRLF(`'${cmd}' is not recognized as an internal or external command,\noperable program or batch file.\n`));
        return 1;
    }
  },
});

function cwdOf(sh: Shell): string {
  const env = sh.opt.env === 'wsl' ? 'wsl' : 'gitbash';
  const d = driveOf(sh.cwd, env);
  if (d) return d.replace(/\//g, '\\').replace(/\\$/, (m, i: number) => (i === 2 ? m : ''));
  return env === 'wsl' ? 'C:\\Windows' : winPath(sh.cwd);
}

// explorer.exe opens a window and (a known quirk) returns the exit status 1
def('explorer.exe', { env: 'wsl', fn: () => 1 });
// notepad.exe opens a window; bash waits until it closes
def('notepad.exe', { env: 'wsl', fn: () => 0 });
/** clip.exe puts its input on the Windows clipboard */
def('clip.exe', {
  env: 'wsl',
  fn: (ctx) => {
    ctx.sh.host.setClipboard?.(ctx.stdin);
    return 0;
  },
});

/** wslpath: change paths between Linux and Windows forms */
def('wslpath', {
  env: 'wsl',
  fn: (ctx: Ctx) => {
    let mode = 'u';
    const files: string[] = [];
    for (const a of ctx.args) {
      if (/^-[uwma]+$/.test(a)) {
        for (const c of a.slice(1)) if (c !== 'a') mode = c;
      } else files.push(a);
    }
    if (files.length !== 1) {
      ctx.err('Usage:\n    -a    force result to absolute path format\n    -u    translate from a Windows path to a WSL path (default)\n    -w    translate from a WSL path to a Windows path\n    -m    translate from a WSL path to a Windows path, with \'/\' instead of \'\\\'\n\nEX: wslpath \'c:\\users\'\n');
      return 1;
    }
    const f = files[0];
    if (mode === 'u') {
      const m = /^([A-Za-z]):[\\/]?(.*)$/.exec(f);
      if (!m) {
        ctx.err(`wslpath: ${f}: Invalid argument\n`);
        return 1;
      }
      ctx.out(`/mnt/${m[1].toLowerCase()}/${m[2].replace(/\\/g, '/')}`.replace(/\/$/, (x, i: number) => (i > 6 ? '' : x)) + '\n');
      return 0;
    }
    const abs = ctx.sh.abs(f);
    if (!ctx.sh.fs.lookup(abs)) {
      ctx.err(`wslpath: ${f}: No such file or directory\n`);
      return 1;
    }
    ctx.out(winPath(abs, mode === 'm' ? '/' : '\\', 'wsl') + '\n');
    return 0;
  },
});
