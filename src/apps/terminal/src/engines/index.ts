// The shells other than bash, zsh and sh load only when a path needs them (smaller first download).
// loadEngine() must finish before createShell() makes such a shell.
import type * as Win from './win';
import type * as Fish from './fish';
import type * as Nu from './nu';
import type * as Tcsh from './tcsh';
import type { SystemSpec } from '../shell/setup';

export const E: { win?: typeof Win; fish?: typeof Fish; nu?: typeof Nu; tcsh?: typeof Tcsh } = {};

export type EngineId = keyof typeof E;

export function engineFor(spec: Pick<SystemSpec, 'os' | 'unix'>): EngineId | null {
  if (spec.os === 'windows') return 'win';
  if (spec.unix === 'fish' || spec.unix === 'nu' || spec.unix === 'tcsh') return spec.unix;
  return null;
}

export async function loadEngine(spec: Pick<SystemSpec, 'os' | 'unix'>): Promise<void> {
  const id = engineFor(spec);
  if (!id || E[id]) return;
  if (id === 'win') E.win = await import('./win');
  else if (id === 'fish') E.fish = await import('./fish');
  else if (id === 'nu') E.nu = await import('./nu');
  else E.tcsh = await import('./tcsh');
}

/** the engine module; an error when it is not loaded yet */
export function need<K extends EngineId>(id: K): NonNullable<(typeof E)[K]> {
  const m = E[id];
  if (!m) throw new Error(`engine ${id} is not loaded`);
  return m as NonNullable<(typeof E)[K]>;
}
