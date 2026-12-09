// PowerShell values: objects, files, processes, and the default formatting
// (Out-Default) that turns them into the text a real console shows.
import type { VNode } from '../shell/vfs';
import type { Stmt } from './parse';

export type PsFlavor = '7' | '5';

/** A generic object with ordered properties ([pscustomobject]). */
export class PSObj {
  props = new Map<string, unknown>();
  constructor(
    public typeName = 'System.Management.Automation.PSCustomObject',
    init?: Record<string, unknown>,
  ) {
    if (init) for (const [k, v] of Object.entries(init)) this.props.set(k, v);
  }
  get(name: string): unknown {
    for (const [k, v] of this.props) if (k.toLowerCase() === name.toLowerCase()) return v;
    return undefined;
  }
  has(name: string) {
    for (const k of this.props.keys()) if (k.toLowerCase() === name.toLowerCase()) return true;
    return false;
  }
  set(name: string, v: unknown) {
    for (const k of this.props.keys())
      if (k.toLowerCase() === name.toLowerCase()) {
        this.props.set(k, v);
        return;
      }
    this.props.set(name, v);
  }
}

export class Hashtable {
  map = new Map<string, unknown>();
  keyOf(k: string) {
    for (const kk of this.map.keys()) if (kk.toLowerCase() === k.toLowerCase()) return kk;
    return k;
  }
  get(k: string) {
    return this.map.get(this.keyOf(k));
  }
  set(k: string, v: unknown) {
    this.map.set(this.keyOf(k), v);
  }
}

export class ScriptBlock {
  constructor(
    public body: Stmt[],
    public src: string,
    public params: string[] = [],
  ) {}
  toString() {
    return this.src;
  }
}

/** File or directory, like System.IO.FileInfo / DirectoryInfo */
export class FileItem {
  constructor(
    public node: VNode,
    /** internal path (/Users/kaan/a.txt) */
    public path: string,
    public win: string,
    public readOnlyFolder = false,
    public hidden = false,
  ) {}
  get isDir() {
    return this.node.type === 'dir';
  }
  get typeName() {
    return this.isDir ? 'System.IO.DirectoryInfo' : 'System.IO.FileInfo';
  }
  get Name() {
    return this.node.name;
  }
  get FullName() {
    return this.win;
  }
  get Length() {
    return this.isDir ? undefined : new TextEncoder().encode(this.node.content ?? '').length;
  }
  get Extension() {
    const i = this.node.name.lastIndexOf('.');
    return i > 0 ? this.node.name.slice(i) : '';
  }
  get BaseName() {
    return this.isDir ? this.node.name : this.node.name.slice(0, this.node.name.length - this.Extension.length);
  }
  get LastWriteTime() {
    return new Date(this.node.mtime);
  }
  get CreationTime() {
    return new Date(this.node.mtime);
  }
  get PSIsContainer() {
    return this.isDir;
  }
  get DirectoryName() {
    return this.win.slice(0, this.win.lastIndexOf('\\')) || 'C:\\';
  }
  get Attributes() {
    const a: string[] = [];
    if (this.readOnlyFolder) a.push('ReadOnly');
    if (this.hidden) a.push('Hidden');
    a.push(this.isDir ? 'Directory' : 'Archive');
    return a.join(', ');
  }
  mode(flavor: PsFlavor) {
    const d = this.isDir ? 'd' : '-';
    const a = this.isDir ? '-' : 'a';
    const r = this.readOnlyFolder ? 'r' : '-';
    const h = this.hidden ? 'h' : '-';
    return flavor === '7' ? `${d}${a}${r}${h}-` : `${d}${a}${r}${h}--`;
  }
  static PROPS = ['Name', 'FullName', 'Length', 'Extension', 'BaseName', 'LastWriteTime', 'CreationTime', 'PSIsContainer', 'DirectoryName', 'Attributes', 'Mode'];
}

