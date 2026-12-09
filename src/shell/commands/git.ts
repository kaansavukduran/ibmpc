// A small git for Git Bash: init, status, add, commit, log, diff, config, branch.
// The repository data lives in .git/index as JSON (the real format is binary).
import { def, Ctx, Shell } from '../shell';
import { strftime } from '../util';
import { winPath } from './windows';

export const GIT_VERSION = '2.56.1.windows.2';

interface Commit {
  hash: string;
  parent: string | null;
  msg: string;
  author: string;
  email: string;
  time: number;
  tree: Record<string, string>;
}
interface Repo {
  branch: string;
  /** the index: path -> content */
  index: Record<string, string>;
  commits: Commit[];
  /** branch name -> commit hash */
  refs: Record<string, string>;
}

const color = (ctx: Ctx, code: string, s: string) => (ctx.isTTY ? `\x1b[${code}m${s}\x1b[m` : s);

/** the folder that holds .git, from the current folder upwards */
export function repoRoot(sh: Shell, from = sh.cwd): string | null {
  let d = from;
  for (;;) {
    const n = sh.fs.lookup(d === '/' ? '/.git' : `${d}/.git`);
    if (n?.type === 'dir') return d;
    if (d === '/' || !d) return null;
    d = d.slice(0, d.lastIndexOf('/')) || '/';
  }
}

function load(sh: Shell, root: string): Repo {
  try {
    return JSON.parse(sh.fs.readFile(`${root}/.git/index`));
  } catch {
    return { branch: 'main', index: {}, commits: [], refs: {} };
  }
}

function store(sh: Shell, root: string, r: Repo) {
  sh.fs.writeFile(`${root}/.git/index`, JSON.stringify(r));
  sh.fs.writeFile(`${root}/.git/HEAD`, `ref: refs/heads/${r.branch}\n`);
}

/** the branch name for the Git Bash prompt (__git_ps1) */
export function gitBranch(sh: Shell): string | null {
  const root = repoRoot(sh);
  return root ? load(sh, root).branch : null;
}

function head(r: Repo): Commit | null {
  const h = r.refs[r.branch];
  return h ? r.commits.find((c) => c.hash === h) ?? null : null;
}

/** all files below root (not .git), path relative to root -> content */
function workTree(sh: Shell, root: string): Record<string, string> {
  const out: Record<string, string> = {};
  const walk = (dir: string, rel: string) => {
    const n = sh.fs.lookup(dir);
    if (!n || n.type !== 'dir') return;
    for (const [name, c] of [...n.children!.entries()].sort(([a], [b]) => (a < b ? -1 : 1))) {
      if (name === '.git') continue;
      const r = rel ? `${rel}/${name}` : name;
      if (c.type === 'dir') walk(`${dir}/${name}`, r);
      else if (c.type === 'file') out[r] = c.content ?? '';
    }
  };
  walk(root, '');
  return out;
}

function hashOf(s: string): string {
  let out = '';
  let h = 0x811c9dc5;
  for (let round = 0; round < 5; round++) {
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
    h = Math.imul(h ^ round, 0x01000193) >>> 0;
    out += h.toString(16).padStart(8, '0');
  }
  return out;
}

function config(sh: Shell, root: string | null): Map<string, string> {
  const m = new Map<string, string>();
  const read = (p: string) => {
    let sect = '';
    let text = '';
    try {
      text = sh.fs.readFile(p);
    } catch {
      return;
    }
    for (const line of text.split('\n')) {
      const s = /^\s*\[([^\]]+)\]/.exec(line);
      if (s) sect = s[1].trim();
      const kv = /^\s*([\w.-]+)\s*=\s*(.*)$/.exec(line);
      if (kv && sect) m.set(`${sect}.${kv[1]}`.toLowerCase(), kv[2].replace(/^"|"$/g, ''));
    }
  };
  read('/etc/gitconfig');
  read(`${sh.opt.home}/.gitconfig`);
  if (root) read(`${root}/.git/config`);
  return m;
}

