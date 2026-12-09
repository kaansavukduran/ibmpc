// Virtual file system. Unix-style paths only (Windows paths come in a later phase).

export type NodeType = 'file' | 'dir' | 'link';

export interface VNode {
  type: NodeType;
  name: string;
  mode: number; // permission bits, e.g. 0o755
  owner: string;
  group: string;
  mtime: number; // ms since epoch
  content?: string; // file
  children?: Map<string, VNode>; // dir
  target?: string; // link
  parent?: VNode;
}

export class FsError extends Error {
  constructor(public code: 'ENOENT' | 'ENOTDIR' | 'EISDIR' | 'EEXIST' | 'ENOTEMPTY' | 'EACCES' | 'EINVAL', msg?: string) {
    super(msg ?? code);
  }
}

export const ERRTEXT: Record<FsError['code'], string> = {
  ENOENT: 'No such file or directory',
  ENOTDIR: 'Not a directory',
  EISDIR: 'Is a directory',
  EEXIST: 'File exists',
  ENOTEMPTY: 'Directory not empty',
  EACCES: 'Permission denied',
  EINVAL: 'Invalid argument',
};

export function normalize(path: string): string {
  const abs = path.startsWith('/');
  const out: string[] = [];
  for (const part of path.split('/')) {
    if (!part || part === '.') continue;
    if (part === '..') {
      if (out.length) out.pop();
      continue;
    }
    out.push(part);
  }
  return (abs ? '/' : '') + out.join('/') || (abs ? '/' : '.');
}

export function join(...parts: string[]): string {
  return normalize(parts.filter(Boolean).join('/'));
}

export function basename(p: string): string {
  const n = p.replace(/\/+$/, '');
  if (n === '') return '/';
  return n.slice(n.lastIndexOf('/') + 1);
}

export function dirname(p: string): string {
  const n = p.replace(/\/+$/, '');
  const i = n.lastIndexOf('/');
  if (i < 0) return '.';
  if (i === 0) return '/';
  return n.slice(0, i);
}

export class VFS {
  root: VNode;
  user = 'user';
  group = 'user';
  /** set while running a command through sudo */
  asRoot = false;

  canWrite(n: VNode): boolean {
    if (this.asRoot) return true;
    if (n.owner === this.user) return !!(n.mode & 0o200);
    if (n.group === this.group) return !!(n.mode & 0o020);
    return !!(n.mode & 0o002);
  }

  canRead(n: VNode): boolean {
    if (this.asRoot) return true;
    if (n.owner === this.user) return !!(n.mode & 0o400);
    if (n.group === this.group) return !!(n.mode & 0o040);
    return !!(n.mode & 0o004);
  }

  private needWrite(n: VNode) {
    if (!this.canWrite(n)) throw new FsError('EACCES');
  }
  now: () => number = () => Date.now();

  /** modes of new files and folders (umask 002; Cygwin uses 022) */
  fileMode = 0o664;
  dirMode = 0o775;

  constructor() {
    this.root = this.mk('dir', '', 0o755, 'root', 'root');
  }

  private mk(type: NodeType, name: string, mode: number, owner = this.asRoot ? 'root' : this.user, group = this.asRoot ? 'root' : this.group): VNode {
    const n: VNode = { type, name, mode, owner, group, mtime: this.now() };
    if (type === 'dir') n.children = new Map();
    if (type === 'file') n.content = '';
    return n;
  }

  resolve(cwd: string, p: string): string {
    return p.startsWith('/') ? normalize(p) : join(cwd, p);
  }

  /** Lookup a node. follow=true resolves a final symlink. */
  lookup(abs: string, follow = true, depth = 0): VNode | null {
    if (depth > 20) return null;
    const parts = normalize(abs).split('/').filter(Boolean);
    let cur = this.root;
    let curPath = '';
    for (let i = 0; i < parts.length; i++) {
      if (cur.type !== 'dir') return null;
      const next = cur.children!.get(parts[i]);
      if (!next) return null;
      const isLast = i === parts.length - 1;
      if (next.type === 'link' && (!isLast || follow)) {
        const tgt = next.target!.startsWith('/') ? next.target! : join(curPath || '/', next.target!);
        const resolved = this.lookup(tgt, true, depth + 1);
        if (!resolved) return null;
        cur = resolved;
        curPath = tgt;
      } else {
        cur = next;
        curPath = curPath + '/' + parts[i];
      }
    }
    return cur;
  }

  /** Real path with symlinks of directories resolved (for cd -P like behaviour we keep logical paths). */
  exists(abs: string): boolean {
    return this.lookup(abs) !== null;
  }

  isDir(abs: string): boolean {
    return this.lookup(abs)?.type === 'dir';
  }

  stat(abs: string, follow = true): VNode {
    const parent = this.lookup(dirname(normalize(abs)));
    if (normalize(abs) !== '/' && parent && parent.type !== 'dir') throw new FsError('ENOTDIR');
    const n = this.lookup(abs, follow);
    if (!n) throw new FsError('ENOENT');
    return n;
  }

  private parentDir(abs: string): VNode {
    const p = this.lookup(dirname(abs));
    if (!p) throw new FsError('ENOENT');
    if (p.type !== 'dir') throw new FsError('ENOTDIR');
    return p;
  }

  readFile(abs: string): string {
    const n = this.stat(abs);
    if (n.type === 'dir') throw new FsError('EISDIR');
    if (!this.canRead(n)) throw new FsError('EACCES');
    return n.content ?? '';
  }

