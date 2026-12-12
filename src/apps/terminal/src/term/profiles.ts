import type { ITheme } from '@xterm/xterm';
import type { OsId, Unix } from '../shell/setup';

export type Chrome = 'gnome' | 'ptyxis' | 'mac' | 'iterm' | 'konsole' | 'xterm' | 'plain' | 'wezterm' | 'wt' | 'conhost' | 'mintty' | 'kgx' | 'vt' | 'vscode';

export interface Profile {
  id: string;
  name: string;
  /** which OS the window belongs to (decides shell and file system) */
  os: OsId;
  /** PowerShell flavor for Windows windows */
  ps?: '7' | '5' | 'cmd';
  /** Linux shell other than bash, or bash on Windows (WSL, Git Bash) */
  unix?: Unix;
  /** the computer the window shows (WSL and Git Bash run Linux-like shells on Windows) */
  hostOs?: OsId;
  /** ready now, or planned for a later release */
  status: 'ready' | 'soon';
  release?: string;
  /** smaller = more widely used (ordering in menus) */
  rank: number;
  chrome: Chrome;
  dark: boolean;
  theme: ITheme;
  fontFamily: string;
  fontSize: number;
  lineHeight?: number;
  cursorStyle: 'block' | 'bar' | 'underline';
  cursorBlink: boolean;
  /** right click: open a menu (Linux, macOS) or paste/copy (Windows) */
  rightClick: 'menu' | 'copyPaste';
  /** middle click pastes the mouse selection (X11/Wayland PRIMARY selection) */
  middlePaste: boolean;
  copyKeys: string;
  pasteKeys: string;
  wallpaper: string;
}

const UBUNTU_FONT = '"Ubuntu Sans Mono", "Ubuntu Mono", "DejaVu Sans Mono", "DejaVu Mono", monospace';
const MAC_FONT = '"SF Mono", Menlo, "DejaVu Sans Mono", "DejaVu Mono", monospace';
const DEJAVU = '"DejaVu Sans Mono", "DejaVu Mono", Menlo, monospace';

const GNOME_PALETTE = {
  black: '#171421', red: '#C01C28', green: '#26A269', yellow: '#A2734C', blue: '#12488B', magenta: '#A347BA', cyan: '#2AA1B3', white: '#D0CFCC',
  brightBlack: '#5E5C64', brightRed: '#F66151', brightGreen: '#33DA7A', brightYellow: '#E9AD0C', brightBlue: '#2A7BDE', brightMagenta: '#C061CB', brightCyan: '#33C7DE', brightWhite: '#FFFFFF',
};
const MAC_PALETTE = {
  black: '#000000', red: '#990000', green: '#00A600', yellow: '#999900', blue: '#0000B2', magenta: '#B200B2', cyan: '#00A6B2', white: '#BFBFBF',
  brightBlack: '#666666', brightRed: '#E50000', brightGreen: '#00D900', brightYellow: '#E5E500', brightBlue: '#0000FF', brightMagenta: '#E500E5', brightCyan: '#00E5E5', brightWhite: '#E5E5E5',
};

/** Windows Terminal "Campbell" colour scheme */
const CAMPBELL = {
  black: '#0C0C0C', red: '#C50F1F', green: '#13A10E', yellow: '#C19C00', blue: '#0037DA', magenta: '#881798', cyan: '#3A96DD', white: '#CCCCCC',
  brightBlack: '#767676', brightRed: '#E74856', brightGreen: '#16C60C', brightYellow: '#F9F1A5', brightBlue: '#3B78FF', brightMagenta: '#B4009E', brightCyan: '#61D6D6', brightWhite: '#F2F2F2',
};
const CASCADIA = '"Cascadia Mono", Consolas, ' + DEJAVU;

