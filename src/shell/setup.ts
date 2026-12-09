import { VFS } from './vfs';
import { Shell, Host, registry, ShellOptions } from './shell';
import './commands/builtins';
import './commands/files';
import './commands/text';
import './commands/system';
import { PACKAGES } from './commands/system';
import { CmdShell } from '../cmd/shell';
import { FishShell } from '../fish/shell';
import { NuShell } from '../nu/shell';
import { PwshShell } from '../pwsh/shell';
import type { PsFlavor } from '../pwsh/values';

/** what TermSession and the lessons need from any shell */
export type AnyShell = Shell | PwshShell | CmdShell;
export { FishShell };
/** the Windows shell: PowerShell 7, Windows PowerShell 5.1 or cmd.exe */
export type WinShell = PsFlavor | 'cmd';

export type OsId = 'linux' | 'macos' | 'windows';

const MAC_BIN = ['ls', 'cat', 'cp', 'mv', 'rm', 'mkdir', 'rmdir', 'pwd', 'echo', 'date', 'chmod', 'ps', 'sleep', 'kill', 'ln', 'df', 'hostname', 'test', '[', 'sh', 'bash', 'zsh'];
const EXTRA_BINARIES = ['echo', 'pwd', 'kill', 'test', '[', 'true', 'false'];

export interface SystemSpec {
  os: OsId;
  user: string;
  /** Windows shell: '7' (PowerShell 7), '5' (Windows PowerShell 5.1) or 'cmd' */
  ps?: WinShell;
  /** Linux shell other than bash: 'sh' (dash) or 'fish' */
  unix?: 'sh' | 'fish' | 'nu';
}

export function hostName(os: OsId) {
  return os === 'linux' ? 'kadikoy' : os === 'windows' ? 'DESKTOP-KADIKOY' : 'MacBook-Air';
}

export function homeOf(spec: SystemSpec) {
  return spec.os === 'linux' ? `/home/${spec.user}` : `/Users/${spec.user}`;
}

/** what the user sees as the home path (C:\Users\kaan on Windows) */
export function homeShown(spec: SystemSpec) {
  return spec.os === 'windows' ? `C:\\Users\\${spec.user}` : homeOf(spec);
}

export function shellOptions(spec: SystemSpec): ShellOptions {
  return spec.os === 'linux'
    ? { name: spec.unix === 'sh' ? 'sh' : 'bash', flavor: 'gnu', user: spec.user, host: hostName('linux'), home: homeOf(spec), ubuntuCnf: true }
    : { name: 'zsh', flavor: 'bsd', user: spec.user, host: hostName('macos'), home: homeOf(spec) };
}

const BASHRC = `# ~/.bashrc: executed by bash(1) for non-login shells.

# If not running interactively, don't do anything
case $- in
    *i*) ;;
      *) return;;
esac

# don't put duplicate lines or lines starting with space in the history.
HISTCONTROL=ignoreboth

# set a fancy prompt
PS1='\\u@\\h:\\w\\$ '

# enable color support of ls and also add handy aliases
alias ls='ls --color=auto'
alias grep='grep --color=auto'
alias fgrep='fgrep --color=auto'
alias egrep='egrep --color=auto'

# some more ls aliases
alias ll='ls -alF'
alias la='ls -A'
alias l='ls -CF'
`;

const PROFILE = `# ~/.profile: executed by the command interpreter for login shells.

# if running bash
if [ -n "$BASH_VERSION" ]; then
    # include .bashrc if it exists
    if [ -f "$HOME/.bashrc" ]; then
	. "$HOME/.bashrc"
    fi
fi

# set PATH so it includes user's private bin if it exists
if [ -d "$HOME/bin" ] ; then
    PATH="$HOME/bin:$PATH"
fi
`;