export class ProcessItem {
  typeName = 'System.Diagnostics.Process';
  constructor(
    public Id: number,
    public ProcessName: string,
    public CPU: number,
    public WS: number,
    public PM: number,
    public NPM: number,
    public SI = 1,
  ) {}
  get Name() {
    return this.ProcessName;
  }
  static PROPS = ['Name', 'Id', 'ProcessName', 'CPU', 'WS', 'PM', 'NPM', 'SI'];
}

/** text produced by Format-Table / Format-List; written as-is */
export class FormatText {
  constructor(public text: string) {}
}

export function typeNameOf(v: unknown): string {
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'string') return 'System.String';
  if (typeof v === 'number') return Number.isInteger(v) && Math.abs(v) < 2 ** 31 ? 'System.Int32' : 'System.Double';
  if (typeof v === 'boolean') return 'System.Boolean';
  if (v instanceof Date) return 'System.DateTime';
  if (Array.isArray(v)) return 'System.Object[]';
  if (v instanceof Hashtable) return 'System.Collections.Hashtable';
  if (v instanceof ScriptBlock) return 'System.Management.Automation.ScriptBlock';
  if (v instanceof PSObj || v instanceof FileItem || v instanceof ProcessItem) return v.typeName;
  return 'System.Object';
}

/** property lookup on any value, case-insensitive */
export function getProp(v: unknown, name: string, flavor: PsFlavor = '7'): unknown {
  if (v === null || v === undefined) return undefined;
  const n = name.toLowerCase();
  if (v instanceof PSObj) return v.get(name);
  if (v instanceof Hashtable) {
    if (n === 'count') return v.map.size;
    if (n === 'keys') return [...v.map.keys()];
    if (n === 'values') return [...v.map.values()];
    return v.get(name);
  }
  if (v instanceof FileItem) {
    if (n === 'mode') return v.mode(flavor);
    if (n === 'directory' || n === 'parent') return v.DirectoryName;
    const p = FileItem.PROPS.find((x) => x.toLowerCase() === n);
    return p ? (v as any)[p] : undefined;
  }
  if (v instanceof ProcessItem) {
    const p = ProcessItem.PROPS.find((x) => x.toLowerCase() === n);
    return p ? (v as any)[p] : undefined;
  }
  if (typeof v === 'string') {
    if (n === 'length') return [...v].length;
    return undefined;
  }
  if (Array.isArray(v)) {
    if (n === 'count' || n === 'length') return v.length;
    // member enumeration: (ls).Name
    return v.map((x) => getProp(x, name, flavor)).filter((x) => x !== undefined);
  }
  if (v instanceof Date) {
    const map: Record<string, unknown> = {
      year: v.getFullYear(),
      month: v.getMonth() + 1,
      day: v.getDate(),
      hour: v.getHours(),
      minute: v.getMinutes(),
      second: v.getSeconds(),
      dayofweek: DAYS[v.getDay()],
      dayofyear: Math.floor((v.getTime() - new Date(v.getFullYear(), 0, 0).getTime()) / 864e5),
      date: new Date(v.getFullYear(), v.getMonth(), v.getDate()),
    };
    return map[n];
  }
  if (typeof v === 'number' || typeof v === 'boolean') return undefined;
  return undefined;
}

export function propNames(v: unknown): string[] {
  if (v instanceof PSObj) return [...v.props.keys()];
  if (v instanceof Hashtable) return ['Name', 'Value'];
  if (v instanceof FileItem) return v.isDir ? ['Name', 'FullName', 'Parent', 'Exists', 'Root', 'Extension', 'CreationTime', 'LastWriteTime', 'Attributes', 'Mode', 'BaseName'] : FileItem.PROPS;
  if (v instanceof ProcessItem) return ProcessItem.PROPS;
  if (v instanceof Date) return ['DateTime', 'Date', 'Day', 'DayOfWeek', 'DayOfYear', 'Hour', 'Minute', 'Month', 'Second', 'Year'];
  if (typeof v === 'string') return ['Length'];
  return [];
}

