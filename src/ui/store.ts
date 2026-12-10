import type { Lang } from '../i18n';
import type { OsId } from '../shell/setup';
import type { ReviewState } from '../lessons/review';

/** a lesson path: an OS, or cmd.exe on Windows */
export type Track = OsId | 'cmd' | 'sh' | 'fish' | 'nu' | 'wsl' | 'gitbash' | 'arch' | 'fedora' | 'freebsd' | 'tcsh' | 'openbsd' | 'alpine';

export interface Settings {
  lang: Lang;
  os: OsId;
  level: 0 | 1 | 2;
  user: string;
  profile: string;
  mode: 'lessons' | 'sandbox';
  /** completed lessons, key = `${os}:${lessonId}` */
  done: Record<string, true>;
  /** current lesson per OS path */
  current: Partial<Record<Track, string>>;
  /** spaced review: box and due time of each quiz question of the finished lessons */
  review: ReviewState;
}

const KEY = 'terminal-kadikoy.v1';

export function load(): Settings | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Settings;
    if (!s.user || !s.os) return null;
    s.done ??= {};
    s.current ??= {};
    s.review ??= {};
    s.mode ??= 'lessons';
    return s;
  } catch {
    return null;
  }
}

export function save(s: Settings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* storage full or blocked */
  }
}

export function clearAll() {
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith('terminal-kadikoy')) localStorage.removeItem(k);
  } catch {
    /* ignore */
  }
}

const fsKey = (os: string, user: string) => `terminal-kadikoy.fs.${os}.${user}`;

export function loadFs(os: string, user: string): unknown | null {
  try {
    const raw = localStorage.getItem(fsKey(os, user));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveFs(os: string, user: string, data: unknown) {
  try {
    localStorage.setItem(fsKey(os, user), JSON.stringify(data));
  } catch {
    /* ignore */
  }
}

export function dropFs(os: string, user: string) {
  try {
    localStorage.removeItem(fsKey(os, user));
  } catch {
    /* ignore */
  }
}

export function detectOs(): OsId | 'windows' | null {
  const p = (navigator as any).userAgentData?.platform || navigator.platform || navigator.userAgent;
  if (/mac|iphone|ipad/i.test(p)) return 'macos';
  if (/win/i.test(p)) return 'windows';
  if (/linux|x11|cros|android/i.test(p)) return 'linux';
  return null;
}