/** Build a fresh file system for the chosen OS. Files are owned by root unless created as the user. */
export function createFs(spec: SystemSpec): VFS {
  if (spec.os === 'windows') return createWinFs(spec);
  const fs = new VFS();
  fs.now = () => Date.now();
  const home = homeOf(spec);
  fs.asRoot = true;
  const dir = (p: string, mode = 0o755) => {
    fs.mkdir(p, true);
    fs.lookup(p)!.mode = mode;
  };
  const file = (p: string, content: string, mode = 0o644) => {
    fs.writeFile(p, content);
    fs.lookup(p)!.mode = mode;
  };
  const bin = (p: string) => file(p, '#!binary\n', 0o755);

  if (spec.os === 'linux') {
    for (const d of ['boot', 'dev', 'etc', 'home', 'media', 'mnt', 'opt', 'proc', 'run', 'snap', 'srv', 'sys', 'usr/bin', 'usr/sbin', 'usr/lib', 'usr/local/bin', 'usr/share', 'var/log', 'var/lib', 'var/cache', 'var/tmp']) dir('/' + d);
    dir('/root', 0o700);
    dir('/tmp', 0o777);
    fs.symlink('usr/bin', '/bin');
    fs.symlink('usr/sbin', '/sbin');
    fs.symlink('usr/lib', '/lib');
    file('/etc/hostname', 'kadikoy\n');
    file('/etc/hosts', '127.0.0.1\tlocalhost\n127.0.1.1\tkadikoy\n\n# The following lines are desirable for IPv6 capable hosts\n::1     ip6-localhost ip6-loopback\n');
    file('/etc/os-release', 'PRETTY_NAME="Ubuntu 24.04.3 LTS"\nNAME="Ubuntu"\nVERSION_ID="24.04"\nVERSION="24.04.3 LTS (Noble Numbat)"\nVERSION_CODENAME=noble\nID=ubuntu\nID_LIKE=debian\nHOME_URL="https://www.ubuntu.com/"\nUBUNTU_CODENAME=noble\n');
    const loginShell = spec.unix === 'fish' ? '/usr/bin/fish' : spec.unix === 'nu' ? '/usr/bin/nu' : '/bin/bash';
    file('/etc/passwd', `root:x:0:0:root:/root:/bin/bash\ndaemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin\n${spec.user}:x:1000:1000:${spec.user}:${home}:${loginShell}\n`);
    file('/etc/shadow', `root:*:20000:0:99999:7:::\n${spec.user}:$y$j9T$...:20000:0:99999:7:::\n`, 0o640);
    file('/etc/shells', '# /etc/shells: valid login shells\n/bin/sh\n/usr/bin/sh\n/bin/bash\n/usr/bin/bash\n/bin/rbash\n/usr/bin/rbash\n/usr/bin/dash\n' + (spec.unix === 'fish' ? '/usr/bin/fish\n/bin/fish\n' : spec.unix === 'nu' ? '/usr/bin/nu\n' : ''));
    file('/var/log/syslog', 'Dec  9 09:12:01 kadikoy systemd[1]: Started Daily apt download activities.\nDec  9 09:12:04 kadikoy kernel: [    0.000000] Linux version 6.8.0-88-generic\nDec  9 09:13:10 kadikoy NetworkManager[812]: <info>  device (wlp2s0): state change: activated\n', 0o640);
    for (const [name, d] of registry) {
      if (d.builtin || d.only === 'bsd' || name in PACKAGES || ['sh', 'dash', 'bash'].includes(name)) continue;
      bin(`/usr/bin/${name}`);
    }
    for (const n of EXTRA_BINARIES) bin(`/usr/bin/${n}`);
    bin('/usr/bin/bash');
    bin('/usr/bin/dash');
    fs.symlink('dash', '/usr/bin/sh');
    if (spec.unix === 'fish') bin('/usr/bin/fish');
    if (spec.unix === 'nu') bin('/usr/bin/nu');
  } else {
    for (const d of ['Applications', 'Library', 'System/Library', 'Users/Shared', 'Volumes', 'bin', 'cores', 'dev', 'opt/homebrew/bin', 'private/etc', 'private/var/log', 'sbin', 'usr/bin', 'usr/lib', 'usr/libexec', 'usr/local/bin', 'usr/sbin', 'usr/share']) dir('/' + d);
    dir('/private/tmp', 0o777);
    fs.symlink('private/etc', '/etc');
    fs.symlink('private/tmp', '/tmp');
    fs.symlink('private/var', '/var');
    for (const a of ['Safari.app', 'Utilities', 'Calculator.app', 'Notes.app']) dir('/Applications/' + a);
    file('/etc/hosts', '##\n# Host Database\n##\n127.0.0.1\tlocalhost\n255.255.255.255\tbroadcasthost\n::1             localhost\n');
    file('/etc/sudoers', '#\n# Sudoers file.\n#\nroot ALL = (ALL) ALL\n%admin  ALL = (ALL) ALL\n', 0o440);
    file('/etc/shells', '# List of acceptable shells for chpass(1).\n/bin/bash\n/bin/csh\n/bin/dash\n/bin/ksh\n/bin/sh\n/bin/tcsh\n/bin/zsh\n');
    for (const [name, d] of registry) {
      if (d.builtin || d.only === 'gnu' || name in PACKAGES || ['sh', 'dash', 'bash'].includes(name)) continue;
      if (d.dir === '/opt/homebrew/bin') bin(`/opt/homebrew/bin/${name}`);
      else bin(`${MAC_BIN.includes(name) ? '/bin' : '/usr/bin'}/${name}`);
    }
    for (const n of EXTRA_BINARIES) bin(`${MAC_BIN.includes(n) ? '/bin' : '/usr/bin'}/${n}`);
    for (const n of ['sh', 'bash', 'zsh']) bin(`/bin/${n}`);
  }

  // home directory, owned by the user
  fs.asRoot = true;
  dir(home, spec.os === 'linux' ? 0o750 : 0o755);
  const h = fs.lookup(home)!;
  h.owner = spec.user;
  h.group = spec.user;
  fs.asRoot = false;
  fs.user = spec.user;
  fs.group = spec.user;
  const folders = spec.os === 'linux' ? ['Desktop', 'Documents', 'Downloads', 'Music', 'Pictures', 'Public', 'Templates', 'Videos'] : ['Desktop', 'Documents', 'Downloads', 'Library', 'Movies', 'Music', 'Pictures', 'Public'];
  for (const f of folders) {
    fs.mkdir(`${home}/${f}`);
    fs.lookup(`${home}/${f}`)!.mode = 0o755;
  }
  if (spec.os === 'linux') {
    fs.writeFile(`${home}/.bashrc`, BASHRC);
    fs.writeFile(`${home}/.profile`, PROFILE);
    fs.writeFile(`${home}/.bash_logout`, '# ~/.bash_logout: executed by bash(1) when login shell exits.\n');
  } else {
    fs.writeFile(`${home}/.zprofile`, '# Set PATH, MANPATH, etc., for Homebrew.\neval "$(/opt/homebrew/bin/brew shellenv)"\n');
    fs.mkdir(`${home}/.zsh_sessions`);
  }
  for (const p of [`${home}/.bashrc`, `${home}/.profile`, `${home}/.bash_logout`, `${home}/.zprofile`]) {
    const n = fs.lookup(p);
    if (n) n.mode = 0o644;
  }
  return fs;
}