export const PROFILES: Profile[] = [
  {
    id: 'gnome', name: 'GNOME Terminal (Ubuntu 24.04)', os: 'linux', status: 'ready', rank: 2, chrome: 'gnome', dark: true,
    theme: { background: '#300A24', foreground: '#FFFFFF', cursor: '#FFFFFF', cursorAccent: '#300A24', selectionBackground: '#FFFFFF', selectionForeground: '#300A24', ...GNOME_PALETTE },
    fontFamily: UBUNTU_FONT, fontSize: 15, cursorStyle: 'block', cursorBlink: true, rightClick: 'menu', middlePaste: true,
    copyKeys: 'Ctrl+Shift+C', pasteKeys: 'Ctrl+Shift+V', wallpaper: 'ubuntu',
  },
  {
    id: 'mac-light', name: 'macOS Terminal (Basic)', os: 'macos', status: 'ready', rank: 3, chrome: 'mac', dark: false,
    theme: { background: '#FFFFFF', foreground: '#000000', cursor: '#7F7F7F', cursorAccent: '#FFFFFF', selectionBackground: '#B4D5FE', ...MAC_PALETTE },
    fontFamily: MAC_FONT, fontSize: 14, cursorStyle: 'block', cursorBlink: false, rightClick: 'menu', middlePaste: false,
    copyKeys: 'Cmd+C', pasteKeys: 'Cmd+V', wallpaper: 'mac',
  },
  {
    id: 'mac-dark', name: 'macOS Terminal (Pro)', os: 'macos', status: 'ready', rank: 4, chrome: 'mac', dark: true,
    theme: { background: '#000000', foreground: '#F2F2F2', cursor: '#4D4D4D', cursorAccent: '#F2F2F2', selectionBackground: '#414141', ...MAC_PALETTE, blue: '#2A4CFF', brightBlue: '#4D6BFF' },
    fontFamily: MAC_FONT, fontSize: 14, cursorStyle: 'block', cursorBlink: false, rightClick: 'menu', middlePaste: false,
    copyKeys: 'Cmd+C', pasteKeys: 'Cmd+V', wallpaper: 'mac-dark',
  },
  {
    id: 'ptyxis', name: 'Ptyxis (Ubuntu 26.04, Fedora)', os: 'linux', status: 'ready', rank: 5, chrome: 'ptyxis', dark: true,
    theme: { background: '#1E1E1E', foreground: '#F6F5F4', cursor: '#F6F5F4', selectionBackground: '#3D3846', ...GNOME_PALETTE },
    fontFamily: UBUNTU_FONT, fontSize: 15, cursorStyle: 'block', cursorBlink: true, rightClick: 'menu', middlePaste: true,
    copyKeys: 'Ctrl+Shift+C', pasteKeys: 'Ctrl+Shift+V', wallpaper: 'ubuntu-new',
  },
  {
    id: 'iterm2', name: 'iTerm2', os: 'macos', status: 'ready', rank: 6, chrome: 'iterm', dark: true,
    theme: {
      background: '#000000', foreground: '#C7C7C7', cursor: '#C7C7C7', selectionBackground: '#C1DEFF', selectionForeground: '#000000',
      black: '#000000', red: '#C91B00', green: '#00C200', yellow: '#C7C400', blue: '#2225C4', magenta: '#CA30C7', cyan: '#00C5C7', white: '#C7C7C7',
      brightBlack: '#686868', brightRed: '#FF6E67', brightGreen: '#5FFA68', brightYellow: '#FFFC67', brightBlue: '#6871FF', brightMagenta: '#FF77FF', brightCyan: '#60FDFF', brightWhite: '#FFFFFF',
    },
    fontFamily: MAC_FONT, fontSize: 14, cursorStyle: 'block', cursorBlink: false, rightClick: 'menu', middlePaste: false,
    copyKeys: 'Cmd+C', pasteKeys: 'Cmd+V', wallpaper: 'mac-dark',
  },
  {
    id: 'konsole', name: 'Konsole (KDE Plasma)', os: 'linux', status: 'ready', rank: 7, chrome: 'konsole', dark: true,
    theme: {
      background: '#232627', foreground: '#FCFCFC', cursor: '#FCFCFC', selectionBackground: '#3DAEE9', selectionForeground: '#FCFCFC',
      black: '#232627', red: '#ED1515', green: '#11D116', yellow: '#F67400', blue: '#1D99F3', magenta: '#9B59B6', cyan: '#1ABC9C', white: '#FCFCFC',
      brightBlack: '#7F8C8D', brightRed: '#C0392B', brightGreen: '#1CDC9A', brightYellow: '#FDBC4B', brightBlue: '#3DAEE9', brightMagenta: '#8E44AD', brightCyan: '#16A085', brightWhite: '#FFFFFF',
    },
    fontFamily: DEJAVU, fontSize: 14, cursorStyle: 'block', cursorBlink: true, rightClick: 'menu', middlePaste: true,
    copyKeys: 'Ctrl+Shift+C', pasteKeys: 'Ctrl+Shift+V', wallpaper: 'kde',
  },
  {
    id: 'ghostty', name: 'Ghostty', os: 'macos', status: 'ready', rank: 8, chrome: 'plain', dark: true,
    theme: {
      background: '#282C34', foreground: '#FFFFFF', cursor: '#FFFFFF', selectionBackground: '#FFFFFF', selectionForeground: '#282C34',
      black: '#1D1F21', red: '#CC6666', green: '#B5BD68', yellow: '#F0C674', blue: '#81A2BE', magenta: '#B294BB', cyan: '#8ABEB7', white: '#C5C8C6',
      brightBlack: '#666666', brightRed: '#D54E53', brightGreen: '#B9CA4A', brightYellow: '#E7C547', brightBlue: '#7AA6DA', brightMagenta: '#C397D8', brightCyan: '#70C0B1', brightWhite: '#EAEAEA',
    },
    fontFamily: '"JetBrains Mono", ' + DEJAVU, fontSize: 14, cursorStyle: 'block', cursorBlink: true, rightClick: 'menu', middlePaste: false,
    copyKeys: 'Cmd+C', pasteKeys: 'Cmd+V', wallpaper: 'mac-dark',
  },
  {
    id: 'alacritty', name: 'Alacritty', os: 'linux', status: 'ready', rank: 9, chrome: 'plain', dark: true,
    theme: {
      background: '#181818', foreground: '#D8D8D8', cursor: '#D8D8D8', selectionBackground: '#D8D8D8', selectionForeground: '#181818',
      black: '#181818', red: '#AC4242', green: '#90A959', yellow: '#F4BF75', blue: '#6A9FB5', magenta: '#AA759F', cyan: '#75B5AA', white: '#D8D8D8',
      brightBlack: '#6B6B6B', brightRed: '#C55555', brightGreen: '#AAC474', brightYellow: '#FECA88', brightBlue: '#82B8C8', brightMagenta: '#C28CB8', brightCyan: '#93D3C3', brightWhite: '#F8F8F8',
    },
    fontFamily: DEJAVU, fontSize: 14, cursorStyle: 'block', cursorBlink: false, rightClick: 'menu', middlePaste: true,
    copyKeys: 'Ctrl+Shift+C', pasteKeys: 'Ctrl+Shift+V', wallpaper: 'ubuntu-new',
  },
  {
    id: 'kitty', name: 'kitty', os: 'linux', status: 'ready', rank: 10, chrome: 'plain', dark: true,
    theme: {
      background: '#000000', foreground: '#DDDDDD', cursor: '#CCCCCC', selectionBackground: '#FFFACD', selectionForeground: '#000000',
      black: '#000000', red: '#CC0403', green: '#19CB00', yellow: '#CECB00', blue: '#0D73CC', magenta: '#CB1ED1', cyan: '#0DCDCD', white: '#DDDDDD',
      brightBlack: '#767676', brightRed: '#F2201F', brightGreen: '#23FD00', brightYellow: '#FFFD00', brightBlue: '#1A8FFF', brightMagenta: '#FD28FF', brightCyan: '#14FFFF', brightWhite: '#FFFFFF',
    },
    fontFamily: DEJAVU, fontSize: 14, cursorStyle: 'block', cursorBlink: true, rightClick: 'menu', middlePaste: true,
    copyKeys: 'Ctrl+Shift+C', pasteKeys: 'Ctrl+Shift+V', wallpaper: 'ubuntu-new',
  },
  {
    id: 'wezterm', name: 'WezTerm', os: 'linux', status: 'ready', rank: 11, chrome: 'wezterm', dark: true,
    theme: {
      background: '#000000', foreground: '#B2B2B2', cursor: '#52AD70', selectionBackground: '#FFFACD', selectionForeground: '#000000',
      black: '#000000', red: '#CC5555', green: '#55CC55', yellow: '#CDCD55', blue: '#5555CC', magenta: '#CC55CC', cyan: '#7ACACA', white: '#CCCCCC',
      brightBlack: '#555555', brightRed: '#FF5555', brightGreen: '#55FF55', brightYellow: '#FFFF55', brightBlue: '#5555FF', brightMagenta: '#FF55FF', brightCyan: '#55FFFF', brightWhite: '#FFFFFF',
    },
    fontFamily: '"JetBrains Mono", ' + DEJAVU, fontSize: 14, cursorStyle: 'block', cursorBlink: false, rightClick: 'menu', middlePaste: true,
    copyKeys: 'Ctrl+Shift+C', pasteKeys: 'Ctrl+Shift+V', wallpaper: 'ubuntu-new',
  },
  {
    id: 'xterm', name: 'xterm', os: 'linux', status: 'ready', rank: 12, chrome: 'xterm', dark: false,
    theme: {
      background: '#FFFFFF', foreground: '#000000', cursor: '#000000', selectionBackground: '#000000', selectionForeground: '#FFFFFF',
      black: '#000000', red: '#CD0000', green: '#00CD00', yellow: '#CDCD00', blue: '#0000EE', magenta: '#CD00CD', cyan: '#00CDCD', white: '#E5E5E5',
      brightBlack: '#7F7F7F', brightRed: '#FF0000', brightGreen: '#00FF00', brightYellow: '#FFFF00', brightBlue: '#5C5CFF', brightMagenta: '#FF00FF', brightCyan: '#00FFFF', brightWhite: '#FFFFFF',
    },
    fontFamily: DEJAVU, fontSize: 13, cursorStyle: 'block', cursorBlink: false, rightClick: 'menu', middlePaste: true,
    copyKeys: '—', pasteKeys: 'Shift+Insert', wallpaper: 'plain',
  },
  // ---- Windows ----
  {
    id: 'wt', name: 'Windows Terminal + PowerShell 7', os: 'windows', ps: '7', status: 'ready', rank: 1, chrome: 'wt', dark: true,
    theme: { background: '#0C0C0C', foreground: '#CCCCCC', cursor: '#FFFFFF', selectionBackground: '#FFFFFF', selectionForeground: '#0C0C0C', ...CAMPBELL },
    fontFamily: CASCADIA, fontSize: 15, cursorStyle: 'bar', cursorBlink: true, rightClick: 'copyPaste', middlePaste: false,
    copyKeys: 'Ctrl+C', pasteKeys: 'Ctrl+V', wallpaper: 'windows',
  },
  {
    id: 'wt-winps', name: 'Windows Terminal + Windows PowerShell 5.1', os: 'windows', ps: '5', status: 'ready', rank: 14, chrome: 'wt', dark: true,
    theme: { background: '#0C0C0C', foreground: '#CCCCCC', cursor: '#FFFFFF', selectionBackground: '#FFFFFF', selectionForeground: '#0C0C0C', ...CAMPBELL },
    fontFamily: CASCADIA, fontSize: 15, cursorStyle: 'bar', cursorBlink: true, rightClick: 'copyPaste', middlePaste: false,
    copyKeys: 'Ctrl+C', pasteKeys: 'Ctrl+V', wallpaper: 'windows',
  },
  {
    id: 'winps', name: 'Windows PowerShell 5.1 (console)', os: 'windows', ps: '5', status: 'ready', rank: 15, chrome: 'conhost', dark: true,
    theme: { background: '#012456', foreground: '#EEEDF0', cursor: '#EEEDF0', selectionBackground: '#EEEDF0', selectionForeground: '#012456', ...CAMPBELL, black: '#0C0C0C' },
    fontFamily: '"Cascadia Mono", Consolas, ' + DEJAVU, fontSize: 15, cursorStyle: 'underline', cursorBlink: true, rightClick: 'copyPaste', middlePaste: false,
    copyKeys: 'Ctrl+C', pasteKeys: 'Ctrl+V', wallpaper: 'windows',
  },
  {
    id: 'wt-cmd', name: 'Windows Terminal + Command Prompt (cmd)', os: 'windows', ps: 'cmd', status: 'ready', rank: 13, chrome: 'wt', dark: true,
    theme: { background: '#0C0C0C', foreground: '#CCCCCC', cursor: '#FFFFFF', selectionBackground: '#FFFFFF', selectionForeground: '#0C0C0C', ...CAMPBELL },
    fontFamily: CASCADIA, fontSize: 15, cursorStyle: 'bar', cursorBlink: true, rightClick: 'copyPaste', middlePaste: false,
    copyKeys: 'Ctrl+C', pasteKeys: 'Ctrl+V', wallpaper: 'windows',
  },
  {
    id: 'conhost', name: 'Windows Console + Command Prompt (cmd)', os: 'windows', ps: 'cmd', status: 'ready', rank: 16, chrome: 'conhost', dark: true,
    theme: { background: '#0C0C0C', foreground: '#CCCCCC', cursor: '#CCCCCC', selectionBackground: '#CCCCCC', selectionForeground: '#0C0C0C', ...CAMPBELL },
    fontFamily: '"Cascadia Mono", Consolas, ' + DEJAVU, fontSize: 15, cursorStyle: 'underline', cursorBlink: true, rightClick: 'copyPaste', middlePaste: false,
    copyKeys: 'Ctrl+C', pasteKeys: 'Ctrl+V', wallpaper: 'windows',
  },
];

