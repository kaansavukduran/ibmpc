// Archives: tar (GNU tar 1.35 / bsdtar on macOS), gzip, gunzip, zcat, zip, unzip.
// An archive file holds its members as JSON after a marker; a gzip file holds the original bytes after a marker.
import { def, Ctx } from '../shell';
import { FsError, ERRTEXT } from '../vfs';
import { gnu } from '../util';

const TAR = '\u0000TKTAR\u0000';
const GZ = '\u001f\u008b\u0008TKGZ\u0000';
const ZIP = 'PK\u0003\u0004TKZIP\u0000';

interface Member {
  path: string;
  dir: boolean;
  content: string;
  mode: number;
}

/** the members below a path, with the path as the user wrote it (leading / taken away) */
function collect(ctx: Ctx, arg: string, out: Member[]): boolean {
  const { sh } = ctx;
  const abs = sh.abs(arg);
  const n = sh.fs.lookup(abs);
  if (!n) return false;
  const name = arg.replace(/^\/+/, '').replace(/\/+$/, '') || '.';
  const walk = (p: string, rel: string) => {
    const node = sh.fs.lookup(p)!;
    if (node.type === 'dir') {
      out.push({ path: rel + '/', dir: true, content: '', mode: node.mode });
      for (const c of [...node.children!.keys()].sort()) walk(`${p}/${c}`, `${rel}/${c}`);
    } else out.push({ path: rel, dir: false, content: sh.fs.readFile(p), mode: node.mode });
  };
  walk(abs, name);
  return true;
}

function unpack(ctx: Ctx, members: Member[], dest: string) {
  const { sh } = ctx;
  for (const m of members) {
    const p = sh.fs.resolve(dest, m.path.replace(/\/$/, ''));
    if (m.dir) {
      if (!sh.fs.lookup(p)) sh.fs.mkdir(p, true);
    } else {
      const parent = p.replace(/\/[^/]*$/, '') || '/';
      if (!sh.fs.lookup(parent)) sh.fs.mkdir(parent, true);
      sh.fs.writeFile(p, m.content);
      sh.fs.lookup(p)!.mode = m.mode;
    }
  }
}

const gunz = (s: string) => (s.startsWith(GZ) ? s.slice(GZ.length) : null);
const readTar = (s: string): Member[] | null => {
  const raw = s.startsWith(GZ) ? gunz(s)! : s;
  if (!raw.startsWith(TAR)) return null;
  try {
    return JSON.parse(raw.slice(TAR.length));
  } catch {
    return null;
  }
};

