import { chromium } from 'playwright';
const route = process.argv[2]; const js = process.argv[3] || '';
const b = await chromium.launch({ channel: 'msedge' });
const ctx = await b.newContext({ storageState: process.env.TEMP + '/eh-guide/npp-state.json', viewport: { width: 1440, height: 810 }, deviceScaleFactor: 1, locale: 'vi-VN' });
const p = await ctx.newPage(); p.on('dialog', (d) => { console.log('DIALOG:', d.message().slice(0, 300)); d.accept(); });
await p.goto('http://localhost:3002' + route, { waitUntil: 'load' }); await p.waitForTimeout(3000);
if (js) { const r = await p.evaluate(js); console.log(JSON.stringify(r)); }
await p.waitForTimeout(800); await p.screenshot({ path: '../shots/_disc/ex5.png', fullPage: false });
await b.close();
