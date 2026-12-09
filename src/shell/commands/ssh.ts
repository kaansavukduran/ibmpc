// OpenSSH client: ssh, ssh-keygen, ssh-copy-id, scp.
// The server is a second computer, "sunucu" (Ubuntu 24.04, OpenSSH 9.6), with its own files.
import { def, Ctx, Shell, ShellOptions } from '../shell';
import { VFS } from '../vfs';
import { createFs } from '../setup';
import { strftime } from '../util';

export const SERVER = 'sunucu';
export const SERVER_IP = '192.168.1.20';
const CLIENT_IP = '192.168.1.10';
const FINGERPRINT = 'SHA256:Vq8T3mH1o0c4yK2rZbq5w9QeXn7aL6JfP2dUiRkS4gE';
const HOST_KEY = 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIHf3kq1mZ0Rr8sJ7cXo2yWbT5aVnL4eUu9gQdKpC6hYz';
const NAMES = [SERVER, 'server', SERVER_IP];

/** the server's files: one computer per window */
const servers = new WeakMap<object, VFS>();

function serverFs(sh: Shell): VFS {
  const key = sh.nest.find((n) => n.remote)?.remote!.fs ?? sh.fs;
  let fs = servers.get(key);
  if (!fs) {
    const user = localUser(sh);
    fs = createFs({ os: 'linux', user });
    fs.asRoot = true;
    const home = `/home/${user}`;
    // Ubuntu Server: no desktop folders
    for (const d of ['Desktop', 'Documents', 'Downloads', 'Music', 'Pictures', 'Public', 'Templates', 'Videos']) if (fs.lookup(`${home}/${d}`)) fs.remove(`${home}/${d}`, true);
    fs.writeFile(`${home}/rapor.txt`, 'disk: %41\nbellek: %63\nguncelleme: 3 paket\n');
    fs.mkdir(`${home}/yedek`, true);
    fs.writeFile('/var/log/syslog', 'Dec  9 08:00:01 sunucu CRON[812]: (root) CMD (run-parts /etc/cron.hourly)\nDec  9 08:14:22 sunucu sshd[1201]: Accepted password for ' + user + ' from ' + CLIENT_IP + ' port 52344 ssh2\n');
    for (const p of [home, `${home}/rapor.txt`, `${home}/yedek`]) {
      const n = fs.lookup(p)!;
      n.owner = user;
      n.group = user;
    }
    fs.asRoot = false;
    fs.user = user;
    fs.group = user;
    servers.set(key, fs);
  }
  return fs;
}

const localUser = (sh: Shell) => (sh.nest.find((n) => n.remote)?.remote!.opt ?? sh.opt).user;
const localHome = (sh: Shell) => (sh.nest.find((n) => n.remote)?.remote!.opt ?? sh.opt).home;
const pubKey = (sh: Shell) => sh.fs.lookup(`${localHome(sh)}/.ssh/id_ed25519.pub`) && sh.fs.readFile(`${localHome(sh)}/.ssh/id_ed25519.pub`);

function parseTarget(t: string, sh: Shell): { user: string; host: string } {
  const at = t.lastIndexOf('@');
  return at >= 0 ? { user: t.slice(0, at), host: t.slice(at + 1) } : { user: localUser(sh), host: t };
}