// ------------------------------------------------------------ text conversion
export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const pad2 = (n: number) => String(n).padStart(2, '0');
function h12(d: Date) {
  const h = d.getHours() % 12 || 12;
  return { h, ap: d.getHours() < 12 ? 'AM' : 'PM' };
}
/** en-US short date and time: 12/9/2026 9:41 AM */
export function shortDate(d: Date) {
  return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;
}
export function shortTime(d: Date) {
  const { h, ap } = h12(d);
  return `${h}:${pad2(d.getMinutes())} ${ap}`;
}
export function longDate(d: Date) {
  const { h, ap } = h12(d);
  return `${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()} ${h}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())} ${ap}`;
}
/** [datetime] to string: 12/9/2026 9:41:12 AM */
export function dateString(d: Date) {
  const { h, ap } = h12(d);
  return `${shortDate(d)} ${h}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())} ${ap}`;
}

/** .NET custom date format (subset) */
export function netDate(d: Date, f: string): string {
  const std: Record<string, string> = { d: shortDate(d), D: `${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`, t: shortTime(d), T: dateString(d).split(' ').slice(1).join(' '), g: `${shortDate(d)} ${shortTime(d)}`, G: dateString(d), F: longDate(d) };
  if (f in std) return std[f];
  return f.replace(/yyyy|yy|MMMM|MMM|MM|M|dddd|ddd|dd|d|HH|H|hh|h|mm|m|ss|s|tt|"[^"]*"|'[^']*'/g, (t) => {
    switch (t) {
      case 'yyyy': return String(d.getFullYear());
      case 'yy': return pad2(d.getFullYear() % 100);
      case 'MMMM': return MONTHS[d.getMonth()];
      case 'MMM': return MONTHS[d.getMonth()].slice(0, 3);
      case 'MM': return pad2(d.getMonth() + 1);
      case 'M': return String(d.getMonth() + 1);
      case 'dddd': return DAYS[d.getDay()];
      case 'ddd': return DAYS[d.getDay()].slice(0, 3);
      case 'dd': return pad2(d.getDate());
      case 'd': return String(d.getDate());
      case 'HH': return pad2(d.getHours());
      case 'H': return String(d.getHours());
      case 'hh': return pad2(h12(d).h);
      case 'h': return String(h12(d).h);
      case 'mm': return pad2(d.getMinutes());
      case 'm': return String(d.getMinutes());
      case 'ss': return pad2(d.getSeconds());
      case 's': return String(d.getSeconds());
      case 'tt': return h12(d).ap;
      default: return t.slice(1, -1);
    }
  });
}

export function numStr(n: number): string {
  if (Number.isInteger(n)) return String(n);
  // .NET prints up to 15 significant digits
  return String(Number(n.toPrecision(15)));
}

/** how a value is shown as a string ("$x", Write-Host, -join) */
export function str(v: unknown): string {
  if (v === null || v === undefined) return '';
  if (typeof v === 'string') return v;
  if (typeof v === 'number') return numStr(v);
  if (typeof v === 'boolean') return v ? 'True' : 'False';
  if (v instanceof Date) return dateString(v);
  if (Array.isArray(v)) return v.map(str).join(' ');
  if (v instanceof FileItem) return v.win;
  if (v instanceof ProcessItem) return `System.Diagnostics.Process (${v.ProcessName})`;
  if (v instanceof Hashtable) return 'System.Collections.Hashtable';
  if (v instanceof ScriptBlock) return v.src;
  if (v instanceof PSObj) {
    if (v.typeName !== 'System.Management.Automation.PSCustomObject' && v.has('__str')) return String(v.get('__str'));
    return '@{' + [...v.props].filter(([k]) => !k.startsWith('__')).map(([k, x]) => `${k}=${str(x)}`).join('; ') + '}';
  }
  if (v instanceof FormatText) return v.text;
  return String(v);
}

