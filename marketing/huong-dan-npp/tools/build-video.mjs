// Dựng video hướng dẫn ngang 1920x1080: clip quay màn hình + lời đọc + chữ hướng dẫn. Chạy: node build-video.mjs [--only chương]
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { chromium } from 'playwright';
import { CHAPTERS, LINKS, BRAND } from './content.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const FF = 'C:/ffmpeg/ffmpeg.exe', FP = 'C:/ffmpeg/ffprobe.exe';
const BUILD = path.join(ROOT, 'build', 'video'); fs.mkdirSync(BUILD, { recursive: true });
const probe = (f) => parseFloat(spawnSync(FP, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], { encoding: 'utf8' }).stdout);
const fu = (p) => { const ext = path.extname(p).slice(1).toLowerCase(); const mime = ext === 'jpg' ? 'jpeg' : ext; return `data:image/${mime};base64,` + fs.readFileSync(p).toString('base64'); };
const LOGO = fu(path.resolve(ROOT, '..', '..', 'apps', 'mobile', 'assets', 'brand', 'logo-landscape.png'));
const shot = (n) => path.join(ROOT, 'shots', n + '.png');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;

const HX = 240, HY = 104, HW = 1440, HH = 810;
const base = `*{box-sizing:border-box;margin:0}body{width:1920px;height:1080px;font-family:'Segoe UI',Arial,sans-serif;color:#151A22;overflow:hidden;position:relative}`;
const overlayHtml = ({ chapterNo, chapterTitle, step, steps, cap, progress }) => `<style>${base}body{background:transparent}
.hole{position:absolute;left:${HX}px;top:${HY}px;width:${HW}px;height:${HH}px;border-radius:14px;box-shadow:0 0 0 8px #151A22,0 0 0 4000px #F5F6F7}
.head{position:absolute;left:0;top:0;width:1920px;height:92px;display:flex;align-items:center;gap:22px;padding:0 60px}
.head img{height:52px}.head .n{width:54px;height:54px;border-radius:15px;background:#F47C20;color:#fff;font-weight:800;font-size:30px;display:flex;align-items:center;justify-content:center}
.head .t{font-size:34px;font-weight:700;line-height:1.15;flex:1}
.cap{position:absolute;left:240px;right:240px;top:936px;height:130px;display:flex;gap:24px;align-items:center}
.pill{flex:none;background:#F47C20;color:#fff;font-weight:800;font-size:30px;border-radius:999px;padding:10px 24px}
.cap .x{font-size:42px;font-weight:800;line-height:1.2}
.bar{position:absolute;left:0;bottom:0;height:8px;width:${Math.round(progress * 1920)}px;background:#F47C20}</style>
<div class="hole"></div>
<div class="head"><img src="${LOGO}"><div class="n">${chapterNo}</div><div class="t">${esc(chapterTitle)}</div></div>
<div class="cap">${steps > 1 ? `<div class="pill">Bước ${step}/${steps}</div>` : ''}<div class="x">${esc(cap)}</div></div><div class="bar"></div>`;

