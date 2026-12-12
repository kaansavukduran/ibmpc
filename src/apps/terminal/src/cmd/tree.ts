// tree.com: the same program in cmd and PowerShell.
// Layout checked against real Windows output (tests/win-parity/golden.json).
import type { VFS, VNode } from '../shell/vfs';
import { isHidden } from '../pwsh/paths';

export const VOLUME = { label: 'Windows', serial: '7A3E-1F2C' };

const byName = (a: VNode, b: VNode) => a.name.toLowerCase().localeCompare(b.name.toLowerCase());

/** lines of `tree [/f]` for an internal folder path; `shown` is the root as tree prints it */
export function treeLines(fs: VFS, root: string, shown: string, files: boolean): string[] {
  const out = [`Folder PATH listing for volume ${VOLUME.label}`, `Volume serial number is ${VOLUME.serial}`, shown];
  const walk = (path: string, prefix: string) => {
    const node = fs.lookup(path);
    if (!node || node.type !== 'dir') return;
    const kids = [...node.children!.values()].filter((k) => !isHidden(k.name)).sort(byName);
    const dirs = kids.filter((k) => k.type === 'dir');
    const plain = kids.filter((k) => k.type !== 'dir');
    const bar = dirs.length ? '│   ' : '    ';
    if (files && plain.length) {
      for (const f of plain) out.push(prefix + bar + f.name);
      out.push(prefix + bar);
    }
    dirs.forEach((d, i) => {
      const last = i === dirs.length - 1;
      out.push(`${prefix}${last ? '└───' : '├───'}${d.name}`);
      walk((path === '/' ? '' : path) + '/' + d.name, prefix + (last ? '    ' : '│   '));
    });
  };
  walk(root, '');
  if (out.length === 3) out.push('No subfolders exist ', '');
  return out;
}
