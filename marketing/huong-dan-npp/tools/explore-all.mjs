import { chromium } from 'playwright';
import fs from 'node:fs';
const routes = process.argv.slice(2);
const OUT = '../shots/_disc';
const b = await chromium.launch({ channel: 'msedge' });
const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, locale: 'vi-VN' });
const p = await ctx.newPage();
await p.goto('http://localhost:3002/', { waitUntil: 'load' }); await p.waitForTimeout(2500);
await p.screenshot({ path: OUT + '/login.png' });
await p.locator('input').nth(0).fill('npp@eurohouse.vn'); await p.locator('input').nth(1).fill('Eurohouse@2026');
await p.getByText('Vào hệ thống').click(); await p.waitForTimeout(4000);
await ctx.storageState({ path: process.env.TEMP + '/eh-guide/npp-state.json' });
let txt = '';
for (const r of routes) {
  await p.goto('http://localhost:3002' + r, { waitUntil: 'load' }); await p.waitForTimeout(3500);
  const name = r.replace(/\//g, '_') || '_home';
  await p.screenshot({ path: `${OUT}/${name}.png` });
  txt += `\n=== ${r}\n` + (await p.locator('main').innerText()).replace(/\n+/g, ' | ').slice(0, 1800);
}
fs.writeFileSync(OUT + '/dump.txt', txt); console.log(txt);
await b.close();