// Linux windows that start another shell (GNOME Terminal with a custom command)
{
  const g = PROFILES.find((p) => p.id === 'gnome')!;
  PROFILES.push({ ...g, id: 'gnome-sh', name: 'GNOME Terminal + sh (dash)', unix: 'sh', rank: 20 });
  PROFILES.push({ ...g, id: 'gnome-fish', name: 'GNOME Terminal + fish', unix: 'fish', rank: 21 });
  PROFILES.push({ ...g, id: 'gnome-alpine', name: 'GNOME Terminal + docker run alpine', unix: 'alpine', rank: 28 });
  PROFILES.push({ ...g, id: 'gnome-nu', name: 'GNOME Terminal + Nushell', unix: 'nu', rank: 22, lineHeight: 1 });
}

// bash on Windows: Ubuntu in WSL 2 (Windows Terminal) and Git Bash (MinTTY)
{
  const wt = PROFILES.find((p) => p.id === 'wt')!;
  PROFILES.push({ ...wt, id: 'wt-wsl', name: 'Windows Terminal + WSL (Ubuntu)', os: 'linux', hostOs: 'windows', ps: undefined, unix: 'wsl', rank: 17, copyKeys: 'Ctrl+C', pasteKeys: 'Ctrl+V' });
  PROFILES.push({
    id: 'mintty', name: 'Git Bash (MinTTY)', os: 'linux', hostOs: 'windows', unix: 'gitbash', status: 'ready', rank: 18, chrome: 'mintty', dark: true,
    // MinTTY's default colours
    theme: {
      background: '#000000', foreground: '#BFBFBF', cursor: '#BFBFBF', cursorAccent: '#000000', selectionBackground: '#BFBFBF', selectionForeground: '#000000',
      black: '#000000', red: '#BF0000', green: '#00BF00', yellow: '#BFBF00', blue: '#0000BF', magenta: '#BF00BF', cyan: '#00BFBF', white: '#BFBFBF',
      brightBlack: '#404040', brightRed: '#FF4040', brightGreen: '#40FF40', brightYellow: '#FFFF40', brightBlue: '#6060FF', brightMagenta: '#FF40FF', brightCyan: '#40FFFF', brightWhite: '#FFFFFF',
    },
    fontFamily: '"Lucida Console", Consolas, ' + DEJAVU, fontSize: 14, cursorStyle: 'block', cursorBlink: true, rightClick: 'menu', middlePaste: true,
    copyKeys: 'Ctrl+Insert', pasteKeys: 'Shift+Insert', wallpaper: 'windows',
  });
}