/** host key check and login; true when the user may log in */
async function connect(ctx: Ctx, user: string, host: string, prog = 'ssh'): Promise<boolean> {
  const { sh } = ctx;
  if (sh.nest.some((n) => n.remote)) {
    ctx.err(`${prog}: connect to host ${host} port 22: Connection refused\n`);
    return false;
  }
  if (!NAMES.includes(host)) {
    ctx.err(`${prog === 'scp' ? 'ssh' : prog}: Could not resolve hostname ${host}: Name or service not known\n`);
    return false;
  }
  const kh = `${localHome(sh)}/.ssh/known_hosts`;
  const known = sh.fs.lookup(kh) ? sh.fs.readFile(kh) : '';
  if (!known.split('\n').some((l) => l.split(' ')[0].split(',').includes(host))) {
    ctx.out(`The authenticity of host '${host}${host === SERVER_IP ? '' : ` (${SERVER_IP})`}' can't be established.\nED25519 key fingerprint is ${FINGERPRINT}.\nThis key is not known by any other names.\n`);
    let a = await sh.host.readLine('Are you sure you want to continue connecting (yes/no/[fingerprint])? ');
    while (a !== null && !['yes', 'no', FINGERPRINT].includes(a.trim())) a = await sh.host.readLine("Please type 'yes', 'no' or the fingerprint: ");
    if (a === null || a.trim() === 'no') {
      ctx.err('Host key verification failed.\n');
      return false;
    }
    if (!sh.fs.lookup(`${localHome(sh)}/.ssh`)) {
      sh.fs.mkdir(`${localHome(sh)}/.ssh`, true);
      sh.fs.lookup(`${localHome(sh)}/.ssh`)!.mode = 0o700;
    }
    sh.fs.writeFile(kh, known + `${host} ${HOST_KEY}\n`);
    ctx.err(`Warning: Permanently added '${host}' (ED25519) to the list of known hosts.\n`);
  }
  const srv = serverFs(sh);
  const ak = `/home/${user}/.ssh/authorized_keys`;
  const key = pubKey(sh);
  if (user === localUser(sh) && key && srv.lookup(ak) && srv.readFile(ak).includes(key.trim())) return true;
  for (let i = 0; i < 3; i++) {
    const pw = await sh.host.readLine(`${user}@${host}'s password: `, true);
    ctx.out('\n');
    if (pw === null) return false;
    // the server has one account: the same user name as on this computer
    if (pw && user === localUser(sh)) return true;
    if (i < 2) ctx.err('Permission denied, please try again.\n');
  }
  ctx.err(`${user}@${host}: Permission denied (publickey,password).\n`);
  return false;
}

function serverOpt(sh: Shell, user: string): ShellOptions {
  return { name: 'bash', flavor: 'gnu', user, host: SERVER, home: `/home/${user}`, ubuntuCnf: true };
}

function serverVars(user: string): Record<string, string> {
  return {
    HOME: `/home/${user}`,
    USER: user,
    LOGNAME: user,
    SHELL: '/bin/bash',
    PATH: '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/usr/games:/usr/local/games:/snap/bin',
    PWD: `/home/${user}`,
    TERM: 'xterm-256color',
    LANG: 'C.UTF-8',
    SSH_CONNECTION: `${CLIENT_IP} 52344 ${SERVER_IP} 22`,
    SSH_CLIENT: `${CLIENT_IP} 52344 22`,
    SSH_TTY: '/dev/pts/0',
  };
}

const MOTD = (d: Date) =>
  `Welcome to Ubuntu 24.04.3 LTS (GNU/Linux 6.8.0-88-generic x86_64)\n\n * Documentation:  https://help.ubuntu.com\n * Management:     https://landscape.canonical.com\n * Support:        https://ubuntu.com/pro\n\n System information as of ${d.toUTCString().replace(/ GMT$/, ' UTC')}\n\n  System load:  0.08              Processes:             112\n  Usage of /:   41.2% of 29.82GB  Users logged in:       0\n  Memory usage: 63%               IPv4 address for eth0: ${SERVER_IP}\n  Swap usage:   0%\n\n`;

