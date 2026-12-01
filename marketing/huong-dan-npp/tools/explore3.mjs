// Khảo sát tương tác: mở route, bấm các chữ theo thứ tự, in chữ. Dùng: node explore3.mjs /route "chữ1" "chữ2"
import { chromium } from 'playwright';
const [route, ...taps] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'msedge' });
const ctx = await b.newContext({ storageState: process.env.TEMP + '/eh-guide/npp-state.json', viewport: { width: 1440, height: 810 }, deviceScaleFactor: 1, locale: 'vi-VN' });
const p = await ctx.newPage(); p.on('dialog', (d) => { console.log('DIALOG:', d.message().slice(0, 300)); d.accept(); });
await p.goto('http://localhost:3002' + route, { waitUntil: 'load' }); await p.waitForTimeout(3000);
const dump = async (t) => console.log('---', t, '\n' + (await p.locator('section.npp-content').innerText()).replace(/\n+/g, ' | ').slice(0, 2600));
await dump('mở ' + route);
let i = 0;
for (const t of taps) {
  try { await p.getByText(t, { exact: true }).filter({ visible: true }).first().click({ timeout: 4000 }); await p.waitForTimeout(1800); await dump('sau bấm ' + t); } catch (e) { console.log('KHÔNG BẤM ĐƯỢC', t); }
  await p.screenshot({ path: `../shots/_disc/x${++i}.png` });
}
await b.close();