// other Linux distributions: Arch (GNOME Console) and Fedora 45 (Ptyxis)
{
  const ADWAITA = '"Adwaita Mono", "DejaVu Sans Mono", "DejaVu Mono", monospace';
  const px = PROFILES.find((p) => p.id === 'ptyxis')!;
  PROFILES.push({
    id: 'kgx-arch', name: 'GNOME Console + Arch Linux', os: 'linux', unix: 'arch', status: 'ready', rank: 23, chrome: 'kgx', dark: true,
    theme: { background: '#1E1E1E', foreground: '#FFFFFF', cursor: '#FFFFFF', selectionBackground: '#3D3846', ...GNOME_PALETTE },
    fontFamily: ADWAITA, fontSize: 15, cursorStyle: 'block', cursorBlink: true, rightClick: 'menu', middlePaste: true,
    copyKeys: 'Ctrl+Shift+C', pasteKeys: 'Ctrl+Shift+V', wallpaper: 'arch',
  });
  PROFILES.push({ ...px, id: 'ptyxis-fedora', name: 'Ptyxis + Fedora 45', unix: 'fedora', rank: 24, fontFamily: ADWAITA, wallpaper: 'fedora' });
}

/** the look of an Ubuntu text console (set below) */
export let UBUNTU_VT: Profile;

