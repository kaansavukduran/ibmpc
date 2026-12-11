import { describe, it, expect } from 'vitest';
import { FAMILIES, ALL_DISTROS, SHELLS_FOR, distroById, distroOfShell } from '../src/ui/distros';

describe('onboarding distributions', () => {
  it('each distribution has a path, a package command and both languages', () => {
    for (const d of ALL_DISTROS) {
      expect(['bash', 'fedora', 'arch', 'alpine']).toContain(d.track);
      expect(d.pkg).toMatch(/^[a-z]+$/);
      expect(d.note.tr.length > 20 && d.note.en.length > 20).toBe(true);
    }
    expect(new Set(ALL_DISTROS.map((d) => d.id)).size).toBe(ALL_DISTROS.length);
    expect(FAMILIES.length).toBeGreaterThan(2);
  });
  it('a distribution without its own path says so', () => {
    for (const d of ALL_DISTROS.filter((x) => !x.own)) expect(d.note.tr + d.note.en).toMatch(/Ubuntu|Debian|Fedora|Arch|yol yok|no .* path/);
    expect(ALL_DISTROS.filter((d) => d.own).map((d) => d.id).sort()).toEqual(['alpine', 'arch', 'fedora', 'ubuntu']);
  });
  it('a saved path finds its card again', () => {
    expect(distroOfShell('fedora')).toBe('fedora');
    expect(distroOfShell('fish')).toBe('ubuntu');
    expect(distroById('nope').id).toBe('ubuntu');
  });
  it('each computer offers only its own shells', () => {
    expect(SHELLS_FOR.macos.map((s) => s.id)).toEqual(['zsh']);
    expect(SHELLS_FOR.bsd.map((s) => s.id)).toEqual(['freebsd', 'tcsh', 'openbsd']);
    expect(SHELLS_FOR.windows.map((s) => s.id)).toEqual(['pwsh', 'winps', 'cmd', 'wsl', 'gitbash']);
  });
});