/** Sample files for free practice (sandbox). */
export function addSampleFiles(fs: VFS, spec: SystemSpec) {
  const home = homeOf(spec);
  if (spec.os === 'windows') {
    const w = (p: string, c: string) => fs.writeFile(`${home}/${p}`, c);
    w('Documents/notes.txt', 'Terminal Kadıköy\r\nBuy bread\r\nCall Ayşe\r\nLearn the terminal\r\n');
    w('Documents/todo.txt', 'Get-ChildItem\r\nSet-Location\r\nNew-Item\r\nCopy-Item\r\nMove-Item\r\nRemove-Item\r\n');
    fs.mkdir(`${home}/Documents/projects`);
    w('Documents/projects/README.md', '# My project\r\n\r\nThis is a sample project.\r\n');
    w('Downloads/photo.jpg', 'JFIF-binary-data');
    w('Music/playlist.txt', 'Barış Manço - Dönence\r\nSezen Aksu - Gidiyorum\r\nMFÖ - Ele Güne Karşı\r\n');
    return;
  }
  const w = (p: string, c: string) => fs.writeFile(`${home}/${p}`, c);
  w('Documents/notes.txt', 'Terminal Kadıköy\nBuy bread\nCall Ayşe\nLearn the terminal\n');
  w('Documents/todo.txt', 'ls\ncd\nmkdir\ncp\nmv\nrm\n');
  fs.mkdir(`${home}/Documents/projects`);
  w('Documents/projects/README.md', '# My project\n\nThis is a sample project.\n');
  w('Downloads/photo.jpg', 'JFIF-binary-data');
  w('Music/playlist.txt', 'Barış Manço - Dönence\nSezen Aksu - Gidiyorum\nMFÖ - Ele Güne Karşı\n');
}