// ------------------------------------------------------------ Out-Default
interface Col {
  h: string;
  get: (o: unknown) => string;
  right?: boolean;
  w?: number;
}

function table(rows: unknown[], cols: Col[], width: number, last = true): string {
  const cells = rows.map((r) => cols.map((c) => c.get(r)));
  const ws = cols.map((c, i) => c.w ?? Math.max(c.h.length, ...cells.map((r) => r[i].length)));
  // the last column takes the rest of the width
  const fmt = (vals: string[], header = false) =>
    vals
      .map((v, i) => {
        const w = ws[i];
        const isLast = i === vals.length - 1;
        if (isLast && last && !cols[i].right) return v.length > width ? v : v;
        if (v.length > w) v = v.slice(0, Math.max(0, w - 1)) + '…';
        return cols[i].right && !header ? v.padStart(w) : cols[i].right ? v.padStart(w) : v.padEnd(w);
      })
      .join(' ')
      .replace(/\s+$/, '');
  const out = [fmt(cols.map((c) => c.h), true), fmt(cols.map((c) => '-'.repeat(c.h.length)), true), ...cells.map((r) => fmt(r))];
  return out.join('\n') + '\n';
}

function listView(objs: unknown[], names: (o: unknown) => string[], flavor: PsFlavor): string {
  // Windows PowerShell 5.1 writes one more empty line before a list
  let out = flavor === '5' ? '\n' : '';
  for (const o of objs) {
    const ns = names(o);
    const w = Math.max(...ns.map((n) => n.length));
    out += '\n' + ns.map((n) => `${n.padEnd(w)} : ${cellStr(getProp(o, n, flavor))}`).join('\n') + '\n';
  }
  return out + '\n';
}

function cellStr(v: unknown): string {
  if (v === null || v === undefined) return '';
  if (Array.isArray(v)) return '{' + v.map(str).join(', ') + '}';
  if (v instanceof FileItem) return v.Name;
  return str(v);
}

/** a stable shape key, so consecutive objects of one kind share one table */
function shapeOf(v: unknown): string {
  if (v instanceof FileItem) return 'file';
  if (v instanceof ProcessItem) return 'proc';
  // Out-Default keeps one table for objects with the same properties (Select-Object output of files and folders)
  if (v instanceof PSObj) return (v.typeName.startsWith('Selected.') ? 'selected' : v.typeName) + ':' + [...v.props.keys()].join(',');
  if (v instanceof Hashtable) return 'hash';
  if (v instanceof Date) return 'date';
  if (v instanceof FormatText) return 'fmt';
  return 'scalar';
}

export function formatAll(values: unknown[], flavor: PsFlavor, width: number): string {
  const flat: unknown[] = [];
  const add = (v: unknown) => {
    if (Array.isArray(v)) v.forEach(add);
    else if (v !== null && v !== undefined) flat.push(v);
  };
  values.forEach(add);
  let out = '';
  let i = 0;
  while (i < flat.length) {
    const shape = shapeOf(flat[i]);
    let j = i;
    while (j < flat.length && shapeOf(flat[j]) === shape) j++;
    out += formatGroup(flat.slice(i, j), shape, flavor, width);
    i = j;
  }
  return out;
}

