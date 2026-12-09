import { describe, it, expect } from 'vitest';
import { createFs, addSampleFiles, createShell } from '../src/shell/setup';
import { Shell } from '../src/shell/shell';
import { testHost } from './helpers';

async function shell(os: 'linux' | 'macos') {
  const spec = { os, user: 'kaan' };
  const fs = createFs(spec);
  addSampleFiles(fs, spec);
  const sh = createShell(spec, testHost(), fs) as Shell;
  let out = '';
  sh.write = (s) => (out += s);
  return async (c: string) => {
    out = '';
    await sh.run(c);
    return out;
  };
}

describe('curl and wget', () => {
  it('curl gets, follows, saves and fails like curl', async () => {
    const run = await shell('linux');
    expect(await run('curl https://site.example/merhaba.txt')).toBe('Merhaba, terminal!\n');
    expect(await run('curl -I https://site.example/')).toMatch(/^HTTP\/2 200 \r\n[\s\S]*content-type: text\/html/);
    expect(await run('curl http://site.example/')).toContain('301 Moved Permanently');
    expect(await run('curl -L http://site.example/merhaba.txt')).toBe('Merhaba, terminal!\n');
    expect(await run('curl -o h.json https://site.example/hava.json; cat h.json')).toMatch(/% Total[\s\S]*"derece": 12/);
    expect(await run('curl -s https://site.example/hava.json | wc -l')).toBe('1\n');
    expect(await run('curl -f https://site.example/yok; echo $?')).toBe('curl: (22) The requested URL returned error: 404\n22\n');
    expect(await run('curl https://yok.example; echo $?')).toBe('curl: (6) Could not resolve host: yok.example\n6\n');
    expect(await run('curl -d "ad=kaan" https://site.example/post')).toBe('{"form":{"ad":"kaan"}}\n');
  });

  it('wget numbers an existing file and reports 404', async () => {
    const run = await shell('linux');
    expect(await run('wget https://site.example/dosya.txt')).toContain("Saving to: ‘dosya.txt’");
    expect(await run('wget https://site.example/dosya.txt')).toContain("‘dosya.txt.1’ saved [46/46]");
    expect(await run('wget -q https://site.example/yok; echo $?')).toBe('8\n');
    expect(await run('wget https://yok.example; echo $?')).toContain("wget: unable to resolve host address ‘yok.example’\n4\n");
  });

  it('macOS has curl but no wget', async () => {
    const run = await shell('macos');
    expect(await run('curl --version')).toMatch(/^curl 8\.7\.1 /);
    expect(await run('wget x')).toBe('zsh: command not found: wget\n');
  });
});
