// Plays every lesson of both paths in a real browser, with real key presses.
// Usage: npm run build && npx vite preview --port 4173 & node tests/e2e/lessons.cjs
const { chromium } = require('playwright');
const SP = process.env.SHOTS || require('os').tmpdir();
const BASE = process.env.BASE || 'http://localhost:4173/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// answer questions of a running command: a password (hidden), or yes for [Y/n] and [y/N]
async function answerReads(page) {
  // a command that is still running can ask later (dnf loads its repositories first): wait for it
  for (let i = 0, answered = 0; i < 60 && answered < 6; i++) {
    const st = await page.evaluate(() => {
      const s = window.__tk.session;
      return s.mode === 'read' ? { hidden: !!s.readState?.hidden, prompt: s.readState?.prompt ?? '' } : { running: s.mode === 'running' };
    });
    if (st.running) {
      await sleep(250);
      continue;
    }
    if (st.running === false) return;
    answered++;
    // ssh asks yes/no; ssh-keygen asks for a file name (Enter keeps the default)
    const answer = st.hidden ? 'pw' : /yes\/no/.test(st.prompt) ? 'yes' : /Enter file/.test(st.prompt) ? '' : 'y';
    if (answer) await page.keyboard.type(answer);
    await page.keyboard.press('Enter');
    await sleep(400);
  }
}
(async () => {
  const browser = await chromium.launch();
  const failures = [];
  const errors = [];
  const RUNS = (process.env.PATHS || 'linux,macos,windows,winps,cmd,sh,fish,nu,wsl,gitbash,arch,fedora,freebsd,tcsh,openbsd,alpine').split(',');
  for (const run of RUNS) {
    const os = run === 'winps' || run === 'cmd' ? 'windows' : run === 'sh' || run === 'fish' || run === 'nu' || run === 'wsl' || run === 'gitbash' || run === 'arch' || run === 'fedora' || run === 'freebsd' || run === 'tcsh' || run === 'openbsd' || run === 'alpine' ? 'linux' : run;
    const isCmd = run === 'cmd';
    const win = os === 'windows';
    // Windows Terminal (also with WSL) copies with Ctrl+C and pastes with Ctrl+V
    const winKeys = win || run === 'wsl';
    const ctx = await browser.newContext({ viewport: { width: 1400, height: 860 }, permissions: ['clipboard-read', 'clipboard-write'] });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(`${run}: ${e.message}`));
    page.on('console', (m) => m.type() === 'error' && errors.push(`${run} console: ${m.text()}`));
    await page.goto(BASE);
    // onboarding through the UI
    await page.getByRole('button', { name: 'Türkçe', exact:true }).click();
    await page.getByRole('button', { name: run === 'wsl' || run === 'gitbash' ? /^Windows/ : ['freebsd', 'tcsh', 'openbsd'].includes(run) ? /^BSD/ : os === 'linux' ? /^Linux/ : os === 'windows' ? /^Windows/ : /^macOS/ }).click();
    await page.getByRole('button', { name: 'Devam' }).click();
    if (run === 'winps') await page.getByRole('button', { name: /^Windows PowerShell 5\.1/ }).click();
    if (isCmd) await page.getByRole('button', { name: /^Komut İstemi/ }).click();
    if (run === 'sh') await page.getByRole('button', { name: /^sh \(POSIX/ }).click();
    if (run === 'fish') await page.getByRole('button', { name: /^fish/ }).click();
    if (run === 'nu') await page.getByRole('button', { name: /^Nushell/ }).click();
    if (run === 'wsl') await page.getByRole('button', { name: /^WSL/ }).click();
    if (run === 'gitbash') await page.getByRole('button', { name: /^Git Bash/ }).click();
    if (run === 'arch') await page.getByRole('button', { name: /^Arch Linux/ }).click();
    if (run === 'fedora') await page.getByRole('button', { name: /^Fedora/ }).click();
    if (run === 'freebsd') await page.getByRole('button', { name: /^FreeBSD \(sh\)/ }).click();
    if (run === 'tcsh') await page.getByRole('button', { name: /^tcsh/ }).click();
    if (run === 'openbsd') await page.getByRole('button', { name: /^OpenBSD/ }).click();
    if (run === 'alpine') await page.getByRole('button', { name: /^Alpine/ }).click();
    await page.getByRole('button', { name: 'Devam' }).click();
    await page.getByRole('button', { name: 'Devam' }).click();
    await page.locator('.ob-input').fill('kaan');
    await page.getByRole('button', { name: 'Öğrenmeye başla' }).click();
    await page.waitForFunction(() => window.__tk && window.__tk.runner);
    await sleep(500);
    await page.screenshot({ path: `${SP}/${run}-start.png` });
    const ids = await page.evaluate(() => window.__tk.modules.flatMap((m) => m.lessons.map((l) => l.id)));
    const mod = os === 'macos' ? 'Meta' : 'Control';
    for (const id of ids) {
      await page.evaluate((id) => window.__tk.openLesson(id), id);
      await sleep(150);
      for (let guard = 0; guard < 40; guard++) {
        const st = await page.evaluate(() => {
          const r = window.__tk.runner;
          return { finished: r.finished, idx: r.stepIdx, kind: r.step?.kind, done: r.stepDone, key: r.step?.key, cmd: r.step?.cmd ? r.cmd(r.step.cmd) : null, answer: r.step?.answer };
        });
        if (st.finished) break;
        const waitDone = async (ms = 6000) => {
          try {
            await page.waitForFunction((i) => window.__tk.runner.stepDone || window.__tk.runner.finished || window.__tk.runner.stepIdx !== i, st.idx, { timeout: ms });
            return true;
          } catch {
            return false;
          }
        };
        await page.locator('.xterm-helper-textarea').focus();
        if (st.kind === 'explain') {
        } else if (st.kind === 'quiz') {
          await page.evaluate((a) => window.__tk.runner.pick(a), st.answer);
        } else if (st.kind === 'demo') {
          await page.evaluate(() => window.__tk.runner.playDemo());
        } else if (st.kind === 'type') {
          // fish keeps a line with a syntax error on the command line: clear it first
          if (run === 'fish') { await page.keyboard.press('Control+e'); await page.keyboard.press('Control+u'); }
          await page.keyboard.type(st.cmd, { delay: 2 });
          await page.keyboard.press('Enter');
          await sleep(100);
          // sudo password prompt, package manager questions
          await answerReads(page);
        } else if (st.kind === 'task') {
          await page.evaluate(() => { window.__tk.runner.runSolution(); });
          await sleep(1500);
          await sleep(100);
          await answerReads(page);
        } else if (st.kind === 'key') {
          const k = Array.isArray(st.key) ? st.key[0] : st.key;
          const map = {
            tab: async () => { await page.keyboard.type(isCmd ? 'cd Doc' : win ? 'Get-Chi' : 'cd D'); await page.keyboard.press('Tab'); if (!win) await page.keyboard.press('Tab'); },
            'shift-tab': async () => { await page.keyboard.press('Escape'); await page.keyboard.type('dir D'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Shift+Tab'); },
            escape: async () => { await page.keyboard.type(isCmd ? 'dir' : 'Get-Date'); await page.keyboard.press('Escape'); },
            'right-click': () => page.locator('.term-host').click({ button: 'right' }),
            up: () => page.keyboard.press('ArrowUp'),
            right: async () => { await page.keyboard.type('ec'); await page.keyboard.press('ArrowRight'); },
            'tmux c': async () => { await page.keyboard.press('Control+b'); await page.keyboard.press('c'); },
            'tmux n': async () => { await page.keyboard.press('Control+b'); await page.keyboard.press('n'); },
            'tmux d': async () => { await page.keyboard.press('Control+b'); await page.keyboard.press('d'); },
            'tmux %': async () => { await page.keyboard.press('Control+b'); await page.keyboard.press('%'); },
            'tmux "': async () => { await page.keyboard.press('Control+b'); await page.keyboard.press('"'); },
            'tmux o': async () => { await page.keyboard.press('Control+b'); await page.keyboard.press('o'); },
            'tmux z': async () => { await page.keyboard.press('Control+b'); await page.keyboard.press('z'); },
            'tmux x': async () => { await page.keyboard.press('Control+b'); await page.keyboard.press('x'); await sleep(100); await page.keyboard.press('y'); },
            'screen c': async () => { await page.keyboard.press('Control+a'); await page.keyboard.press('c'); },
            'screen n': async () => { await page.keyboard.press('Control+a'); await page.keyboard.press('n'); },
            'screen d': async () => { await page.keyboard.press('Control+a'); await page.keyboard.press('d'); },
            'zellij pane r': async () => { await page.keyboard.press('Control+p'); await page.keyboard.press('r'); },
            'zellij tab n': async () => { await page.keyboard.press('Control+t'); await page.keyboard.press('n'); },
            'zellij session d': async () => { await page.keyboard.press('Control+o'); await page.keyboard.press('d'); },
            'zellij quit': () => page.keyboard.press('Control+q'),
            'vt 3': () => page.keyboard.press('Control+Alt+F3'),
            'vt 2': () => page.keyboard.press('Control+Alt+F2'),
            'login tty3': async () => { await page.keyboard.type('kaan'); await page.keyboard.press('Enter'); await sleep(200); await page.keyboard.type('pw'); await page.keyboard.press('Enter'); },
            'ctrl-z': async () => { await page.keyboard.type('sleep 100'); await page.keyboard.press('Enter'); await sleep(300); await page.keyboard.press('Control+z'); },
            'ctrl-c': () => page.keyboard.press('Control+c'),
            'ctrl-d': () => page.keyboard.press('Control+d'),
            'ctrl-l': () => page.keyboard.press('Control+l'),
            'ctrl-u': async () => { await page.keyboard.type('abc'); await page.keyboard.press('Control+u'); },
            'ctrl-a': async () => { await page.keyboard.type('echo abc'); await page.keyboard.press('Control+a'); },
            'ctrl-r': () => page.keyboard.press('Control+r'),
            'pager-quit': () => page.keyboard.press('q'),
            'pager-next': () => page.keyboard.press(' '),
            'editor-exit': () => page.keyboard.press('Control+x'),
            'vim-insert': async () => { await page.keyboard.press('i'); await page.keyboard.type('Merhaba'); },
            'vim-esc': () => page.keyboard.press('Escape'),
            'vim :wq': async () => { await page.keyboard.type(':wq'); await page.keyboard.press('Enter'); },
            'vim :q!': async () => { await page.keyboard.type(':q!'); await page.keyboard.press('Enter'); },
            'vim-dd': () => page.keyboard.type('jdd'),
            'vim-undo': () => page.keyboard.press('u'),
            'editor-save': async () => { await page.keyboard.type('ekmek'); await page.keyboard.press('Control+o'); await page.keyboard.press('Enter'); },
            copy: async () => { await page.evaluate(() => window.__tk.session.term.selectAll()); await page.keyboard.press(os === 'macos' ? 'Meta+c' : winKeys ? 'Control+c' : 'Control+Shift+C'); },
            paste: async () => { await page.keyboard.type('echo '); await page.keyboard.press(os === 'macos' ? 'Meta+v' : winKeys ? 'Control+v' : 'Control+Shift+V'); },
          };
          if (map[k]) await map[k](); else failures.push(`${run} ${id} step ${st.idx}: no key driver for ${k}`);
        }
        const ok = await waitDone(st.kind === 'demo' ? 12000 : 5000);
        if (!ok) {
          const tail = await page.evaluate(() => {
            const b = window.__tk.session.term.buffer.active;
            const out = [];
            for (let i = Math.max(0, b.cursorY + b.baseY - 6); i <= b.cursorY + b.baseY; i++) out.push(b.getLine(i)?.translateToString(true));
            return out.join('\n');
          });
          failures.push(`${run} ${id} step ${st.idx} (${st.kind} ${st.cmd ?? st.key ?? ''}):\n${tail}`);
          await page.screenshot({ path: `${SP}/fail-${run}-${id}-${st.idx}.png` });
          await page.evaluate(() => window.__tk.runner.skip());
        } else {
          await page.evaluate((i) => { const r = window.__tk.runner; if (!r.finished && r.stepIdx === i) r.next(); }, st.idx);
        }
        // leave pager/editor/exited states only when the next step does not use them
        const nextKind = await page.evaluate(() => { const r = window.__tk.runner; return r.finished ? null : r.step.kind; });
        const mode = await page.evaluate(() => window.__tk.session.mode);
        if (nextKind !== 'key' && mode === 'pager') await page.keyboard.press('q');
        if (nextKind !== 'key' && nextKind !== 'explain' && mode === 'editor' && (await page.evaluate(() => window.__tk.session.editorKind)) === 'vim') { await page.keyboard.press('Escape'); await page.keyboard.type(':q!'); await page.keyboard.press('Enter'); await sleep(50); }
        else if (nextKind !== 'key' && nextKind !== 'explain' && mode === 'editor') { await page.keyboard.press('Control+x'); await sleep(50); if ((await page.evaluate(() => window.__tk.session.mode)) === 'editor') await page.keyboard.press('n'); }
        if (mode === 'exited') await page.keyboard.press('Enter');
        if (mode === 'running') { await page.keyboard.press('Control+c'); }
        if (mode === 'search') { await page.keyboard.press('Escape'); }
        if (mode === 'prompt' && st.kind === 'key') {
          if (win) await page.keyboard.press('Escape');
          else { await page.keyboard.press('Control+e'); await page.keyboard.press('Control+u'); }
        }
        await sleep(30);
      }
    }
    await page.evaluate(() => window.__tk.openLesson(window.__tk.modules[1].lessons[0].id));
    await sleep(400);
    await page.screenshot({ path: `${SP}/${run}-lesson.png` });
    await ctx.close();
  }
  console.log('FAILURES', failures.length);
  for (const f of failures) console.log('---\n' + f);
  console.log('ERRORS', errors.length);
  for (const e of [...new Set(errors)]) console.log(e);
  await browser.close();
})();
