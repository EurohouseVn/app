// Tạo đơn mới do xưởng Hùng Phát gửi NPP (trạng thái Mới). Dùng: node mk-order.mjs [số đơn]
import fs from 'node:fs';
import { login, call } from './api.mjs';
const t = await login('0903123456', 'Hungphat@2026');
const prof = fs.readFileSync(process.env.TEMP + '/prof.txt', 'utf8').trim().split('\n').map((l) => l.split('|'));
const n = Number(process.argv[2] || 1);
for (let i = 0; i < n; i++) {
  const items = prof.map(([id, code, name], k) => ({ profileId: id, productCode: code, productName: name, colorCode: 'XAM_NGOC_TRAI', quantity: [2, 3, 1][k] || 1 }));
  const o = await call(t, 'POST', '/orders', { sourceType: 'FACTORY', submitToNpp: true, customerName: 'Xưởng Nhôm Kính Hùng Phát', customerPhone: '0903123456', deliveryAddress: '25 Lê Văn Quới, Bình Tân, TP.HCM', clientRequestId: 'g' + Date.now() + i, colorCode: 'XAM_NGOC_TRAI', items, note: 'Giao trong tuần này' });
  console.log('đơn', o.code, o.status);
}