function formatGroup(g: unknown[], shape: string, flavor: PsFlavor, width: number): string {
  switch (shape) {
    case 'scalar':
      return g.map((v) => str(v) + '\n').join('');
    case 'fmt':
      return g.map((v) => (v as FormatText).text).join('');
    case 'date':
      return g.map((d) => `\n${longDate(d as Date)}\n\n`).join('');
    case 'file':
      return fileTable(g as FileItem[], flavor);
    case 'proc':
      return '\n' + procTable(g as ProcessItem[]) + '\n';
    case 'hash': {
      const rows: [string, unknown][] = [];
      for (const h of g as Hashtable[]) for (const kv of h.map) rows.push(kv);
      return '\n' + table(rows, [{ h: 'Name', w: 30, get: (r) => (r as [string, unknown])[0] }, { h: 'Value', get: (r) => cellStr((r as [string, unknown])[1]) }], width) + '\n';
    }
    default: {
      const o = g[0] as PSObj;
      if (o.has('__match')) return '\n' + g.map((x) => str(x) + '\n').join('') + '\n';
      const names = [...o.props.keys()].filter((k) => !k.startsWith('__'));
      if (o.has('__view') && o.get('__view') === 'list') return listView(g, (x) => [...(x as PSObj).props.keys()].filter((k) => !k.startsWith('__')), flavor);
      if (names.length > 4 && !o.has('__table')) return listView(g, () => names, flavor);
      const fixed = o.has('__widths') ? (o.get('__widths') as number[]) : [];
      const cols: Col[] = names.filter((n) => n !== '__widths').map((n, i) => ({ h: n, w: fixed[i], get: (r) => cellStr((r as PSObj).get(n)), right: typeof o.get(n) === 'number' }));
      return '\n' + table(g, cols, width) + '\n';
    }
  }
}

export function fileTable(items: FileItem[], flavor: PsFlavor): string {
  let out = '';
  let dir: string | null = null;
  for (const it of items) {
    if (it.DirectoryName !== dir) {
      if (dir !== null) out += '\n';
      dir = it.DirectoryName;
      out += flavor === '7' ? `\n    Directory: ${dir}\n\n` : `\n\n    Directory: ${dir}\n\n\n`;
      out += 'Mode                 LastWriteTime         Length Name\n';
      out += '----                 -------------         ------ ----\n';
    }
    const d = it.LastWriteTime;
    // checked against real output: the date-time column ends under "LastWriteTime" (column 34)
    const when = `${shortDate(d)} ${shortTime(d).padStart(flavor === '7' ? 8 : 9)}`;
    const len = it.isDir ? '' : String(it.Length);
    const mode = it.mode(flavor);
    out += `${mode}${when.padStart(34 - mode.length)} ${len.padStart(14)} ${it.Name}\n`;
  }
  return out + '\n';
}

function procTable(ps: ProcessItem[]): string {
  let out = ' NPM(K)    PM(M)      WS(M)     CPU(s)      Id  SI ProcessName\n';
  out += ' ------    -----      -----     ------      --  -- -----------\n';
  for (const p of ps) {
    out += `${String(p.NPM).padStart(7)} ${p.PM.toFixed(2).padStart(8)} ${p.WS.toFixed(2).padStart(10)} ${p.CPU.toFixed(2).padStart(10)} ${String(p.Id).padStart(7)} ${String(p.SI).padStart(3)} ${p.ProcessName}\n`;
  }
  return out;
}

/** Format-Table with chosen properties */
export function formatTable(objs: unknown[], props: string[] | null, flavor: PsFlavor, width: number): string {
  if (!objs.length) return '';
  if (!props) {
    if (objs[0] instanceof FileItem) return fileTable(objs as FileItem[], flavor);
    props = objs[0] instanceof ProcessItem ? ['Id', 'ProcessName', 'CPU'] : propNames(objs[0]).filter((k) => !k.startsWith('__'));
  }
  const cols: Col[] = props.map((n) => ({ h: n, get: (r) => cellStr(getProp(r, n, flavor)), right: typeof getProp(objs[0], n, flavor) === 'number' }));
  return '\n' + table(objs, cols, width) + '\n';
}

export function formatList(objs: unknown[], props: string[] | null, flavor: PsFlavor): string {
  return listView(objs, (o) => props ?? (o instanceof FileItem ? (o.isDir ? ['Name', 'CreationTime', 'LastWriteTime', 'LastAccessTime', 'Mode'] : ['Name', 'Length', 'CreationTime', 'LastWriteTime', 'LastAccessTime', 'Mode']) : propNames(o).filter((k) => !k.startsWith('__'))), flavor).replace(/^\n/, '\n') ;
}