// FreeBSD's text console vt(4): the whole screen, VGA colours, no mouse selection by default
{
  const VGA = {
    black: '#000000', red: '#AA0000', green: '#00AA00', yellow: '#AA5500', blue: '#0000AA', magenta: '#AA00AA', cyan: '#00AAAA', white: '#AAAAAA',
    brightBlack: '#555555', brightRed: '#FF5555', brightGreen: '#55FF55', brightYellow: '#FFFF55', brightBlue: '#5555FF', brightMagenta: '#FF55FF', brightCyan: '#55FFFF', brightWhite: '#FFFFFF',
  };
  const vt: Profile = {
    id: 'vt-freebsd', name: 'FreeBSD vt console (sh)', os: 'linux', unix: 'freebsd', status: 'ready', rank: 25, chrome: 'vt', dark: true,
    theme: { background: '#000000', foreground: '#AAAAAA', cursor: '#AAAAAA', cursorAccent: '#000000', selectionBackground: '#AAAAAA', selectionForeground: '#000000', ...VGA },
    fontFamily: '"Terminus", "DejaVu Sans Mono", "DejaVu Mono", monospace', fontSize: 16, lineHeight: 1, cursorStyle: 'block', cursorBlink: true, rightClick: 'menu', middlePaste: false,
    copyKeys: '—', pasteKeys: '—', wallpaper: 'vt',
  };
  // Ubuntu's text consoles (tty3 to tty6): not in the picker, the session switches to it (Ctrl+Alt+F3, chvt)
  UBUNTU_VT = { ...vt, id: 'vt-ubuntu', name: 'Ubuntu text console', unix: undefined, rank: 99 };
  PROFILES.push(vt, { ...vt, id: 'vt-tcsh', name: 'FreeBSD vt console (tcsh)', unix: 'tcsh', rank: 26 });
  // OpenBSD's wscons console: the same VGA colours, the Spleen font since 6.6
  PROFILES.push({ ...vt, id: 'wscons-openbsd', name: 'OpenBSD wscons console (ksh)', unix: 'openbsd', rank: 27, fontFamily: '"Spleen", "Terminus", "DejaVu Sans Mono", monospace' });
}