def('tar', (ctx) => {
  const { sh } = ctx;
  const g = gnu(ctx);
  const args = [...ctx.args];
  // the first word may be letters without a dash: tar czf x.tar.gz dir
  if (args[0] && !args[0].startsWith('-')) args[0] = '-' + args[0];
  let mode = '';
  let file: string | undefined;
  let verbose = false;
  let dir = sh.cwd;
  const rest: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-C' || a === '--directory') {
      dir = sh.abs(args[++i] ?? '.');
      continue;
    }
    if (a.startsWith('--')) {
      if (a === '--create') mode = 'c';
      else if (a === '--extract') mode = 'x';
      else if (a === '--list') mode = 't';
      else if (a === '--verbose') verbose = true;
      else if (a.startsWith('--file=')) file = a.slice(7);
      continue;
    }
    if (a.startsWith('-') && a.length > 1) {
      const letters = a.slice(1);
      for (let j = 0; j < letters.length; j++) {
        const c = letters[j];
        if ('cxt'.includes(c)) mode = c;
        else if (c === 'v') verbose = true;
        else if (c === 'f') {
          file = letters.slice(j + 1) || args[++i];
          break;
        }
      }
      continue;
    }
    rest.push(a);
  }
  const fail = (m: string) => {
    ctx.err(g ? `tar: ${m}\nTry 'tar --help' or 'tar --usage' for more information.\n` : `tar: ${m}\n`);
    return 2;
  };
  if (!mode) return fail(g ? "You must specify one of the '-Acdtrux', '--delete' or '--test-label' options" : 'Must specify one of -c, -r, -t, -u, -x');
  if (!file) return fail(g ? 'Refusing to read archive contents from terminal (missing -f option?)' : 'no archive file given (use -f)');
  if (mode === 'c') {
    if (!rest.length) return fail(g ? 'Cowardly refusing to create an empty archive' : 'no files or directories specified');
    const members: Member[] = [];
    let bad = false;
    for (const r of rest) {
      if (r.startsWith('/') && g) ctx.err("tar: Removing leading `/' from member names\n");
      if (!collect(ctx, r, members)) {
        ctx.err(g ? `tar: ${r}: Cannot stat: No such file or directory\n` : `tar: ${r}: Cannot stat: No such file or directory\n`);
        bad = true;
      }
    }
    if (verbose) for (const m of members) (g ? ctx.out : ctx.err)(g ? m.path + '\n' : `a ${m.path.replace(/\/$/, '')}\n`);
    const z = /\.(tgz|tar\.gz)$/.test(file) || ctx.args.some((a) => /^-?[a-y]*z/.test(a) && !a.startsWith('--'));
    const body = TAR + JSON.stringify(members);
    try {
      sh.fs.writeFile(sh.abs(file), z ? GZ + body : body);
    } catch (e) {
      if (e instanceof FsError) return ctx.err(`tar: ${file}: Cannot open: ${ERRTEXT[e.code]}\n`), 2;
      throw e;
    }
    if (bad) {
      if (g) ctx.err('tar: Exiting with failure status due to previous errors\n');
      return g ? 2 : 1;
    }
    return 0;
  }
  const abs = sh.abs(file);
  if (!sh.fs.lookup(abs)) {
    ctx.err(g ? `tar: ${file}: Cannot open: No such file or directory\ntar: Error is not recoverable: exiting now\n` : `tar: Error opening archive: Failed to open '${file}'\n`);
    return 2;
  }
  const members = readTar(sh.fs.readFile(abs));
  if (!members) {
    ctx.err(g ? 'tar: This does not look like a tar archive\ntar: Exiting with failure status due to previous errors\n' : 'tar: Error opening archive: Unrecognized archive format\n');
    return 2;
  }
  const wanted = rest.length ? members.filter((m) => rest.some((r) => m.path === r || m.path === r + '/' || m.path.startsWith(r.replace(/\/$/, '') + '/'))) : members;
  if (mode === 't') {
    for (const m of wanted) ctx.out(verbose ? `${m.dir ? 'd' : '-'}rw${m.dir ? 'x' : '-'}r-${m.dir ? 'x' : '-'}r-${m.dir ? 'x' : '-'} ${sh.opt.user}/${sh.opt.user} ${String(m.content.length).padStart(7)} 2026-12-09 12:00 ${m.path}\n` : (g ? m.path : m.path.replace(/\/$/, '')) + '\n');
    return 0;
  }
  if (verbose) for (const m of wanted) (g ? ctx.out : ctx.err)(g ? m.path + '\n' : `x ${m.path.replace(/\/$/, '')}\n`);
  unpack(ctx, wanted, dir);
  return 0;
});

/** gzip -k keeps the input, -d decompresses, -c writes to standard output */
async function gzipCmd(ctx: Ctx, decompress: boolean, toStdout: boolean) {
  const { sh } = ctx;
  const opts = ctx.args.filter((a) => a.startsWith('-')).join('');
  const d = decompress || opts.includes('d');
  const keep = opts.includes('k') || toStdout || opts.includes('c');
  const stdout = toStdout || opts.includes('c');
  const name = ctx.name === 'zcat' ? 'zcat' : d && ctx.name === 'gunzip' ? 'gunzip' : 'gzip';
  const files = ctx.args.filter((a) => !a.startsWith('-'));
  if (!files.length) {
    if (d) {
      const raw = gunz(ctx.stdin);
      if (raw === null) return ctx.err(`${name}: stdin: not in gzip format\n`), 1;
      ctx.out(raw);
      return 0;
    }
    if (ctx.isTTY && !ctx.stdin) {
      ctx.err('gzip: compressed data not written to a terminal. Use -f to force compression.\nFor help, type: gzip -h\n');
      return 1;
    }
    ctx.out(GZ + ctx.stdin);
    return 0;
  }
  let code = 0;
  for (const f of files) {
    const abs = sh.abs(f);
    const n = sh.fs.lookup(abs);
    if (!n) {
      ctx.err(`${name}: ${f}: No such file or directory\n`);
      code = 1;
      continue;
    }
    if (n.type === 'dir') {
      ctx.err(`${name}: ${f} is a directory -- ignored\n`);
      code = 2;
      continue;
    }
    const content = sh.fs.readFile(abs);
    if (d) {
      if (!f.endsWith('.gz') && !stdout) {
        ctx.err(`${name}: ${f}: unknown suffix -- ignored\n`);
        code = 2;
        continue;
      }
      const raw = gunz(content);
      if (raw === null) {
        ctx.err(`${name}: ${f}: not in gzip format\n`);
        code = 1;
        continue;
      }
      if (stdout) ctx.out(raw);
      else {
        sh.fs.writeFile(abs.slice(0, -3), raw);
        if (!keep) sh.fs.remove(abs);
      }
    } else {
      if (f.endsWith('.gz')) {
        ctx.err(`gzip: ${f} already has .gz suffix -- unchanged\n`);
        code = 2;
        continue;
      }
      if (stdout) ctx.out(GZ + content);
      else {
        if (sh.fs.lookup(abs + '.gz')) {
          ctx.err(`gzip: ${f}.gz already exists; not overwritten\n`);
          code = 2;
          continue;
        }
        sh.fs.writeFile(abs + '.gz', GZ + content);
        if (!keep) sh.fs.remove(abs);
      }
    }
  }
  return code;
}
def('gzip', (ctx) => gzipCmd(ctx, false, false));
def('gunzip', (ctx) => gzipCmd(ctx, true, false));
def('zcat', (ctx) => gzipCmd(ctx, true, true));

