// Bộ quay màn hình web NPP (1440x810 @1.333 = 1920x1080) bằng CDP screencast + Edge. Chỉ chạy với API/CSDL tạm, dữ liệu giả.
import { chromium } from 'playwright';

import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
export const BASE = process.env.EH_BASE || 'http://localhost:3002';
export const OUT = 'E:/LELOIGLOBAL_CODEX/APP EUROHOUSE/marketing/huong-dan-npp/clips';
const STATE = process.env.EH_STATE || path.join(process.env.TEMP, 'eh-guide', 'npp-state.json');
const RIPPLE = `(() => {
  const s = document.createElement('style');
  s.textContent = '@keyframes ehr{0%{transform:translate(-50%,-50%) scale(.3);opacity:.85}100%{transform:translate(-50%,-50%) scale(1.6);opacity:0}}.ehr{position:fixed;width:56px;height:56px;border-radius:50%;background:rgba(244,124,32,.55);border:3px solid #F47C20;pointer-events:none;z-index:2147483647;animation:ehr .55s ease-out forwards}';
  document.documentElement.appendChild(s);
  addEventListener('pointerdown', (e) => { const d = document.createElement('div'); d.className = 'ehr'; d.style.left = e.clientX + 'px'; d.style.top = e.clientY + 'px'; document.documentElement.appendChild(d); setTimeout(() => d.remove(), 700); }, true);
})();`;
const CURSOR = `(() => {
  const c = document.createElement('div');
  c.style.cssText = 'position:fixed;left:-50px;top:-50px;width:22px;height:22px;z-index:2147483647;pointer-events:none;transition:left .03s linear,top .03s linear;background:url("data:image/svg+xml;utf8,<svg xmlns=%27http://www.w3.org/2000/svg%27 width=%2722%27 height=%2722%27 viewBox=%270 0 22 22%27><path d=%27M3 2l14 8-6 1.8L8.6 18z%27 fill=%27%23151A22%27 stroke=%27white%27 stroke-width=%271.6%27 stroke-linejoin=%27round%27/></svg>") no-repeat';
  addEventListener('DOMContentLoaded', () => document.documentElement.appendChild(c));
  addEventListener('mousemove', (e) => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; }, true);
})();`;
export const SHOTS = 'E:/LELOIGLOBAL_CODEX/APP EUROHOUSE/marketing/huong-dan-npp/shots';
const BADGE_JS = `(items) => { const root = document.createElement('div'); root.id = '__eh_badges'; root.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:2147483646;pointer-events:none'; for (const it of items) { if (it.box) { const b = document.createElement('div'); b.style.cssText = 'position:fixed;left:' + (it.x - 2) + 'px;top:' + (it.y - 2) + 'px;width:' + (it.w + 4) + 'px;height:' + (it.h + 4) + 'px;border:3px solid #F47C20;border-radius:11px;box-shadow:0 0 0 3px rgba(244,124,32,.22)'; root.appendChild(b); } const d = document.createElement('div'); const r = 13; let cx = it.x + it.w - 6, cy = it.y - 6; if (it.side === 'left') { cx = it.x + 2; cy = it.y - 6; } if (it.side === 'center') { cx = it.x + it.w / 2; cy = it.y + it.h / 2; } if (it.side === 'below') { cx = it.x + it.w / 2; cy = it.y + it.h + 16; } cx += (it.dx || 0); cy += (it.dy || 0); d.textContent = String(it.n); d.style.cssText = 'position:fixed;left:' + (cx - r) + 'px;top:' + (cy - r) + 'px;width:' + (r * 2) + 'px;height:' + (r * 2) + 'px;border-radius:50%;background:#F47C20;color:#fff;font:800 15px/' + (r * 2) + 'px Arial,sans-serif;text-align:center;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35)'; root.appendChild(d); } document.documentElement.appendChild(root); }`;
export async function record(name, fn, { auth = true, w = 1440, h = 810, init = '', scale = 4 / 3, state = STATE, base = BASE, cursor = true, out: outDir = OUT } = {}) {
  const dir = path.join(process.env.TEMP, 'eh-frames', name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch({ channel: 'msedge' });
  const ctx = await browser.newContext({ ...(auth ? { storageState: state } : {}), viewport: { width: w, height: h }, deviceScaleFactor: scale, locale: 'vi-VN' });
  
  await ctx.addInitScript(RIPPLE);
  await ctx.addInitScript(`(() => { const s = document.createElement('style'); s.textContent = 'nextjs-portal{display:none!important}'; addEventListener('DOMContentLoaded', () => document.head.appendChild(s)); })();`);
  if (cursor) await ctx.addInitScript(CURSOR);
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  page.on('dialog', (d) => d.accept().catch(() => {}));
  const cdp = await ctx.newCDPSession(page);
  const frames = []; let n = 0; let running = false;
  const loop = async () => { while (running) { const r = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 78, optimizeForSpeed: true, ...(cursor ? {} : { clip: { x: 0, y: 0, width: w, height: h, scale } }) }).catch(() => null); if (!r) break; const file = path.join(dir, `f${String(n++).padStart(5, '0')}.jpg`); fs.writeFileSync(file, Buffer.from(r.data, 'base64')); frames.push({ file, t: Date.now() / 1000 }); } };
  const marks = [];
  const helpers = {
    saveState: (file) => ctx.storageState({ path: file }),
    step: (id) => { marks.push({ id, t: Date.now() / 1000 }); },
    shot: async (shotName, targets = []) => { const items = []; for (const t of targets) { const loc = typeof t.at === 'string' ? page.getByText(t.at, { exact: t.exact ?? true }).filter({ visible: true }).nth(t.nth ?? 0) : t.at; try { let L = loc; for (let u = 0; u < (t.up || 0); u++) L = L.locator('xpath=..'); await L.scrollIntoViewIfNeeded({ timeout: 1500 }).catch(() => {}); const b = await L.boundingBox({ timeout: 2500 }); if (b) items.push({ x: b.x, y: b.y, w: b.width, h: b.height, n: t.n, side: t.side || 'right', box: t.box !== false, dx: t.dx || 0, dy: t.dy || 0 }); } catch { console.log('  (shot: không thấy)', shotName, t.n); } } if (items.length) await page.evaluate(`(${BADGE_JS})(${JSON.stringify(items)})`); await page.waitForTimeout(120); fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, shotName + '.png') }); await page.evaluate(`document.getElementById('__eh_badges')?.remove()`); },
    go: async (p) => { await page.goto(base + p, { waitUntil: 'load' }); },
    wait: (ms) => page.waitForTimeout(ms),
    scroll: async (px, ms = 900) => { const steps = Math.max(1, Math.round(ms / 16)); const per = px / steps; await page.mouse.move(w / 2, h / 2); for (let i = 0; i < steps; i++) { await page.mouse.wheel(0, per); await page.waitForTimeout(16); } },
    tap: async (target, opts = {}) => { const loc = typeof target === 'string' ? page.getByText(target, { exact: opts.exact ?? true }).filter({ visible: true }).nth(opts.nth ?? 0) : target; try { await loc.waitFor({ timeout: 3000 }); await loc.scrollIntoViewIfNeeded({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(350); const b = await loc.boundingBox({ timeout: 2000 }); if (b) { await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 12 }); await page.waitForTimeout(120); await page.mouse.down(); await page.mouse.up(); return true; } } catch { console.log('  (bỏ qua, không thấy)', typeof target === 'string' ? target : 'locator'); } return false; },
    type: async (loc, text, delay = 70) => { await loc.click(); await page.keyboard.press('Control+A'); await page.keyboard.type(text, { delay }); },
  };
  // làm nóng: tải trước để app dựng xong rồi mới bắt đầu ghi
  await fn.warm?.(page, helpers);
  running = true; const looping = loop();
  const t0 = Date.now();
  await fn(page, helpers);
  await page.waitForTimeout(400);
  running = false; await looping;
  await ctx.close(); await browser.close();
  if (frames.length < 2) throw new Error('không có khung hình');
  const list = path.join(dir, 'list.txt'); const lines = [];
  const fwd = (s) => s.split(path.sep).join('/');
  for (let i = 0; i < frames.length; i++) { const dur = i < frames.length - 1 ? Math.max(0.001, frames[i + 1].t - frames[i].t) : 0.4; lines.push(`file '${fwd(frames[i].file)}'`, `duration ${dur.toFixed(4)}`); }
  lines.push(`file '${fwd(frames[frames.length - 1].file)}'`);
  fs.writeFileSync(list, lines.join('\n'));
  fs.mkdirSync(outDir, { recursive: true });
  const out = path.join(outDir, name + '.mp4');
  const r = spawnSync('C:/ffmpeg/ffmpeg.exe', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-vf', 'fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p', '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', '-movflags', '+faststart', out], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(r.stderr);
  const t00 = frames[0].t; const endT = frames[frames.length - 1].t + 0.4; const steps = marks.map((m, i) => ({ id: m.id, start: Math.max(0, m.t - t00), end: (i < marks.length - 1 ? marks[i + 1].t : endT) - t00 }));
  fs.writeFileSync(path.join(outDir, name + '.json'), JSON.stringify({ name, duration: endT - t00, steps }, null, 1));
  console.log('OK', name, frames.length, 'frames', ((Date.now() - t0) / 1000).toFixed(1) + 's', out);
}