// The integrated terminal of VS Code (Dark Modern theme): a panel below the editor
{
  const VSC = {
    black: '#000000', red: '#CD3131', green: '#0DBC79', yellow: '#E5E510', blue: '#2472C8', magenta: '#BC3FBC', cyan: '#11A8CD', white: '#E5E5E5',
    brightBlack: '#666666', brightRed: '#F14C4C', brightGreen: '#23D18B', brightYellow: '#F5F543', brightBlue: '#3B8EEA', brightMagenta: '#D670D6', brightCyan: '#29B8DB', brightWhite: '#E5E5E5',
  };
  const base: Profile = {
    id: 'vscode', name: 'VS Code terminal (Linux, bash)', os: 'linux', status: 'ready', rank: 30, chrome: 'vscode', dark: true,
    theme: { background: '#181818', foreground: '#CCCCCC', cursor: '#CCCCCC', cursorAccent: '#181818', selectionBackground: '#264F78', ...VSC },
    fontFamily: '"Droid Sans Mono", "DejaVu Sans Mono", monospace', fontSize: 14, lineHeight: 1.2, cursorStyle: 'block', cursorBlink: false, rightClick: 'menu', middlePaste: true,
    copyKeys: 'Ctrl+Shift+C', pasteKeys: 'Ctrl+Shift+V', wallpaper: 'vscode',
  };
  PROFILES.push(base, { ...base, id: 'vscode-mac', name: 'VS Code terminal (macOS, zsh)', os: 'macos', fontFamily: 'Menlo, Monaco, "Courier New", monospace', fontSize: 12, copyKeys: 'Cmd+C', pasteKeys: 'Cmd+V' });
}

