// Quét web NPP tìm phần tử bị cắt chữ / tràn khung. Dùng: node overflow-scan.mjs [rộng]
import { chromium } from 'playwright';
const W = Number(process.argv[2] || 1440);
const routes = ['/', '/orders', '/orders/new', '/factories', '/inventory', '/accessories', '/glass', '/scan', '/stocktake', '/documents', '/print-station', '/quotations', '/quotations/create', '/projects', '/prices', '/reconciliation', '/debts', '/invoices', '/reports', '/profile'];
const b = await chromium.launch({ channel: 'msedge' });
const ctx = await b.newContext({ storageState: process.env.TEMP + '/eh-guide/npp-state.json', viewport: { width: W, height: 810 }, locale: 'vi-VN' });
const p = await ctx.newPage();
const JS = `(() => {
  const out = [];
  const vw = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > vw + 1) out.push('TRANG cuộn ngang: ' + document.documentElement.scrollWidth + ' > ' + vw);
  for (const el of document.querySelectorAll('main *')) {
    const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
    const clipX = ['hidden','clip','auto','scroll'].includes(cs.overflowX) && el.tagName !== 'ASIDE' && !el.className.toString().includes('npp-sidebar');
    if (clipX && el.scrollWidth > el.clientWidth + 2) out.push('CẮT NGANG <' + el.tagName.toLowerCase() + '> ' + (el.className||'').toString().slice(0,30) + ' sw=' + el.scrollWidth + ' cw=' + el.clientWidth + ' "' + (el.innerText||'').replace(/\s+/g,' ').slice(0,50) + '"');
    if (cs.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 2) out.push('ELLIPSIS "' + (el.innerText||'').slice(0,50) + '"');
    if (r.right > vw + 2 && !el.closest('[style*="overflow"]')) out.push('TRÀN PHẢI <' + el.tagName.toLowerCase() + '> right=' + Math.round(r.right) + ' "' + (el.innerText||'').replace(/\s+/g,' ').slice(0,40) + '"');
  }
  return [...new Set(out)].slice(0, 12);
})()`;
for (const r of routes) {
  await p.goto('http://localhost:3002' + r, { waitUntil: 'load' }); await p.waitForTimeout(2500);
  const o = await p.evaluate(JS);
  console.log(`${r}: ${o.length ? '\n  ' + o.join('\n  ') : 'sạch'}`);
}
await b.close();