const slideHtml = (kind, d) => {
  if (kind === 'intro') return `<style>${base}body{background:#151A22;color:#fff}.band{position:absolute;inset:0 auto 0 0;width:900px;background:linear-gradient(135deg,#F47C20,#FCB042);padding:90px 70px}
  .band img{height:78px;background:#fff;padding:12px 22px;border-radius:16px}.band h1{font-size:78px;line-height:1.08;margin-top:100px;text-transform:uppercase}.band p{font-size:36px;margin-top:34px;max-width:700px;opacity:.95}
  .ph{position:absolute;left:830px;top:250px;width:1000px;border:12px solid #0b0e13;border-radius:22px;box-shadow:0 40px 80px rgba(0,0,0,.5)}.sl{position:absolute;left:70px;bottom:70px;font-size:30px;letter-spacing:8px;font-weight:700;color:#FFD09C}</style>
  <div class="band"><img src="${LOGO}"><h1>Hướng dẫn sử dụng NPP Web Manager</h1><p>Dành cho nhà phân phối Eurohouse: từ đăng nhập, xử lý đơn hàng, kho, công nợ đến hoá đơn và báo cáo</p></div><img class="ph" src="${fu(shot('tq-tong-quan'))}"><div class="sl">${BRAND.slogan.toUpperCase()}</div>`;
  if (kind === 'chapter') return `<style>${base}body{background:linear-gradient(160deg,#F47C20,#FCB042);color:#fff;display:flex;flex-direction:column;justify-content:center;padding:0 140px}
  .no{font-size:360px;font-weight:900;line-height:1;opacity:.95}.lb{font-size:40px;letter-spacing:10px;font-weight:700;margin-bottom:6px}.tt{font-size:84px;font-weight:800;line-height:1.1;margin-top:10px;max-width:1500px}img{position:absolute;right:140px;bottom:90px;height:80px;background:#fff;padding:12px 22px;border-radius:16px}</style>
  <div class="lb">PHẦN</div><div class="no">${d.no}</div><div class="tt">${esc(d.title)}</div><img src="${LOGO}">`;
  if (kind === 'url') return `<style>${base}body{background:#F5F6F7}.hd{position:absolute;left:0;top:0;width:1920px;height:92px;display:flex;align-items:center;gap:22px;padding:0 60px}.hd img{height:52px}.hd .n{width:54px;height:54px;border-radius:15px;background:#F47C20;color:#fff;font-weight:800;font-size:30px;display:flex;align-items:center;justify-content:center}.hd .t{font-size:34px;font-weight:700}
  .card{position:absolute;left:300px;top:210px;width:1320px;height:560px;background:#fff;border:3px solid #DFE3E8;border-radius:40px;display:flex;align-items:center;gap:80px;padding:0 80px}.card img{width:380px;image-rendering:pixelated}.card h2{font-size:56px;margin-bottom:20px}.card .u{font-size:78px;font-weight:900;color:#C65309}.card p{font-size:36px;color:#667085;margin-top:24px}
  .cap{position:absolute;left:240px;right:240px;top:870px;font-size:46px;font-weight:800;line-height:1.25;text-align:center}.cap span{color:#F47C20}</style>
  <div class="hd"><img src="${LOGO}"><div class="n">1</div><div class="t">Truy cập và đăng nhập</div></div>
  <div class="card"><img src="${fu(path.join(ROOT, 'build', 'img', 'qr-web.png'))}"><div><h2>Địa chỉ truy cập</h2><div class="u">npp.nhomeurohouse.com</div><p>Dùng Chrome hoặc Edge trên máy tính. Không cần cài đặt.</p></div></div>
  <div class="cap">Mở trình duyệt, gõ địa chỉ hoặc <span>quét mã QR</span></div>`;
  if (kind === 'outro') return `<style>${base}body{background:#151A22;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 200px}img{height:130px;background:#fff;padding:20px 38px;border-radius:26px}h1{font-size:76px;margin:70px 0 24px}p{font-size:40px;opacity:.88;line-height:1.4}.sl{margin-top:80px;font-size:32px;letter-spacing:9px;font-weight:700;color:#FFD09C}</style>
  <img src="${LOGO}"><h1>Cần hỗ trợ thêm?</h1><p>Liên hệ Eurohouse hoặc người phụ trách khu vực của anh chị.</p><div class="sl">${BRAND.slogan.toUpperCase()}</div>`;
};

// ---- lập danh sách cảnh
const scenes = [];
if (!only) scenes.push({ id: 'intro', kind: 'slide', slide: 'intro', voice: 'intro', pad: 0.9 });
CHAPTERS.forEach((c, ci) => {
  if (only && c.id !== only) return;
  scenes.push({ id: `ch${ci + 1}`, kind: 'slide', slide: 'chapter', data: { no: ci + 1, title: c.title }, voice: `ch${ci + 1}`, pad: 0.5 });
  const list = c.parts.filter((p) => !p.skipVideo);
  const clipJson = c.clip ? JSON.parse(fs.readFileSync(path.join(ROOT, 'clips', c.clip + '.json'), 'utf8')) : null;
  c.parts.forEach((p, pi) => {
    if (p.skipVideo) return;
    const sc = { id: `p${ci + 1}-${pi + 1}`, chapterNo: ci + 1, chapterTitle: c.title, step: list.indexOf(p) + 1, steps: list.length, cap: p.cap, voice: `p${ci + 1}-${pi + 1}`, pad: 0.6 };
    if (p.slide) { sc.kind = 'slide'; sc.slide = p.slide; }
    else if (p.still) { sc.kind = 'still'; sc.file = shot(p.still); }
    else { sc.kind = 'clip'; sc.file = path.join(ROOT, 'clips', c.clip + '.mp4'); const ss = p.marks.map((m) => clipJson.steps.find((s) => s.id === m)); if (ss.some((s) => !s)) throw new Error('thiếu mốc ' + p.marks + ' ở ' + c.clip); sc.t0 = Math.min(...ss.map((s) => s.start)) + (p.skip || 0); sc.t1 = Math.max(...ss.map((s) => s.end)); if (p.maxDur) sc.t1 = Math.min(sc.t1, sc.t0 + p.maxDur); }
    scenes.push(sc);
  });
});
if (!only) scenes.push({ id: 'outro', kind: 'slide', slide: 'outro', voice: 'outro', pad: 1.6 });

