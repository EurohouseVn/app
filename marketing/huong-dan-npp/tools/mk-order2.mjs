import fs from 'node:fs';
import { login } from './api.mjs';
const t = await login('0903123456', 'Hungphat@2026');
const prof = fs.readFileSync(process.env.TEMP + '/prof.txt', 'utf8').trim().split('\n').map((l) => l.split('|'));
const n = Number(process.argv[2] || 1);
for (let i = 0; i < n; i++) {
  const items = prof.map(([id, code, name], k) => ({ profileId: id, productCode: code, productName: name, colorCode: 'XAM_NGOC_TRAI', quantity: [5, 4, 2][k] || 1 }));
  const r = await fetch('http://localhost:3001/api/orders', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + t }, body: JSON.stringify({ sourceType: 'FACTORY', clientRequestId: 'g' + Date.now() + i, submitToNpp: true, colorCode: 'XAM_NGOC_TRAI', note: 'Giao trong tuần này', items }) });
  console.log(r.status, (await r.text()).slice(0, 200));
}
