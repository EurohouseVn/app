import fs from 'node:fs';
const st = JSON.parse(fs.readFileSync(process.env.TEMP + '/eh-guide/npp-state.json', 'utf8'));
const t = JSON.parse(st.origins[0].localStorage.find((x) => x.name === 'eurohouse-npp-user').value).token;
const H = { 'content-type': 'application/json', authorization: 'Bearer ' + t, 'Idempotency-Key': 'e2e-' + Date.now() };
const debts = await (await fetch('http://localhost:3001/api/npp/debts', { headers: H })).json();
const d = debts.find((x) => x.amount - x.paidAmount > 0 && x.factoryOrgId);
console.log('nợ', d.id, 'còn', d.amount - d.paidAmount);
for (const amount of [d.amount - d.paidAmount + 1, 0]) {
  const r = await fetch(`http://localhost:3001/api/npp/debts/${d.id}/payments`, { method: 'POST', headers: H, body: JSON.stringify({ amount, method: 'CASH' }) });
  console.log(amount, r.status, (await r.text()).slice(0, 140));
}
const after = (await (await fetch('http://localhost:3001/api/npp/debts', { headers: H })).json()).find((x) => x.id === d.id);
console.log('sau thử: đã trả', after.paidAmount, '(trước', d.paidAmount + ')');
