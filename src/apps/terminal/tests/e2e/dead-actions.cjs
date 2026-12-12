// Novice tester: clicks each panel button, types right and wrong input at every lesson step,
// and lists each action after which nothing on the page changed (a dead action).
// Usage: RUN=linux|windows|cmd|fish|nu N=40 [MOB=1] BASE=http://localhost:4173/ node tests/e2e/dead-actions.cjs
// novice monkey: every action must change something visible
const { chromium, devices } = require('playwright');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const RUN = process.env.RUN || 'linux';
(async () => {
  const b = await chromium.launch();
  const page = await (await b.newContext(process.env.MOB ? { ...devices['iPhone 13'] } : { viewport: { width: 1280, height: 800 } })).newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(process.env.BASE);
  await page.getByRole('button', { name: 'Türkçe', exact:true }).click();
  await page.getByRole('button', { name: RUN === 'linux' || RUN === 'fish' || RUN === 'nu' ? /^Linux/ : /^Windows/ }).click();
  await page.getByRole('button', { name: 'Devam' }).click();
  if (RUN === 'cmd') await page.getByRole('button', { name: /^Komut İstemi/ }).click();
  if (RUN === 'fish') await page.getByRole('button', { name: /^fish/ }).click();
  if (RUN === 'nu') await page.getByRole('button', { name: /^Nushell/ }).click();
  await page.getByRole('button', { name: 'Devam' }).click();
  await page.getByRole('button', { name: 'Devam' }).click();
  await page.locator('.ob-input').fill('kaan');
  await page.getByRole('button', { name: 'Öğrenmeye başla' }).click();
  await page.waitForFunction(() => window.__tk && window.__tk.runner);
  await sleep(500);
  const snap = () => page.evaluate(() => {
    const s = window.__tk.session; const buf = s.term.buffer.active; let txt = '';
    for (let i = 0; i < buf.length; i++) txt += buf.getLine(i)?.translateToString(true) + '\n';
    const vis = (q) => [...document.querySelectorAll(q)].filter((e) => e.offsetParent || getComputedStyle(e).position === 'fixed').map((e) => e.innerText).join('|');
    return JSON.stringify([document.querySelector('.panel')?.innerHTML, txt, buf.cursorX, vis('.toast'), vis('.modal'), document.querySelector('.drawer')?.className, vis('.drawer'), vis('.peek'), scrollY]);
  });
  const dead = [];
  const tried = [];
  const tryIt = async (label, fn) => {
    tried.push(label);
    const a = await snap();
    try { await fn(); } catch (e) { dead.push(label + ' BLOCKED ' + e.message.split('\n')[0]); }
    await sleep(700); const z = await snap();
    if (a === z) dead.push(label);
    await page.keyboard.press('Escape'); await sleep(100);
  };
  const ctx = () => page.evaluate(() => { const r = window.__tk.runner; return r ? `${r.lesson.id}#${r.stepIdx}:${r.step?.kind}${r.stepDone ? '+' : ''}${r.finished ? 'END' : ''}` : 'none'; });
  const ids = (await page.evaluate(() => window.__tk.modules.flatMap((m) => m.lessons.map((l) => l.id)))).slice(0, Number(process.env.N || 5));
  for (const id of ids) {
    await page.evaluate((id) => window.__tk.openLesson(id), id); await sleep(300);
    for (let g = 0; g < 30; g++) {
      const c = await ctx(); if (c.includes('END')) break;
      const kind = c.split(':')[1].replace('+', '');
      // 1. novice clicks every visible enabled-or-not button in the panel except navigation
      const btns = await page.locator('.panel button:visible').all();
      for (const bt of btns) {
        const name = (await bt.innerText()).trim();
        if (/Dersi baştan|sıfırla|Geç|Geri|^[A-D]\n/.test(name) || !name) continue;
        if (await bt.isDisabled() || (await bt.getAttribute('aria-disabled')) === 'true') { await tryIt(`${c} click-disabled "${name}"`, () => bt.click({ force: true, timeout: 2000 })); continue; }
        if (/Oynat|Göster|Çözüm|İpucu|Çalıştır|Devam/.test(name)) continue;
        await tryIt(`${c} click "${name}"`, () => bt.click({ timeout: 2000 }));
      }
      // 2. novice types a letter into the terminal
      await page.locator('.term-host').click();
      await tryIt(`${c} type-letter`, () => page.keyboard.type('q'));
      await page.keyboard.press('Backspace');
      // 3. wrong command
      if (kind === 'task' || kind === 'type') await tryIt(`${c} wrong-enter`, async () => { await page.keyboard.type('qqq'); await page.keyboard.press('Enter'); });
      // advance by the real way
      await page.evaluate(async () => { const r = window.__tk.runner; if (!r.stepDone) { if (r.step.kind === 'quiz') r.pick(r.step.answer); else r.skip(); } });
      await sleep(250);
      // type during a demo
      const st = await ctx();
      if (st.includes(':demo') && !st.includes('+')) {
        await page.getByRole('button', { name: 'Oynat' }).click().catch(() => {}); await sleep(150);
        await page.locator('.term-host').click();
        await tryIt(`${st} type-during-demo`, () => page.keyboard.type('z'));
        await page.waitForFunction(() => window.__tk.runner.stepDone, null, { timeout: 15000 }).catch(() => {});
      }
      await page.evaluate(() => window.__tk.runner.next()); await sleep(250);
    }
  }
  console.log('tried', tried.length, tried.filter((x) => x.includes('disabled') || x.includes('demo')).slice(0, 8));
  console.log(RUN, 'DEAD', dead.length); for (const d of dead) console.log(' ', d);
  console.log('errors', errs.length ? errs : 0);
  await b.close();
})();