def('ssh', async (ctx) => {
  const { sh } = ctx;
  if (Object.getPrototypeOf(sh) !== Shell.prototype) {
    ctx.err('ssh: this simulator runs ssh from bash, zsh and sh\n');
    return 1;
  }
  // options come before the destination; the words after it are the command
  const opts: string[] = [];
  let i = 0;
  for (; i < ctx.args.length && ctx.args[i].startsWith('-'); i++) {
    opts.push(ctx.args[i]);
    if (['-p', '-l', '-i', '-o', '-J', '-F'].includes(ctx.args[i])) i++;
  }
  const rest = ctx.args.slice(i);
  if (opts.includes('-V')) {
    ctx.err('OpenSSH_9.6p1 Ubuntu-3ubuntu13.14, OpenSSL 3.0.13 30 Jan 2024\n');
    return 0;
  }
  if (!rest.length) {
    ctx.err('usage: ssh [-46AaCfGgKkMNnqsTtVvXxYy] [-B bind_interface] [-b bind_address]\n           [-c cipher_spec] [-D [bind_address:]port] [-E log_file]\n           [-e escape_char] [-F configfile] [-I pkcs11] [-i identity_file]\n           [-J destination] [-L address] [-l login_name] [-m mac_spec]\n           [-O ctl_cmd] [-o option] [-P tag] [-p port] [-R address]\n           [-S ctl_path] [-W host:port] [-w local_tun[:remote_tun]]\n           destination [command [argument ...]]\n');
    return 255;
  }
  const { user, host } = parseTarget(rest[0], sh);
  if (!(await connect(ctx, user, host))) return 255;
  const cmd = rest.slice(1).join(' ');
  sh.enterRemote(serverFs(sh), serverOpt(sh, user), serverVars(user));
  if (cmd) {
    // ssh host command: run it on the server and come back
    try {
      return await sh.invoke(['bash', '-c', cmd], { stdin: ctx.stdin, out: ctx.out, err: ctx.err, isTTY: false, inTTY: false });
    } finally {
      sh.leave(true);
    }
  }
  const last = new Date(Date.now() - 3600 * 1000 * 15);
  ctx.out(MOTD(new Date()) + `Last login: ${strftime('%a %b %e %T %Y', last)} from ${CLIENT_IP}\n`);
  return 0;
});

def('ssh-keygen', async (ctx) => {
  const { sh } = ctx;
  const t = ctx.args.includes('-t') ? ctx.args[ctx.args.indexOf('-t') + 1] : 'ed25519';
  if (t !== 'ed25519' && t !== 'rsa') {
    ctx.err(`unknown key type ${t}\n`);
    return 1;
  }
  const home = sh.opt.home;
  const def0 = `${home}/.ssh/id_${t}`;
  ctx.out(`Generating public/private ${t} key pair.\n`);
  let path = (await sh.host.readLine(`Enter file in which to save the key (${def0}): `)) ?? '';
  path = path.trim() ? sh.abs(path.trim()) : def0;
  if (sh.fs.lookup(path)) {
    ctx.out(`${path} already exists.\n`);
    const a = await sh.host.readLine('Overwrite (y/n)? ');
    if (!a || !/^y/i.test(a)) return 1;
  }
  const dir = path.replace(/\/[^/]*$/, '');
  if (!sh.fs.lookup(dir)) {
    sh.fs.mkdir(dir, true);
    sh.fs.lookup(dir)!.mode = 0o700;
    ctx.out(`Created directory '${dir}'.\n`);
  }
  for (;;) {
    const p1 = (await sh.host.readLine('Enter passphrase (empty for no passphrase): ', true)) ?? '';
    ctx.out('\n');
    const p2 = (await sh.host.readLine('Enter same passphrase again: ', true)) ?? '';
    ctx.out('\n');
    if (p1 === p2) break;
    ctx.out('Passphrases do not match.  Try again.\n');
  }
  const who = `${sh.opt.user}@${sh.opt.host}`;
  const body = t === 'ed25519' ? 'AAAAC3NzaC1lZDI1NTE5AAAAIK7pQ2mXv9sLr4TzY1cWb8oN3fHdJ6uE0gRaKqS5tVyX' : 'AAAAB3NzaC1yc2EAAAADAQABAAABgQC7v2Hq9mXr4LpT1zYcWb8oN3fHdJ6uE0gRaKqS5tVyX';
  sh.fs.writeFile(path, `-----BEGIN OPENSSH PRIVATE KEY-----\nb3BlbnNzaC1rZXktdjEAAAAABG5vbmUAAAAEbm9uZQAAAAAAAAABAAAAMwAAAAtzc2gtZW\n-----END OPENSSH PRIVATE KEY-----\n`);
  sh.fs.lookup(path)!.mode = 0o600;
  sh.fs.writeFile(`${path}.pub`, `ssh-${t} ${body} ${who}\n`);
  const bits = t === 'ed25519' ? 'ED25519 256' : 'RSA 3072';
  ctx.out(
    `Your identification has been saved in ${path}\nYour public key has been saved in ${path}.pub\nThe key fingerprint is:\nSHA256:k3M9pXq0vR7tYw2LzN5bC8dF1gH4jS6aE0uI9oP2rTs ${who}\nThe key's randomart image is:\n` +
      `+--[${bits}]--+\n|        .o+=*o.  |\n|       . o.=+o . |\n|        o *.=.o  |\n|       . B = +   |\n|        S = o .  |\n|       . = * o   |\n|        + B.E .  |\n|       ..=o*.    |\n|        o+=o.    |\n+----[SHA256]-----+\n`.replace(`+--[${bits}]--+`, `+--[${bits}]${'-'.repeat(Math.max(2, 15 - bits.length))}+`),
  );
  return 0;
});

