import { chromium } from 'playwright';
import fs from 'node:fs';
const routes = process.argv.slice(2);
const OUT = '../shots/_disc';
const b = await chromium.launch({ channel: 'msedge' });
const ctx = await b.newContext({ storageState: process.env.TEMP + '/eh-guide/npp-state.json', viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, locale: 'vi-VN' });
const p = await ctx.newPage();
let txt = '';
for (const r of routes) {
  await p.goto('http://localhost:3002' + r, { waitUntil: 'load' }); await p.waitForTimeout(3000);
  const name = r.replace(/\//g, '_') || '_home';
  await p.screenshot({ path: `${OUT}/${name}.png` });
  txt += `\n=== ${r}\n` + (await p.locator('section.npp-content').innerText()).replace(/\n+/g, ' | ').slice(0, 1500);
}
console.log(txt);
await b.close();