  writeFile(abs: string, content: string, append = false): void {
    const n = this.lookup(abs);
    if (n) {
      if (n.type === 'dir') throw new FsError('EISDIR');
      this.needWrite(n);
      n.content = append ? (n.content ?? '') + content : content;
      n.mtime = this.now();
      return;
    }
    const parent = this.parentDir(abs);
    this.needWrite(parent);
    const f = this.mk('file', basename(abs), this.fileMode);
    f.content = content;
    f.parent = parent;
    parent.children!.set(f.name, f);
    parent.mtime = this.now();
  }

  touch(abs: string): void {
    const n = this.lookup(abs);
    if (n) {
      this.needWrite(n);
      n.mtime = this.now();
      return;
    }
    this.writeFile(abs, '');
  }

  mkdir(abs: string, parents = false): void {
    if (parents) {
      const parts = normalize(abs).split('/').filter(Boolean);
      let p = '';
      for (const part of parts) {
        p += '/' + part;
        const n = this.lookup(p);
        if (n) {
          if (n.type !== 'dir') throw new FsError('ENOTDIR');
          continue;
        }
        this.mkdir(p, false);
      }
      return;
    }
    if (this.lookup(abs, false)) throw new FsError('EEXIST');
    const parent = this.parentDir(abs);
    this.needWrite(parent);
    const d = this.mk('dir', basename(abs), this.dirMode);
    d.parent = parent;
    parent.children!.set(d.name, d);
    parent.mtime = this.now();
  }

  symlink(target: string, abs: string): void {
    if (this.lookup(abs, false)) throw new FsError('EEXIST');
    const parent = this.parentDir(abs);
    this.needWrite(parent);
    const l = this.mk('link', basename(abs), 0o777);
    l.target = target;
    l.parent = parent;
    parent.children!.set(l.name, l);
  }

  readdir(abs: string): VNode[] {
    const n = this.stat(abs);
    if (n.type !== 'dir') throw new FsError('ENOTDIR');
    return [...n.children!.values()];
  }

  remove(abs: string, recursive = false): void {
    const n = this.lookup(abs, false);
    if (!n) throw new FsError('ENOENT');
    if (n === this.root) throw new FsError('EACCES');
    if (n.type === 'dir' && !recursive && n.children!.size) throw new FsError('ENOTEMPTY');
    const parent = n.parent ?? this.parentDir(abs);
    this.needWrite(parent);
    parent.children!.delete(n.name);
    parent.mtime = this.now();
  }

  clone(n: VNode, name: string, parent: VNode): VNode {
    const c: VNode = { ...n, name, parent, mtime: this.now(), owner: this.user, group: this.group };
    if (n.children) {
      c.children = new Map();
      for (const [k, v] of n.children) c.children.set(k, this.clone(v, k, c));
    }
    return c;
  }

  copy(src: string, dst: string): void {
    const s = this.stat(src);
    const existing = this.lookup(dst);
    if (existing?.type === 'dir') throw new FsError('EISDIR');
    if (s.type === 'file') {
      this.writeFile(dst, s.content ?? '');
      const d = this.lookup(dst)!;
      d.mode = s.mode;
      return;
    }
    const parent = this.parentDir(dst);
    this.needWrite(parent);
    const c = this.clone(s, basename(dst), parent);
    parent.children!.set(c.name, c);
  }

  move(src: string, dst: string): void {
    const s = this.lookup(src, false);
    if (!s) throw new FsError('ENOENT');
    const parent = this.parentDir(dst);
    const old = s.parent!;
    this.needWrite(parent);
    this.needWrite(old);
    if (s.type === 'dir') {
      // cannot move a directory into itself
      let p: VNode | undefined = parent;
      while (p) {
        if (p === s) throw new FsError('EINVAL');
        p = p.parent;
      }
    }
    const existing = parent.children!.get(basename(dst));
    if (existing?.type === 'dir' && s.type !== 'dir') throw new FsError('EISDIR');
    if (existing?.type === 'dir' && existing.children!.size) throw new FsError('ENOTEMPTY');
    old.children!.delete(s.name);
    s.name = basename(dst);
    s.parent = parent;
    parent.children!.set(s.name, s);
    old.mtime = parent.mtime = this.now();
  }

  // ---- serialization (for saving the sandbox) ----
  toJSON(): unknown {
    const ser = (n: VNode): unknown => ({
      t: n.type,
      m: n.mode,
      o: n.owner,
      g: n.group,
      tm: n.mtime,
      c: n.content,
      l: n.target,
      ch: n.children ? Object.fromEntries([...n.children].map(([k, v]) => [k, ser(v)])) : undefined,
    });
    return ser(this.root);
  }

  static fromJSON(data: any): VFS {
    const fs = new VFS();
    const de = (d: any, name: string, parent?: VNode): VNode => {
      const n: VNode = { type: d.t, name, mode: d.m, owner: d.o, group: d.g, mtime: d.tm, parent };
      if (d.t === 'file') n.content = d.c ?? '';
      if (d.t === 'link') n.target = d.l;
      if (d.t === 'dir') {
        n.children = new Map();
        for (const [k, v] of Object.entries(d.ch ?? {})) n.children.set(k, de(v, k, n));
      }
      return n;
    };
    fs.root = de(data, '');
    return fs;
  }
}