function setConfig(sh: Shell, path: string, key: string, value: string) {
  const [sect, ...rest] = key.split('.');
  const name = rest.join('.');
  let text = '';
  try {
    text = sh.fs.readFile(path);
  } catch {
    /* new file */
  }
  const lines = text ? text.replace(/\n$/, '').split('\n') : [];
  const si = lines.findIndex((l) => l.trim().toLowerCase() === `[${sect.toLowerCase()}]`);
  const entry = `\t${name} = ${value}`;
  if (si < 0) lines.push(`[${sect}]`, entry);
  else {
    let j = si + 1;
    while (j < lines.length && !/^\s*\[/.test(lines[j])) {
      if (new RegExp(`^\\s*${name}\\s*=`, 'i').test(lines[j])) {
        lines[j] = entry;
        sh.fs.writeFile(path, lines.join('\n') + '\n');
        return;
      }
      j++;
    }
    lines.splice(j, 0, entry);
  }
  sh.fs.writeFile(path, lines.join('\n') + '\n');
}

const NOT_REPO = 'fatal: not a git repository (or any of the parent directories): .git\n';

/** a short line diff (longest common subsequence) */
function diffLines(a: string[], b: string[]): string[] {
  const n = a.length;
  const m = b.length;
  const L: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out: string[] = [];
  let i = 0;
  let j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) {
      out.push(' ' + a[i]);
      i++;
      j++;
    } else if (j < m && (i >= n || L[i][j + 1] >= L[i + 1][j])) out.push('+' + b[j++]);
    else out.push('-' + a[i++]);
  }
  return out;
}

const splitLines = (s: string) => (s === '' ? [] : s.replace(/\n$/, '').split('\n'));