def('ssh-copy-id', async (ctx) => {
  const { sh } = ctx;
  const rest = ctx.args.filter((a) => !a.startsWith('-'));
  const pub = `${sh.opt.home}/.ssh/id_ed25519.pub`;
  const key = pubKey(sh);
  if (!key) {
    ctx.err('/usr/bin/ssh-copy-id: ERROR: No identities found\n');
    return 1;
  }
  if (!rest.length) {
    ctx.err('Usage: /usr/bin/ssh-copy-id [-h|-?|-f|-n|-s|-x] [-i [identity_file]] [-p port] [-F alternative ssh_config file] [-t target_path] [[-o <ssh -o options>] ...] [user@]hostname\n');
    return 1;
  }
  const { user, host } = parseTarget(rest[0], sh);
  ctx.err(`/usr/bin/ssh-copy-id: INFO: Source of key(s) to be installed: "${pub}"\n`);
  const srv = NAMES.includes(host) ? serverFs(sh) : null;
  const ak = `/home/${user}/.ssh/authorized_keys`;
  if (srv?.lookup(ak) && srv.readFile(ak).includes(key.trim())) {
    ctx.err('/usr/bin/ssh-copy-id: INFO: attempting to log in with the new key(s), to filter out any that are already installed\n\n/usr/bin/ssh-copy-id: WARNING: All keys were skipped because they already exist on the remote system.\n\t\t(if you think this is a mistake, you may want to use -f option)\n\n');
    return 0;
  }
  ctx.err('/usr/bin/ssh-copy-id: INFO: attempting to log in with the new key(s), to filter out any that are already installed\n/usr/bin/ssh-copy-id: INFO: 1 key(s) remain to be installed -- if you are prompted now it is to install the new keys\n');
  if (!(await connect(ctx, user, host, 'ssh-copy-id'))) return 1;
  const was = srv!.asRoot;
  srv!.asRoot = true;
  srv!.mkdir(`/home/${user}/.ssh`, true);
  srv!.writeFile(ak, (srv!.lookup(ak) ? srv!.readFile(ak) : '') + key);
  for (const [p, m] of [[`/home/${user}/.ssh`, 0o700], [ak, 0o600]] as const) {
    const n = srv!.lookup(p)!;
    n.mode = m;
    n.owner = user;
    n.group = user;
  }
  srv!.asRoot = was;
  ctx.out(`\nNumber of key(s) added: 1\n\nNow try logging into the machine, with:   "ssh '${rest[0]}'"\nand check to make sure that only the key(s) you wanted were added.\n\n`);
  return 0;
});

