// Accessibility check with axe-core (WCAG 2.2 AA and best practice) on the main screens.
// Usage: BASE=http://localhost:4173/ node tests/e2e/a11y.cjs
const { chromium } = require('playwright');
const axe = require('axe-core');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch();
  const page = await (await b.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  const audit = async (name) => {
    await page.addScriptTag({ content: axe.source });
    const r = await page.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }));
    console.log(`== ${name}: ${r.violations.length} violations`);
    for (const v of r.violations) console.log(`${v.impact} ${v.id}: ${v.help} (${v.nodes.length})\n   ${v.nodes.slice(0, 3).map((n) => n.target.join(' ') + ' | ' + (n.failureSummary || '').split('\n').slice(1, 2).join('')).join('\n   ')}`);
  };
  await page.goto(process.env.BASE || 'http://localhost:4173/');
  await sleep(500);
  await audit('onboarding 1');
  await page.getByRole('button', { name: 'Türkçe', exact:true }).click();
  await audit('onboarding 2');
  await page.getByRole('button', { name: /^Linux/ }).click();
  for (let i = 0; i < 3; i++) { await page.getByRole('button', { name: 'Devam' }).click(); await audit('onboarding ' + (3 + i)); }
  await page.locator('.ob-input').fill('kaan');
  await page.getByRole('button', { name: 'Öğrenmeye başla' }).click();
  await page.waitForFunction(() => window.__tk && window.__tk.runner);
  await sleep(800);
  await audit('lesson');
  await page.getByRole('button', { name: 'Yol haritası' }).click().catch(() => {});
  await sleep(400);
  await audit('roadmap');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Ayarlar' }).click().catch(() => {});
  await sleep(400);
  await audit('settings');
  await b.close();
})();
