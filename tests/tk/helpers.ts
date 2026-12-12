import { createShell, SystemSpec } from '../../src/apps/terminal/src/shell/setup';
import type { Host } from '../../src/apps/terminal/src/shell/shell';

export function testHost(): Host {
  return {
    readLine: async () => null,
    pager: async () => {},
    clear: () => {},
    cols: () => 80,
    rows: () => 24,
  };
}

export function makeShell(os: SystemSpec['os'] = 'linux') {
  const sh = createShell({ os, user: 'kaan' }, testHost());
  return sh;
}

/** run a line the way a script would (non-interactive output) */
export async function run(sh: ReturnType<typeof makeShell>, line: string) {
  let out = '';
  let err = '';
  const tree = (await import('../../src/apps/terminal/src/shell/parser')).parse(line);
  const code = await (sh as any).exec(tree, { stdin: '', out: (s: string) => (out += s), err: (s: string) => (err += s), isTTY: false, inTTY: false });
  return { out, err, code };
}
