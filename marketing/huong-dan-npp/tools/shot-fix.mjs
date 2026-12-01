import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'msedge' });
const ctx = await b.newContext({ storageState: process.env.TEMP + '/eh-guide/npp-state.json', viewport: { width: 1440, height: 810 }, locale: 'vi-VN' });
const p = await ctx.newPage(); p.on('dialog', (d) => d.accept());
await p.goto('http://localhost:3002/debts', { waitUntil: 'load' }); await p.waitForTimeout(3000);
await p.locator('tbody tr', { hasText: 'Hùng Phát' }).last().click(); await p.waitForTimeout(1200);
await p.screenshot({ path: '../shots/_disc/fix-debts.png' });
await p.goto('http://localhost:3002/orders', { waitUntil: 'load' }); await p.waitForTimeout(3000);
await p.getByText('Đã tiếp nhận', { exact: true }).first().click(); await p.waitForTimeout(1500);
const rows = p.locator('tbody tr'); if (await rows.count()) await rows.first().click(); await p.waitForTimeout(1500);
await p.evaluate(() => document.querySelector('section.npp-content').scrollTo?.(0, 0)); await p.mouse.move(900, 500); await p.mouse.wheel(0, 900); await p.waitForTimeout(800);
await p.screenshot({ path: '../shots/_disc/fix-orders.png' });
const box = p.getByText('Cắt gia công thành phẩm'); if (await box.count()) { await box.first().click(); await p.waitForTimeout(500); await p.getByPlaceholder('Ví dụ 20.000').fill('20000'); await p.waitForTimeout(500); await p.mouse.wheel(0, 300); await p.waitForTimeout(500); await p.screenshot({ path: '../shots/_disc/fix-orders2.png' }); }
await b.close();
