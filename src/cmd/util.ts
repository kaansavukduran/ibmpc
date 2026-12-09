// Small helpers shared by the cmd shell and its commands.
import type { VNode } from '../shell/vfs';

export const WIN_VERSION = '10.0.26100.33828';

/** split arguments on spaces; quotes group words and are removed */
export function splitArgs(s: string): string[] {
  const out: string[] = [];
  let cur = '';
  let q = false;
  let any = false;
  for (const c of s) {
    if (c === '"') {
      q = !q;
      any = true;
    } else if (!q && (c === ' ' || c === '\t' || c === ',' || c === ';')) {
      if (any) out.push(cur);
      cur = '';
      any = false;
    } else {
      cur += c;
      any = true;
    }
  }
  if (any) out.push(cur);
  return out;
}


export const pad2 = (n: number) => String(n).padStart(2, '0');
const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export function dateText(d: Date) {
  return `${DAY[d.getDay()]} ${pad2(d.getMonth() + 1)}/${pad2(d.getDate())}/${d.getFullYear()}`;
}
export function isReadOnly(n: VNode) {
  return n.type === 'file' && (n.mode & 0o200) === 0;
}

/** cmd wildcards: * and ? only; *.* also matches names without a dot */
export function cmdWild(pat: string): RegExp {
  if (pat === '*.*' || pat === '') pat = '*';
  let r = '';
  for (const c of pat) r += c === '*' ? '.*' : c === '?' ? '.?' : c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // "*." matches names with no extension
  return new RegExp('^' + r.replace(/\\\.$/, '') + '$', 'i');
}