def('scp', async (ctx) => {
  const { sh } = ctx;
  const rest = ctx.args.filter((a) => !a.startsWith('-'));
  if (rest.length < 2) {
    ctx.err('usage: scp [-346ABCOpqRrsTv] [-c cipher] [-D sftp_server_path] [-F ssh_config]\n           [-i identity_file] [-J destination] [-l limit] [-o ssh_option]\n           [-P port] [-S program] [-X sftp_option] source ... target\n');
    return 1;
  }
  const remote = (s: string) => /^[^/]*:/.test(s);
  const dst = rest[rest.length - 1];
  const srcs = rest.slice(0, -1);
  const target = remote(dst) ? dst : srcs.find(remote);
  if (!target) {
    // both local: scp works like cp
    return sh.invoke(['cp', ...ctx.args], { stdin: '', out: ctx.out, err: ctx.err, isTTY: ctx.isTTY, inTTY: ctx.inTTY });
  }
  const { user, host } = parseTarget(target.slice(0, target.indexOf(':')), sh);
  if (!(await connect(ctx, user, host, 'scp'))) return 255;
  const srv = serverFs(sh);
  const rhome = `/home/${user}`;
  const rpath = (s: string) => {
    const p = s.slice(s.indexOf(':') + 1);
    return srv.resolve(rhome, p || '.');
  };
  let code = 0;
  for (const s of srcs) {
    const fromFs = remote(s) ? srv : sh.fs;
    const toFs = remote(dst) ? srv : sh.fs;
    const from = remote(s) ? rpath(s) : sh.abs(s);
    let to = remote(dst) ? rpath(dst) : sh.abs(dst);
    const name = from.split('/').pop()!;
    const n = fromFs.lookup(from);
    if (!n || n.type !== 'file') {
      ctx.err(`scp: ${remote(s) ? from : s}: ${n ? 'not a regular file' : 'No such file or directory'}\n`);
      code = 1;
      continue;
    }
    if (toFs.lookup(to)?.type === 'dir') to = `${to}/${name}`;
    const content = fromFs.readFile(from);
    try {
      toFs.writeFile(to, content);
    } catch {
      ctx.err(`scp: ${to}: Permission denied\n`);
      code = 1;
      continue;
    }
    const size = content.length;
    const rate = size < 1024 ? `${(size / 1.2 / 1024 + 0.1).toFixed(1)}KB/s` : `${(size / 1024 / 0.3).toFixed(1)}KB/s`;
    if (ctx.isTTY) ctx.out(`${name.padEnd(48)}100% ${String(size).padStart(5)}   ${rate.padStart(9)}   00:00    \n`);
  }
  return code;
});

// tmux: the terminal (Session) keeps the sessions and windows
def('tmux', { only: 'gnu', dir: '/usr/bin', fn: (ctx) => {
  if (!ctx.sh.host.tmux) {
    ctx.err('open terminal failed: not a terminal\n');
    return 1;
  }
  return ctx.sh.host.tmux(ctx.args, ctx.out, ctx.err);
} });

// GNU screen: like tmux, the terminal keeps the sessions and windows
def('screen', { only: 'gnu', dir: '/usr/bin', fn: (ctx) => {
  if (!ctx.sh.host.screen) {
    ctx.err('Must be connected to a terminal.\n');
    return 1;
  }
  return ctx.sh.host.screen(ctx.args, ctx.out, ctx.err);
} });

// Zellij: not in the Ubuntu archive; the lessons treat it as installed (release binary or cargo)
def('zellij', { only: 'gnu', dir: '/usr/local/bin', fn: (ctx) => {
  if (!ctx.sh.host.zellij) {
    ctx.err('Error: could not open a terminal\n');
    return 1;
  }
  return ctx.sh.host.zellij(ctx.args, ctx.out, ctx.err);
} });

// chvt (kbd): switch to another virtual console; it needs root to open /dev/console
def('chvt', { only: 'gnu', dir: '/usr/bin', fn: (ctx) => {
  const a = ctx.args.filter((x) => !x.startsWith('-'));
  if (a.length !== 1 || !/^\d+$/.test(a[0]) || +a[0] < 1 || +a[0] > 63) {
    ctx.err('Usage: chvt [option...] N\n');
    return 1;
  }
  if (!ctx.sh.root || !ctx.sh.host.chvt) {
    ctx.err("Couldn't get a file descriptor referring to the console.\n");
    return 1;
  }
  return ctx.sh.host.chvt(+a[0], ctx.out, ctx.err);
} });
