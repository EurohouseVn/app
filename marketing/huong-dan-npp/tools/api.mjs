// Gọi API demo (cổng 3001) bằng token đăng nhập, dùng để dựng dữ liệu mẫu và mã mời.
export const API = process.env.EH_API || 'http://localhost:3001/api';
export async function login(identifier, password) {
  const r = await fetch(API + '/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ identifier, password }) });
  const j = await r.json(); if (!r.ok) throw new Error('login ' + r.status + ' ' + JSON.stringify(j).slice(0, 200));
  return j.user?.token || j.accessToken || j.token;
}
export async function call(token, method, path, body) {
  const r = await fetch(API + path, { method, headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; }
  if (!r.ok) throw new Error(method + ' ' + path + ' ' + r.status + ' ' + t.slice(0, 300));
  return j;
}
