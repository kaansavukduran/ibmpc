// Windows paths on top of the shared in-memory file system.
// Internal paths use '/', the user sees C:\... ; names match without case.
import type { VFS, VNode } from '../shell/vfs';

export const HIDDEN = new Set(['appdata', 'ntuser.dat', 'ntuser.ini', 'desktop.ini', '$recycle.bin', 'programdata', 'recovery', 'system volume information', 'pagefile.sys', 'swapfile.sys', 'documents and settings', 'dumpstack.log.tmp']);
const READONLY_DIRS = new Set(['/users', '/program files', '/program files (x86)']);
const SPECIAL = ['contacts', 'desktop', 'documents', 'downloads', 'favorites', 'links', 'music', 'onedrive', 'pictures', 'saved games', 'searches', 'videos'];

export function isHidden(name: string) {
  return HIDDEN.has(name.toLowerCase());
}

export function isReadOnlyFolder(internal: string, home: string) {
  const l = internal.toLowerCase();
  if (READONLY_DIRS.has(l)) return true;
  const h = home.toLowerCase();
  return l.startsWith(h + '/') && SPECIAL.includes(l.slice(h.length + 1));
}

export function toWin(internal: string): string {
  if (internal === '/' || internal === '') return 'C:\\';
  return 'C:' + internal.replace(/\//g, '\\');
}

export class DriveError extends Error {
  constructor(public drive: string) {
    super(`Cannot find drive. A drive with the name '${drive}' does not exist.`);
  }
}

/** child lookup without case */
export function childCI(dir: VNode, name: string): VNode | undefined {
  if (dir.type !== 'dir') return undefined;
  const exact = dir.children!.get(name);
  if (exact) return exact;
  const l = name.toLowerCase();
  for (const c of dir.children!.values()) if (c.name.toLowerCase() === l) return c;
  return undefined;
}

/** Windows (or relative) path → internal path with the real letter case of existing parts */
export function toInternal(fs: VFS, p: string, cwd: string, home: string): string {
  let s = p.replace(/\//g, '\\');
  let base: string[];
  const drive = /^([A-Za-z]):/.exec(s);
  if (drive) {
    if (drive[1].toUpperCase() !== 'C') throw new DriveError(drive[1].toUpperCase());
    s = s.slice(2);
    base = s.startsWith('\\') ? [] : cwd.split('/').filter(Boolean);
  } else if (s === '~' || s.startsWith('~\\')) {
    base = home.split('/').filter(Boolean);
    s = s.slice(1);
  } else if (s.startsWith('\\')) base = [];
  else base = cwd.split('/').filter(Boolean);
  const parts = [...base];
  for (const seg of s.split('\\')) {
    if (!seg || seg === '.') continue;
    if (seg === '..') parts.pop();
    else parts.push(seg);
  }
  // fix the case of the parts that exist
  let node = fs.lookup('/');
  const out: string[] = [];
  for (const seg of parts) {
    const c = node ? childCI(node, seg) : undefined;
    out.push(c ? c.name : seg);
    node = c && c.type === 'link' ? fs.lookup('/' + out.join('/')) : c ?? null;
  }
  return '/' + out.join('/');
}

/** wildcard (* ? [a-z]) to RegExp, without case */
export function wild(pattern: string): RegExp {
  let r = '';
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i];
    if (c === '*') r += '.*';
    else if (c === '?') r += '.';
    else if (c === '[') {
      const e = pattern.indexOf(']', i);
      if (e < 0) r += '\\[';
      else {
        r += '[' + pattern.slice(i + 1, e).replace(/\\/g, '\\\\') + ']';
        i = e;
      }
    } else if (c === '`' && i + 1 < pattern.length) r += pattern[++i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    else r += c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp('^' + r + '$', 'is');
}

export const hasWild = (s: string) => /[*?[]/.test(s);
