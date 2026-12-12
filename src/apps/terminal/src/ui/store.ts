import type { Lang } from '../i18n';
import type { OsId } from '../shell/setup';
import type { ReviewState } from '../lessons/review';
import type { Notebook } from '../lessons/notebook';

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
  /** commands the learner ran with success, per path */
  notebook?: Notebook;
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

let afterSave: ((s: Settings)=>void) | undefined;
export function onSettingsSaved(fn: (s: Settings)=>void){afterSave=fn;}
export function save(s: Settings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
    afterSave?.(s);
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

// ---------------------------------------------------------------- backup
/** the progress file: settings, finished lessons, review boxes and the saved sandbox files */
export interface Backup {
  app: 'terminal-kadikoy';
  version: 1;
  exported: string;
  data: Record<string, string>;
}

type KV = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'>;
const keysOf = (st: KV) => Array.from({ length: st.length }, (_, i) => st.key(i)).filter((k): k is string => !!k && k.startsWith('terminal-kadikoy'));

export function exportBackup(st: KV = localStorage, now = new Date()): Backup {
  const data: Record<string, string> = {};
  for (const k of keysOf(st)) data[k] = st.getItem(k) ?? '';
  return { app: 'terminal-kadikoy', version: 1, exported: now.toISOString(), data };
}

/** checks the file, then replaces all saved data with it; returns false and changes nothing if the file is not valid */
export function importBackup(text: string, st: KV = localStorage): boolean {
  let b: Backup;
  try {
    b = JSON.parse(text);
  } catch {
    return false;
  }
  if (!b || b.app !== 'terminal-kadikoy' || b.version !== 1 || typeof b.data !== 'object' || !b.data) return false;
  const entries = Object.entries(b.data);
  if (!entries.every(([k, v]) => k.startsWith('terminal-kadikoy') && typeof v === 'string')) return false;
  try {
    const s = JSON.parse(b.data[KEY] ?? 'null');
    if (!s || typeof s.user !== 'string' || !s.user || typeof s.os !== 'string') return false;
  } catch {
    return false;
  }
  for (const k of keysOf(st)) st.removeItem(k);
  for (const [k, v] of entries) st.setItem(k, v);
  return true;
}
