import { chromium } from 'playwright';
const route = process.argv[2]; const steps = JSON.parse(process.argv[3] || '[]');
const b = await chromium.launch({ channel: 'msedge' });
const ctx = await b.newContext({ storageState: process.env.TEMP + '/eh-guide/npp-state.json', viewport: { width: 1440, height: 810 }, deviceScaleFactor: 1, locale: 'vi-VN' });
const p = await ctx.newPage(); p.on('dialog', (d) => { console.log('DIALOG:', d.message().slice(0, 300)); d.accept(); });
await p.goto('http://localhost:3002' + route, { waitUntil: 'load' }); await p.waitForTimeout(3000);
const dump = async (t) => console.log('---', t, '\n' + (await p.locator('section.npp-content').innerText()).replace(/\n+/g, ' | ').slice(0, 2200));
let i = 0;
for (const s of steps) {
  try {
    if (s.fill) { await p.locator(s.at || 'input').nth(s.nth || 0).fill(s.fill); }
    else if (s.click) await p.getByText(s.click, { exact: s.exact ?? true }).filter({ visible: true }).nth(s.nth || 0).click({ timeout: 4000 });
    else if (s.wait) await p.waitForTimeout(s.wait);
    await p.waitForTimeout(1500);
  } catch (e) { console.log('LỖI bước', JSON.stringify(s), String(e).slice(0, 100)); }
  if (s.dump) await dump(JSON.stringify(s));
  if (s.shot) await p.screenshot({ path: `../shots/_disc/${s.shot}.png` });
}
await b.close();