/** A Windows 11 file system. Internal paths use '/', PowerShell shows them as C:\\... */
function createWinFs(spec: SystemSpec): VFS {
  const fs = new VFS();
  fs.now = () => Date.now();
  const home = homeOf(spec);
  fs.asRoot = true;
  const dir = (p: string) => {
    fs.mkdir(p, true);
    fs.lookup(p)!.mode = 0o755;
  };
  const file = (p: string, content: string, mode = 0o644) => {
    fs.writeFile(p, content);
    fs.lookup(p)!.mode = mode;
  };
  for (const d of ['PerfLogs', 'Program Files/PowerShell/7', 'Program Files/WindowsApps', 'Program Files/Common Files', 'Program Files (x86)/Microsoft/Edge/Application', 'ProgramData/Microsoft', 'Users/Public/Documents', 'Users/Public/Desktop', 'Windows/System32/drivers/etc', 'Windows/System32/WindowsPowerShell/v1.0', 'Windows/Temp', 'Windows/Fonts', 'Windows/Logs']) dir('/' + d);
  for (const exe of ['cmd.exe', 'PING.EXE', 'whoami.exe', 'HOSTNAME.EXE', 'ipconfig.exe', 'notepad.exe', 'calc.exe', 'where.exe', 'tree.com', 'winver.exe', 'systeminfo.exe', 'findstr.exe', 'tasklist.exe']) file('/Windows/System32/' + exe, 'MZ-binary', 0o755);
  file('/Windows/System32/WindowsPowerShell/v1.0/powershell.exe', 'MZ-binary', 0o755);
  file('/Program Files/PowerShell/7/pwsh.exe', 'MZ-binary', 0o755);
  file('/Windows/explorer.exe', 'MZ-binary', 0o755);
  file('/Windows/notepad.exe', 'MZ-binary', 0o755);
  file('/Windows/System32/drivers/etc/hosts', '# Copyright (c) 1993-2009 Microsoft Corp.\r\n#\r\n# This is a sample HOSTS file used by Microsoft TCP/IP for Windows.\r\n#\r\n# localhost name resolution is handled within DNS itself.\r\n#\t127.0.0.1       localhost\r\n#\t::1             localhost\r\n');
  file('/Windows/win.ini', '; for 16-bit app support\r\n[fonts]\r\n[extensions]\r\n[mci extensions]\r\n[files]\r\n[Mail]\r\nMAPI=1\r\n');
  file('/pagefile.sys', '', 0o600);
  // the protected system folders: only administrators may write
  for (const d of ['/Windows', '/Program Files', '/Program Files (x86)', '/Windows/System32']) fs.lookup(d)!.mode = 0o755;
  dir(home);
  const h = fs.lookup(home)!;
  h.owner = spec.user;
  h.group = spec.user;
  fs.asRoot = false;
  fs.user = spec.user;
  fs.group = spec.user;
  for (const f of ['Contacts', 'Desktop', 'Documents', 'Downloads', 'Favorites', 'Links', 'Music', 'OneDrive', 'Pictures', 'Saved Games', 'Searches', 'Videos', 'AppData/Local/Temp', 'AppData/Local/Microsoft/WindowsApps', 'AppData/Roaming/Microsoft/Windows/PowerShell/PSReadLine']) fs.mkdir(`${home}/${f}`, true);
  fs.writeFile(`${home}/NTUSER.DAT`, '');
  fs.writeFile(`${home}/AppData/Roaming/Microsoft/Windows/PowerShell/PSReadLine/ConsoleHost_history.txt`, '');
  return fs;
}

export function createShell(spec: SystemSpec, host: Host, fs?: VFS): AnyShell {
  const theFs = fs ?? createFs(spec);
  if (spec.os === 'windows') {
    if (spec.ps === 'cmd') return new CmdShell(theFs, { user: spec.user, host: hostName('windows'), home: homeOf(spec) }, host);
    return new PwshShell(theFs, { user: spec.user, host: hostName('windows'), home: homeOf(spec), ps: spec.ps ?? '7' }, host);
  }
  if (spec.unix === 'fish') return new FishShell(theFs, shellOptions({ ...spec, unix: undefined }), host);
  if (spec.unix === 'nu') return new NuShell(theFs, shellOptions({ ...spec, unix: undefined }), host);
  const sh = new Shell(theFs, shellOptions(spec), host);
  if (spec.os === 'linux' && spec.unix !== 'sh') {
    // aliases from ~/.bashrc (sourced the simple way to keep startup fast)
    for (const [k, v] of Object.entries({ ls: 'ls --color=auto', grep: 'grep --color=auto', fgrep: 'fgrep --color=auto', egrep: 'egrep --color=auto', ll: 'ls -alF', la: 'ls -A', l: 'ls -CF' })) sh.aliases.set(k, v);
    sh.cnfHook = (name) => (name in PACKAGES ? `Command '${name}' not found, but can be installed with:\nsudo apt install ${name}\n` : null);
  }
  return sh;
}