export function profileById(id: string): Profile {
  return PROFILES.find((p) => p.id === id && p.status === 'ready') ?? PROFILES[0];
}

export function readyProfiles(os?: OsId) {
  return PROFILES.filter((p) => p.status === 'ready' && (!os || p.os === os)).sort((a, b) => a.rank - b.rank);
}

export function defaultProfile(os: OsId) {
  return os === 'linux' ? 'gnome' : os === 'windows' ? 'wt' : 'mac-light';
}

/** Shells, ordered by how widely they are used. */
export const SHELLS = [
  { id: 'bash', name: 'Bash', os: 'Linux', status: 'ready' as const },
  { id: 'zsh', name: 'Zsh', os: 'macOS', status: 'ready' as const },
  { id: 'pwsh', name: 'PowerShell 7', os: 'Windows, macOS, Linux', status: 'ready' as const },
  { id: 'winps', name: 'Windows PowerShell 5.1', os: 'Windows', status: 'ready' as const },
  { id: 'cmd', name: 'Komut İstemi / Command Prompt (cmd)', os: 'Windows', status: 'ready' as const },
  { id: 'wsl', name: 'WSL (Ubuntu bash)', os: 'Windows', status: 'ready' as const, release: 'v1.5' },
  { id: 'gitbash', name: 'Git Bash', os: 'Windows', status: 'ready' as const, release: 'v1.5' },
  { id: 'sh', name: 'sh (POSIX, dash)', os: 'Linux, macOS', status: 'ready' as const },
  { id: 'fish', name: 'fish', os: 'Linux, macOS', status: 'ready' as const, release: 'v1.3' },
  { id: 'arch', name: 'Arch Linux (bash, pacman)', os: 'Linux', status: 'ready' as const, release: 'v1.6' },
  { id: 'fedora', name: 'Fedora (bash, dnf)', os: 'Linux', status: 'ready' as const, release: 'v1.6' },
  { id: 'freebsd', name: 'FreeBSD (sh)', os: 'FreeBSD', status: 'ready' as const, release: 'v1.7' },
  { id: 'tcsh', name: 'tcsh', os: 'FreeBSD', status: 'ready' as const, release: 'v1.7' },
  { id: 'openbsd', name: 'OpenBSD (ksh, doas)', os: 'OpenBSD', status: 'ready' as const, release: 'v1.8' },
  { id: 'alpine', name: 'Alpine (BusyBox ash, Docker)', os: 'Linux (container)', status: 'ready' as const, release: 'v1.8' },
  { id: 'nu', name: 'Nushell', os: 'Linux, macOS, Windows', status: 'ready' as const, release: 'v1.4' },
];