def('zip', (ctx) => {
  const { sh } = ctx;
  const r = ctx.args.some((a) => /^-[a-z]*r/.test(a));
  const [zipName, ...items] = ctx.args.filter((a) => !a.startsWith('-'));
  if (!zipName) {
    ctx.out('Copyright (c) 1990-2008 Info-ZIP - Type \'zip "-L"\' for software license.\nZip 3.0 (July 5th 2008). Usage:\nzip [-options] [-b path] [-t mmddyyyy] [-n suffixes] [zipfile list] [-xi list]\n');
    return 0;
  }
  const file = zipName.endsWith('.zip') ? zipName : zipName + '.zip';
  const members: Member[] = [];
  for (const it of items) {
    const n = sh.fs.lookup(sh.abs(it));
    if (!n) {
      ctx.err(`\tzip warning: name not matched: ${it}\n`);
      continue;
    }
    if (n.type === 'dir' && !r) members.push({ path: it.replace(/\/$/, '') + '/', dir: true, content: '', mode: n.mode });
    else collect(ctx, it, members);
  }
  if (!members.length) {
    ctx.err(`\nzip error: Nothing to do! (${file})\n`);
    return 12;
  }
  for (const m of members) ctx.out(`  adding: ${m.path} (${m.dir || m.content.length < 40 ? 'stored 0%' : `deflated ${Math.min(70, 20 + Math.floor(m.content.length / 40))}%`})\n`);
  sh.fs.writeFile(sh.abs(file), ZIP + JSON.stringify(members));
  return 0;
});

def('unzip', (ctx) => {
  const { sh } = ctx;
  const list = ctx.args.includes('-l');
  const dIdx = ctx.args.indexOf('-d');
  const dest = dIdx >= 0 ? sh.abs(ctx.args[dIdx + 1] ?? '.') : sh.cwd;
  const file = ctx.args.filter((a, i) => !a.startsWith('-') && (dIdx < 0 || i !== dIdx + 1))[0];
  if (!file) {
    ctx.out('UnZip 6.00 of 20 April 2009, by Debian. Original by Info-ZIP.\n\nUsage: unzip [-Z] [-opts[modifiers]] file[.zip] [list] [-x xlist] [-d exdir]\n');
    return 0;
  }
  const abs = sh.abs(file);
  const n = sh.fs.lookup(abs) ?? sh.fs.lookup(abs + '.zip');
  if (!n) {
    ctx.err(`unzip:  cannot find or open ${file}, ${file}.zip or ${file}.ZIP.\n`);
    return 9;
  }
  const content = n.content ?? '';
  if (!content.startsWith(ZIP)) {
    ctx.err(`Archive:  ${file}\n  End-of-central-directory signature not found.  Either this file is not\n  a zipfile, or it constitutes one disk of a multi-part archive.\n`);
    return 9;
  }
  const members: Member[] = JSON.parse(content.slice(ZIP.length));
  ctx.out(`Archive:  ${file}\n`);
  if (list) {
    ctx.out('  Length      Date    Time    Name\n---------  ---------- -----   ----\n');
    let total = 0;
    for (const m of members) {
      total += m.content.length;
      ctx.out(`${String(m.content.length).padStart(9)}  2026-12-09 12:00   ${m.path}\n`);
    }
    ctx.out(`---------                     -------\n${String(total).padStart(9)}                     ${members.length} file${members.length === 1 ? '' : 's'}\n`);
    return 0;
  }
  for (const m of members) ctx.out(m.dir ? `   creating: ${m.path}\n` : `  inflating: ${m.path}\n`);
  unpack(ctx, members, dest);
  return 0;
});
