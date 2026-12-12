import type { T } from '../i18n';
import type { ExecRecord } from '../shell/shell';
import type { VFS } from '../shell/vfs';
import type { OsId, AnyShell } from '../shell/setup';

export interface CheckCtx {
  sh: AnyShell;
  last: ExecRecord | null;
  home: string;
  os: OsId;
  /** commands run in this step, oldest first */
  runs: ExecRecord[];
  keys: string[];
  exists(p: string): boolean;
  isDir(p: string): boolean;
  read(p: string): string | null;
  cwd: string;
}

export type Step =
  | { kind: 'explain'; text: T }
  | { kind: 'demo'; text: T; cmd: string }
  | { kind: 'type'; text: T; cmd: string; accept?: string[] }
  | { kind: 'task'; text: T; check: (c: CheckCtx) => boolean; hints: T[]; solution: string }
  | { kind: 'key'; text: T; key: string | string[]; label: string }
  | { kind: 'quiz'; text: T; options: T[]; answer: number; explain: T };

export interface Lesson {
  id: string;
  title: T;
  only?: OsId;
  setup?: (fs: VFS, home: string, os: OsId) => void;
  /** start directory relative to home ('' = home) */
  cwd?: string;
  /** a practice lesson: the hints of a task open only after some tries */
  challenge?: boolean;
  steps: Step[];
}

export interface Module {
  id: string;
  title: T;
  only?: OsId;
  lessons: Lesson[];
}