for (const s of scenes) {
  const vf = path.join(ROOT, 'voice', s.voice + '.wav');
  if (!fs.existsSync(vf)) throw new Error('chưa có giọng đọc ' + s.voice);
  s.vdur = probe(vf); s.vfile = vf;
  const need = s.vdur + s.pad;
  if (s.kind === 'clip') { const c = s.t1 - s.t0; s.D = Math.max(need, c / 2.0, 2.6); s.speed = Math.max(1, c / s.D); s.hold = Math.max(0, s.D - c / s.speed); }
  else s.D = Math.max(need, s.kind === 'still' ? 3.5 : 2.5);
}
const total = scenes.reduce((a, s) => a + s.D, 0);
console.log(scenes.length, 'cảnh,', (total / 60).toFixed(1), 'phút');

// ---- vẽ lớp phủ
const b = await chromium.launch({ channel: 'msedge' });
const pg = await b.newPage({ viewport: { width: 1920, height: 1080 } });
let acc = 0;
for (const s of scenes) {
  s.png = path.join(BUILD, s.id + '.png');
  const html = s.kind === 'slide' ? slideHtml(s.slide, s.data) : overlayHtml({ ...s, progress: (acc + s.D / 2) / total });
  await pg.setContent(`<!doctype html><html lang="vi"><head><meta charset="utf-8"></head><body>${html}</body></html>`);
  await pg.waitForTimeout(150);
  await pg.screenshot({ path: s.png, omitBackground: s.kind !== 'slide' });
  acc += s.D;
}
await b.close();

// ---- dựng từng cảnh
const sh = (args) => { const r = spawnSync(FF, args, { encoding: 'utf8' }); if (r.status) throw new Error(r.stderr.slice(-800)); };
const place = `scale=${HW}:${HH}:flags=lanczos,pad=1920:1080:${HX}:${HY}:color=0xF5F6F7`;
for (const s of scenes) {
  s.seg = path.join(BUILD, s.id + '.mp4');
  const D = s.D.toFixed(3);
  const aud = ['-i', s.vfile];
  const af = `[2:a]adelay=300|300,apad,atrim=0:${D}[a]`;
  if (s.kind === 'slide') sh(['-y', '-v', 'error', '-loop', '1', '-framerate', '30', '-i', s.png, '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=mono', ...aud, '-filter_complex', `[0:v]format=yuv420p[v];${af}`, '-map', '[v]', '-map', '[a]', '-t', D, '-r', '30', '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-c:a', 'aac', '-ar', '48000', s.seg]);
  else if (s.kind === 'still') sh(['-y', '-v', 'error', '-loop', '1', '-framerate', '30', '-i', s.file, '-loop', '1', '-framerate', '30', '-i', s.png, ...aud, '-filter_complex', `[0:v]${place}[bg];[bg][1:v]overlay=0:0,format=yuv420p[v];${af.replace('[2:a]', '[2:a]')}`, '-map', '[v]', '-map', '[a]', '-t', D, '-r', '30', '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-c:a', 'aac', '-ar', '48000', s.seg]);
  else sh(['-y', '-v', 'error', '-i', s.file, '-loop', '1', '-framerate', '30', '-i', s.png, ...aud, '-filter_complex', `[0:v]trim=start=${s.t0.toFixed(3)}:end=${s.t1.toFixed(3)},setpts=(PTS-STARTPTS)/${s.speed.toFixed(4)},fps=30,tpad=stop_mode=clone:stop_duration=${(s.hold + 0.5).toFixed(3)},${place}[bg];[bg][1:v]overlay=0:0,format=yuv420p[v];${af}`, '-map', '[v]', '-map', '[a]', '-t', D, '-r', '30', '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-c:a', 'aac', '-ar', '48000', s.seg]);
  console.log('cảnh', s.id, D + 's');
}

// ---- nối
const list = path.join(BUILD, 'list.txt');
fs.writeFileSync(list, scenes.map((s) => `file '${s.seg.split(path.sep).join('/')}'`).join('\n'));
const out = path.join(ROOT, 'video', only ? `thu-${only}.mp4` : 'Eurohouse-Huong-dan-su-dung-NPP-Web-Manager.mp4');
fs.mkdirSync(path.dirname(out), { recursive: true });
sh(['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', out]);
console.log('OK', out, (fs.statSync(out).size / 1e6).toFixed(1) + ' MB', (probe(out) / 60).toFixed(1) + ' phút');