function status(ctx: Ctx, root: string, r: Repo, short: boolean): number {
  const { sh } = ctx;
  const h = head(r);
  const tree = h?.tree ?? {};
  const work = workTree(sh, root);
  const staged: [string, string][] = [];
  for (const p of Object.keys({ ...tree, ...r.index }).sort()) {
    if (!(p in r.index)) staged.push(['deleted', p]);
    else if (!(p in tree)) staged.push(['new file', p]);
    else if (tree[p] !== r.index[p]) staged.push(['modified', p]);
  }
  const unstaged: [string, string][] = [];
  for (const p of Object.keys(r.index).sort()) {
    if (!(p in work)) unstaged.push(['deleted', p]);
    else if (work[p] !== r.index[p]) unstaged.push(['modified', p]);
  }
  // untracked: show a folder once, with a slash
  const rel = sh.cwd === root ? '' : sh.cwd.slice(root.length + 1);
  const show = (p: string) => (rel && p.startsWith(rel + '/') ? p.slice(rel.length + 1) : rel ? '../'.repeat(rel.split('/').length) + p : p);
  const untracked = new Set<string>();
  for (const p of Object.keys(work)) {
    if (p in r.index) continue;
    const parts = p.split('/');
    let top = parts[0];
    let k = 1;
    while (k < parts.length && Object.keys(r.index).some((x) => x.startsWith(top + '/'))) top += '/' + parts[k++];
    untracked.add(k < parts.length ? top + '/' : top);
  }
  if (short) {
    for (const p of [...new Set([...staged.map((s) => s[1]), ...unstaged.map((s) => s[1])])].sort()) {
      const s = staged.find((x) => x[1] === p)?.[0];
      const u = unstaged.find((x) => x[1] === p)?.[0];
      const code = (x?: string) => (x === 'new file' ? 'A' : x === 'modified' ? 'M' : x === 'deleted' ? 'D' : ' ');
      ctx.out(`${color(ctx, '32', code(s)).replace(/^ $/, ' ')}${color(ctx, '31', code(u))} ${show(p)}\n`.replace(/\x1b\[32m \x1b\[m/, ' ').replace(/\x1b\[31m \x1b\[m/, ' '));
    }
    for (const p of [...untracked].sort()) ctx.out(`${color(ctx, '31', '??')} ${show(p)}\n`);
    return 0;
  }
  let s = `On branch ${r.branch}\n`;
  if (!h) s += '\nNo commits yet\n';
  if (staged.length) {
    s += `\nChanges to be committed:\n  (use "git ${h ? 'restore --staged' : 'rm --cached'} <file>..." to unstage)\n`;
    for (const [k, p] of staged) s += '\t' + color(ctx, '32', `${(k + ':').padEnd(12)}${show(p)}`) + '\n';
  }
  if (unstaged.length) {
    s += `\nChanges not staged for commit:\n  (use "git add${unstaged.some((u) => u[0] === 'deleted') ? '/rm' : ''} <file>..." to update what will be committed)\n  (use "git restore <file>..." to discard changes in working directory)\n`;
    for (const [k, p] of unstaged) s += '\t' + color(ctx, '31', `${(k + ':').padEnd(12)}${show(p)}`) + '\n';
  }
  if (untracked.size) {
    s += '\nUntracked files:\n  (use "git add <file>..." to include in what will be committed)\n';
    for (const p of [...untracked].sort()) s += '\t' + color(ctx, '31', show(p)) + '\n';
  }
  if (!staged.length) {
    if (unstaged.length) s += '\nno changes added to commit (use "git add" and/or "git commit -a")\n';
    else if (untracked.size) s += `${h ? '\n' : '\n'}nothing added to commit but untracked files present (use "git add" to track)\n`;
    else s += h ? 'nothing to commit, working tree clean\n' : '\nnothing to commit (create/copy files and use "git add" to track)\n';
  } else s += '\n';
  ctx.out(s);
  return 0;
}

def('git', {
  env: 'gitbash',
  fn: async (ctx) => {
    const { sh } = ctx;
    const args = [...ctx.args];
    while (args[0] === '-C' && args[1]) {
      args.shift();
      args.shift();
    }
    const sub = args.shift();
    if (!sub || sub === '--help' || sub === 'help') {
      ctx.out(
        'usage: git [-v | --version] [-h | --help] [-C <path>] [-c <name>=<value>]\n           [--exec-path[=<path>]] [--html-path] [--man-path] [--info-path]\n           [-p | --paginate | -P | --no-pager] [--no-replace-objects] [--no-lazy-fetch]\n           [--no-optional-locks] [--no-advice] [--bare] [--git-dir=<path>]\n           [--work-tree=<path>] [--namespace=<name>] [--config-env=<name>=<envvar>]\n           <command> [<args>]\n\nThese are common Git commands used in various situations:\n\nstart a working area (see also: git help tutorial)\n   clone     Clone a repository into a new directory\n   init      Create an empty Git repository or reinitialize an existing one\n\nwork on the current change (see also: git help everyday)\n   add       Add file contents to the index\n   mv        Move or rename a file, a directory, or a symlink\n   restore   Restore working tree files\n   rm        Remove files from the working tree and from the index\n\nexamine the history and state (see also: git help revisions)\n   diff      Show changes between commits, commit and working tree, etc\n   log       Show commit logs\n   show      Show various types of objects\n   status    Show the working tree status\n\ngrow, mark and tweak your common history\n   branch    List, create, or delete branches\n   commit    Record changes to the repository\n   switch    Switch branches\n\n',
      );
      return sub ? 0 : 1;
    }
    const win = sh.opt.env === 'gitbash';
    const where = (p: string) => (win ? winPath(p, '/') : p);
    if (sub === '--version' || sub === '-v' || sub === 'version') {
      // Git for Windows, Apple Git (Command Line Tools), Arch/Fedora (current release) or Ubuntu 24.04
      const e = sh.opt.env;
      ctx.out(`git version ${win ? GIT_VERSION : sh.opt.flavor === 'bsd' && !e ? '2.39.5 (Apple Git-154)' : e === 'arch' || e === 'fedora' ? '2.56.1' : '2.43.0'}\n`);
      return 0;
    }
    if (sub === 'config') return gitConfig(ctx, args);
    if (sub === 'init') {
      const dir = args.find((a) => !a.startsWith('-'));
      const root = dir ? sh.abs(dir) : sh.cwd;
      const again = !!sh.fs.lookup(`${root}/.git`);
      if (!again) {
        sh.fs.mkdir(root, true);
        for (const d of ['.git/objects/info', '.git/objects/pack', '.git/refs/heads', '.git/refs/tags', '.git/hooks', '.git/info']) sh.fs.mkdir(`${root}/${d}`, true);
        const mac = sh.opt.flavor === 'bsd' && !sh.opt.env;
        sh.fs.writeFile(
          `${root}/.git/config`,
          `[core]\n\trepositoryformatversion = 0\n\tfilemode = ${win ? 'false' : 'true'}\n\tbare = false\n\tlogallrefupdates = true\n` + (win ? '\tsymlinks = false\n\tignorecase = true\n' : mac ? '\tignorecase = true\n\tprecomposeunicode = true\n' : ''),
        );
        sh.fs.writeFile(`${root}/.git/description`, "Unnamed repository; edit this file 'description' to name the repository.\n");
        const set = config(sh, null).get('init.defaultbranch');
        const branch = set ?? 'master';
        if (!set)
          ctx.err(
            "hint: Using 'master' as the name for the initial branch. This default branch name\nhint: is subject to change. To configure the initial branch name to use in all\nhint: of your new repositories, which will suppress this warning, call:\nhint:\nhint: \tgit config --global init.defaultBranch <name>\nhint:\nhint: Names commonly chosen instead of 'master' are 'main', 'trunk' and\nhint: 'development'. The just-created branch can be renamed via this command:\nhint:\nhint: \tgit branch -m <name>\n",
          );
        store(sh, root, { branch, index: {}, commits: [], refs: {} });
      }
      ctx.out(`${again ? 'Reinitialized existing' : 'Initialized empty'} Git repository in ${where(root)}/.git/\n`);
      return 0;
    }
    const root = repoRoot(sh);
    if (!root) {
      ctx.err(NOT_REPO);
      return 128;
    }
    const r = load(sh, root);
    const rel = (p: string) => {
      const a = sh.abs(p);
      return a === root ? '' : a.startsWith(root + '/') ? a.slice(root.length + 1) : null;
    };
    switch (sub) {
      case 'status':
        return status(ctx, root, r, args.includes('-s') || args.includes('--short'));
      case 'add': {
        const paths = args.filter((a) => !a.startsWith('-'));
        const all = args.includes('-A') || args.includes('--all');
        if (!paths.length && !all) {
          ctx.err('Nothing specified, nothing added.\nhint: Maybe you wanted to say \'git add .\'?\nhint: Disable this message with "git config set advice.addEmptyPathspec false"\n');
          return 0;
        }
        const work = workTree(sh, root);
        const targets = all ? [''] : paths.map((p) => ({ p, r: rel(p) }));
        const chosen = new Set<string>();
        for (const t of targets) {
          const rp = typeof t === 'string' ? t : t.r;
          if (rp === null) {
            ctx.err(`fatal: ${(t as any).p}: '${(t as any).p}' is outside repository at '${where(root)}'\n`);
            return 128;
          }
          const match = Object.keys({ ...work, ...r.index }).filter((p) => rp === '' || p === rp || p.startsWith(rp + '/'));
          if (!match.length) {
            ctx.err(`fatal: pathspec '${(t as any).p}' did not match any files\n`);
            return 128;
          }
          for (const p of match) chosen.add(p);
        }
        const autocrlf = config(sh, root).get('core.autocrlf') === 'true';
        for (const p of [...chosen].sort()) {
          if (p in work) {
            if (autocrlf && r.index[p] !== work[p] && /(^|[^\r])\n/.test(work[p])) ctx.err(`warning: in the working copy of '${p}', LF will be replaced by CRLF the next time Git touches it\n`);
            r.index[p] = work[p];
          } else delete r.index[p];
        }
        store(sh, root, r);
        return 0;
      }
      case 'commit': {
        let msg: string | undefined;
        for (let i = 0; i < args.length; i++) {
          if (args[i] === '-m' || args[i] === '--message') msg = args[++i];
          else if (args[i].startsWith('-m') && args[i].length > 2 && !args[i].startsWith('-am')) msg = args[i].slice(2);
          else if (args[i] === '-am') {
            msg = args[++i];
            args.push('-a');
          }
        }
        if (args.includes('-a') || args.includes('--all')) {
          const work = workTree(sh, root);
          for (const p of Object.keys(r.index)) {
            if (p in work) r.index[p] = work[p];
            else delete r.index[p];
          }
        }
        const cfg = config(sh, root);
        const name = cfg.get('user.name');
        const email = cfg.get('user.email');
        const h = head(r);
        const tree = h?.tree ?? {};
        const changed = Object.keys({ ...tree, ...r.index }).filter((p) => tree[p] !== r.index[p]);
        if (!changed.length) {
          const cap = { ...ctx, out: ctx.out };
          status(cap, root, r, false);
          return 1;
        }
        if (!name || !email) {
          ctx.err(
            `Author identity unknown\n\n*** Please tell me who you are.\n\nRun\n\n  git config --global user.email "you@example.com"\n  git config --global user.name "Your Name"\n\nto set your account's default identity.\nOmit --global to set the identity only in this repository.\n\nfatal: ${!email ? `unable to auto-detect email address (got '${sh.opt.user}@${sh.opt.host}.(none)')` : 'empty ident name not allowed'}\n`,
          );
          return 128;
        }
        if (msg === undefined) {
          ctx.err('Aborting commit due to empty commit message.\n');
          return 1;
        }
        const c: Commit = { hash: '', parent: h?.hash ?? null, msg, author: name, email, time: Date.now(), tree: { ...r.index } };
        c.hash = hashOf(JSON.stringify(c) + r.commits.length);
        r.commits.push(c);
        r.refs[r.branch] = c.hash;
        store(sh, root, r);
        let ins = 0;
        let del = 0;
        const created: string[] = [];
        const deleted: string[] = [];
        for (const p of changed) {
          const d = diffLines(splitLines(tree[p] ?? ''), splitLines(r.index[p] ?? ''));
          ins += d.filter((x) => x[0] === '+').length;
          del += d.filter((x) => x[0] === '-').length;
          if (!(p in tree)) created.push(p);
          if (!(p in r.index)) deleted.push(p);
        }
        let s = `[${r.branch}${h ? '' : ' (root-commit)'} ${c.hash.slice(0, 7)}] ${msg.split('\n')[0]}\n`;
        s += ` ${changed.length} file${changed.length === 1 ? '' : 's'} changed`;
        if (ins || !del) s += `, ${ins} insertion${ins === 1 ? '' : 's'}(+)`;
        if (del) s += `, ${del} deletion${del === 1 ? '' : 's'}(-)`;
        s += '\n';
        for (const p of created) s += ` create mode 100644 ${p}\n`;
        for (const p of deleted) s += ` delete mode 100644 ${p}\n`;
        ctx.out(s);
        return 0;
      }
      case 'log': {
        const one = args.includes('--oneline');
        const nArg = args.find((a) => /^-\d+$/.test(a));
        let limit = nArg ? Number(nArg.slice(1)) : Infinity;
        let c = head(r);
        if (!c) {
          ctx.err(`fatal: your current branch '${r.branch}' does not have any commits yet\n`);
          return 128;
        }
        let first = true;
        let s = '';
        while (c && limit-- > 0) {
          const deco = first ? ` ${color(ctx, '33', '(')}${color(ctx, '1;36', 'HEAD -> ')}${color(ctx, '1;32', r.branch)}${color(ctx, '33', ')')}` : '';
          if (one) s += `${color(ctx, '33', c.hash.slice(0, 7))}${deco} ${c.msg.split('\n')[0]}\n`;
          else {
            const d = new Date(c.time);
            s += `${first ? '' : '\n'}${color(ctx, '33', 'commit ' + c.hash)}${deco}\nAuthor: ${c.author} <${c.email}>\nDate:   ${strftime('%a %b %e %H:%M:%S %Y %z', d).replace(/ {2}(\d) /, ' $1 ')}\n\n${c.msg.split('\n').map((l) => '    ' + l).join('\n')}\n`;
          }
          first = false;
          const parent: string | null = c.parent;
          c = parent ? r.commits.find((x) => x.hash === parent) ?? null : null;
        }
        ctx.out(s);
        return 0;
      }
      case 'diff': {
        const cached = args.includes('--staged') || args.includes('--cached');
        const base = cached ? head(r)?.tree ?? {} : r.index;
        const other = cached ? r.index : workTree(sh, root);
        let s = '';
        for (const p of Object.keys(base).sort()) {
          if (!cached && !(p in other)) continue;
          const a = base[p];
          const b = other[p] ?? '';
          if (a === b) continue;
          const d = diffLines(splitLines(a), splitLines(b));
          s += color(ctx, '1', `diff --git a/${p} b/${p}\nindex ${hashOf(a).slice(0, 7)}..${hashOf(b).slice(0, 7)} 100644\n--- a/${p}\n+++ b/${p}`) + '\n';
          s += color(ctx, '36', `@@ -1,${splitLines(a).length} +1,${splitLines(b).length} @@`) + '\n';
          for (const l of d) s += (l[0] === '+' ? color(ctx, '32', l) : l[0] === '-' ? color(ctx, '31', l) : l) + '\n';
        }
        if (cached) for (const p of Object.keys(other).filter((x) => !(x in base)).sort()) {
          s += color(ctx, '1', `diff --git a/${p} b/${p}\nnew file mode 100644\nindex 0000000..${hashOf(other[p]).slice(0, 7)}\n--- /dev/null\n+++ b/${p}`) + '\n';
          s += color(ctx, '36', `@@ -0,0 +1,${splitLines(other[p]).length} @@`) + '\n';
          for (const l of splitLines(other[p])) s += color(ctx, '32', '+' + l) + '\n';
        }
        ctx.out(s);
        return 0;
      }
      case 'branch': {
        const name = args.find((a) => !a.startsWith('-'));
        if ((args.includes('-m') || args.includes('-M')) && name) {
          // rename the current branch
          if (r.refs[r.branch]) {
            r.refs[name] = r.refs[r.branch];
            delete r.refs[r.branch];
          }
          r.branch = name;
          store(sh, root, r);
          return 0;
        }
        if (!name) {
          const names = Object.keys(r.refs).length ? Object.keys(r.refs).sort() : [];
          for (const b of names) ctx.out(b === r.branch ? `* ${color(ctx, '32', b)}\n` : `  ${b}\n`);
          return 0;
        }
        const h = head(r);
        if (!h) {
          ctx.err(`fatal: not a valid object name: '${r.branch}'\n`);
          return 128;
        }
        if (r.refs[name]) {
          ctx.err(`fatal: a branch named '${name}' already exists\n`);
          return 128;
        }
        r.refs[name] = h.hash;
        store(sh, root, r);
        return 0;
      }
      case 'switch':
      case 'checkout': {
        const create = args.includes('-c') || args.includes('-b');
        const name = args.find((a) => !a.startsWith('-'));
        if (!name) {
          ctx.err('fatal: missing branch or commit argument\n');
          return 128;
        }
        if (create) {
          if (r.refs[name]) {
            ctx.err(`fatal: a branch named '${name}' already exists\n`);
            return 128;
          }
          const h = head(r);
          if (h) r.refs[name] = h.hash;
          r.branch = name;
          store(sh, root, r);
          ctx.err(`Switched to a new branch '${name}'\n`);
          return 0;
        }
        if (!r.refs[name]) {
          ctx.err(sub === 'switch' ? `fatal: invalid reference: ${name}\n` : `error: pathspec '${name}' did not match any file(s) known to git\n`);
          return 128;
        }
        if (name === r.branch) {
          ctx.err(`Already on '${name}'\n`);
          return 0;
        }
        // write the files of the other branch into the work tree
        const from = head(r)?.tree ?? {};
        r.branch = name;
        const to = head(r)!.tree;
        for (const p of Object.keys(from)) if (!(p in to)) sh.fs.remove(`${root}/${p}`);
        for (const [p, c] of Object.entries(to)) {
          const full = `${root}/${p}`;
          sh.fs.mkdir(full.slice(0, full.lastIndexOf('/')), true);
          sh.fs.writeFile(full, c);
        }
        r.index = { ...to };
        store(sh, root, r);
        ctx.err(`Switched to branch '${name}'\n`);
        return 0;
      }
      default:
        ctx.err(`git: '${sub}' is not a git command. See 'git --help'.\n`);
        return 1;
    }
  },
});

function gitConfig(ctx: Ctx, args: string[]): number {
  const { sh } = ctx;
  const global = args.includes('--global');
  const list = args.includes('--list') || args.includes('-l');
  const rest = args.filter((a) => !a.startsWith('--') && a !== '-l');
  const root = repoRoot(sh);
  if (list) {
    for (const [k, v] of config(sh, global ? null : root)) ctx.out(`${k}=${v}\n`);
    return 0;
  }
  if (!rest.length) {
    ctx.err('error: no action specified\n');
    return 129;
  }
  const [key, value] = rest;
  if (!/^[a-z][\w-]*\.[\w.-]+$/i.test(key)) {
    ctx.err(`error: key does not contain a section: ${key}\n`);
    return 1;
  }
  if (value === undefined) {
    const v = config(sh, global ? null : root).get(key.toLowerCase());
    if (v === undefined) return 1;
    ctx.out(v + '\n');
    return 0;
  }
  if (!global && !root) {
    ctx.err('fatal: not in a git directory\n');
    return 128;
  }
  setConfig(sh, global ? `${sh.opt.home}/.gitconfig` : `${root}/.git/config`, key, value);
  return 0;
}
