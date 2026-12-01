// Dựng PDF hướng dẫn NPP: HTML -> PDF bằng Edge (Playwright). Chạy: node build-pdf.mjs
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { chromium } from 'playwright';
import { CHAPTERS, FAQ, LINKS, BRAND } from './content.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const IMGDIR = path.join(ROOT, 'build', 'img'); fs.mkdirSync(IMGDIR, { recursive: true });
// nén ảnh chụp thành JPEG rộng 1300px để PDF nhẹ
const IMG = (n) => {
  if (n.startsWith('qr-')) return pathToFileURL(path.join(IMGDIR, n + '.png')).href;
  const src = path.join(ROOT, 'shots', n + '.png'), dst = path.join(IMGDIR, n + '.jpg');
  if (!fs.existsSync(src)) throw new Error('thiếu ảnh ' + n);
  if (!fs.existsSync(dst) || fs.statSync(dst).mtimeMs < fs.statSync(src).mtimeMs) {
    const r = spawnSync('C:/ffmpeg/ffmpeg.exe', ['-y', '-v', 'error', '-i', src, '-vf', 'scale=1300:-2:flags=lanczos', '-q:v', '4', dst], { encoding: 'utf8' });
    if (r.status) throw new Error(r.stderr);
  }
  return pathToFileURL(dst).href;
};
const LOGO = pathToFileURL(path.resolve(ROOT, '..', '..', 'apps', 'mobile', 'assets', 'brand', 'logo-landscape.png')).href;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const css = `
@page { size: A4; margin: 0; }
* { box-sizing: border-box; }
body { margin: 0; font-family: 'Segoe UI', Arial, sans-serif; color: #151A22; font-size: 10.6pt; line-height: 1.5; }
.page { width: 210mm; min-height: 297mm; padding: 16mm 15mm 18mm; page-break-after: always; position: relative; }
.cover { background: #151A22; color: #fff; padding: 0; overflow: hidden; height: 297mm; }
.cover .band { background: linear-gradient(135deg, #F47C20, #FCB042); height: 150mm; padding: 16mm 16mm 0; }
.cover .band img { height: 15mm; background: #fff; padding: 2mm 4mm; border-radius: 3mm; }
.cover h1 { max-width: 150mm; font-size: 28pt; line-height: 1.12; margin: 14mm 0 3mm; letter-spacing: .3pt; text-transform: uppercase; }
.cover .sub { font-size: 13pt; opacity: .95; max-width: 140mm; }
.cover .shot { position: absolute; left: 20mm; top: 118mm; width: 170mm; border: 1.6mm solid #0b0e13; border-radius: 3mm; box-shadow: 0 8mm 14mm rgba(0,0,0,.45); }
.cover .meta { position: absolute; left: 16mm; bottom: 20mm; right: 16mm; }
.cover .meta b { color: #FCB042; }
.cover .slogan { letter-spacing: 3pt; font-weight: 700; font-size: 10pt; color: #FFD09C; margin-top: 4mm; }
h2.toc { font-size: 22pt; margin: 0 0 6mm; }
.toc-row { display: flex; align-items: center; gap: 3mm; padding: 1.3mm 0; border-bottom: .3mm solid #DFE3E8; font-size: 11.5pt; }
.toc-row .n { width: 9mm; height: 9mm; border-radius: 50%; background: #F47C20; color: #fff; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; font-size: 10.5pt; flex: none; }
.toc-row .t { flex: 1; font-weight: 600; }
.ch-head { display: flex; align-items: center; gap: 4mm; border-bottom: .8mm solid #F47C20; padding-bottom: 3mm; margin-bottom: 4mm; }
.ch-head .n { width: 13mm; height: 13mm; border-radius: 3.5mm; background: #F47C20; color: #fff; font-weight: 800; font-size: 17pt; display: flex; align-items: center; justify-content: center; flex: none; }
.ch-head h2 { margin: 0; font-size: 17pt; line-height: 1.2; }
.lead { color: #475467; margin: 0 0 2mm; font-size: 11pt; }
.keep { break-inside: avoid; }
.part { padding: 2mm 0; border-bottom: .25mm dashed #DFE3E8; break-inside: avoid; }
.part:last-of-type { border-bottom: 0; }
.step { display: flex; gap: 3mm; margin-bottom: 2.5mm; }
.step .b { width: 7.5mm; height: 7.5mm; border-radius: 50%; background: #FFF2E8; color: #C65309; border: .35mm solid #F47C20; font-weight: 800; font-size: 10pt; display: flex; align-items: center; justify-content: center; flex: none; margin-top: .6mm; }
.step p { margin: 0; font-size: 10.6pt; }
.imgs { display: flex; gap: 3mm; align-items: flex-start; }
.imgs img { flex: 1; min-width: 0; width: 100%; border: .35mm solid #C9CFD6; border-radius: 1.8mm; display: block; box-shadow: 0 1mm 2.5mm rgba(0,0,0,.14); }
.imgs.one img { max-width: 128mm; margin: 0 0 0 9mm; }
.tips { margin-top: 3mm; background: #FFFBF7; border: .35mm solid #FED7AA; border-left: 1.6mm solid #F47C20; border-radius: 2mm; padding: 3mm 4mm; break-inside: avoid; }
.tips b { color: #C65309; }
.tips ul { margin: .5mm 0 0; padding-left: 5mm; } .tips li { margin: .4mm 0; font-size: 9.6pt; line-height: 1.4; }
.url { display: flex; gap: 8mm; align-items: center; margin: 1mm 0 2mm; border: .4mm solid #DFE3E8; border-radius: 4mm; padding: 3mm 7mm; }
.url img { width: 28mm; image-rendering: pixelated; } .url h3 { margin: 0 0 1mm; font-size: 15pt; } .url span { font-size: 15pt; color: #C65309; font-weight: 800; }
.faq { border: .3mm solid #DFE3E8; border-radius: 3mm; padding: 3.2mm 4.5mm; margin-bottom: 3mm; break-inside: avoid; }
.faq b { color: #C65309; display: block; margin-bottom: .6mm; }
.back { background: #151A22; color: #fff; text-align: center; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 297mm; padding: 0; }
.back img { width: 60mm; background: #fff; padding: 4mm 6mm; border-radius: 4mm; }
.back h3 { font-size: 20pt; margin: 12mm 0 3mm; } .back p { max-width: 120mm; opacity: .85; }
`;

function partHtml(p, k) {
  const imgs = (p.imgs || []).map((n) => `<img src="${IMG(n)}">`).join('');
  const cls = (p.imgs || []).length === 1 ? 'imgs one' : 'imgs';
  return `<div class="part"><div class="step"><span class="b">${k}</span><p>${esc(p.pdf)}</p></div>${imgs ? `<div class="${cls}">${imgs}</div>` : ''}</div>`;
}

let html = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><style>${css}</style></head><body>`;
html += `<section class="page cover"><div class="band"><img src="${LOGO}"><h1>Hướng dẫn sử dụng<br>NPP Web Manager</h1><div class="sub">Dành cho nhà phân phối Eurohouse: từ đăng nhập, xử lý đơn hàng, kho, công nợ đến hoá đơn và báo cáo</div></div>
<img class="shot" src="${IMG('tq-tong-quan')}"><div class="meta"><div><b>Phiên bản 1.0</b> · 01/12/2026 · ${LINKS.web.replace('https://', '')}</div><div class="slogan">${esc(BRAND.slogan.toUpperCase())}</div></div></section>`;

html += `<section class="page"><h2 class="toc">Mục lục</h2>`;
CHAPTERS.forEach((c, i) => { html += `<div class="toc-row"><span class="n">${i + 1}</span><span class="t">${esc(c.title)}</span></div>`; });
html += `<div class="toc-row"><span class="n">?</span><span class="t">Câu hỏi thường gặp</span></div>
<div class="tips" style="margin-top:5mm"><b>Cách dùng tài liệu này.</b><ul><li>Mỗi phần có các bước đánh số; trên ảnh chụp màn hình, các vòng tròn cam ①②③ chỉ đúng nơi cần bấm hoặc nhập.</li><li>Dữ liệu trong ảnh (tên xưởng, khách hàng, số tiền) là dữ liệu minh hoạ.</li><li>Có kèm video hướng dẫn từng thao tác để xem cùng tài liệu.</li><li>Trang web chạy tốt nhất trên Chrome hoặc Edge, màn hình máy tính; riêng mục Quét mã nên dùng điện thoại.</li></ul></div></section>`;

CHAPTERS.forEach((c, ci) => {
  html += `<section class="page"><div class="ch-head"><div class="n">${ci + 1}</div><h2>${esc(c.title)}</h2></div><p class="lead">${esc(c.lead)}</p>`;
  if (c.id === 'dang-nhap') html += `<div class="url"><img src="${IMG('qr-web')}"><div><h3>Địa chỉ truy cập</h3><span>${LINKS.web.replace('https://', '')}</span><div style="color:#667085;margin-top:1mm">Quét mã QR hoặc gõ địa chỉ vào trình duyệt máy tính.</div></div></div>`;
  const tipsHtml = c.tips?.length ? `<div class="tips"><b>Lưu ý</b><ul>${c.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>` : '';
  c.parts.forEach((p, pi) => {
    const last = pi === c.parts.length - 1;
    // bước cuối đi cùng khung Lưu ý để khung này không bao giờ đứng một mình trên một trang
    html += last && tipsHtml ? `<div class="keep">${partHtml(p, pi + 1)}${tipsHtml}</div>` : partHtml(p, pi + 1);
  });
  html += `</section>`;
});

html += `<section class="page"><div class="ch-head"><div class="n">?</div><h2>Câu hỏi thường gặp</h2></div>`;
FAQ.forEach(([q, a]) => { html += `<div class="faq"><b>${esc(q)}</b>${esc(a)}</div>`; });
html += `</section><section class="page back"><img src="${LOGO}"><h3>Cần hỗ trợ thêm?</h3><p>Liên hệ Eurohouse hoặc người phụ trách khu vực của anh chị.</p><p class="sl" style="letter-spacing:3pt;color:#FFD09C;font-weight:700;margin-top:10mm">${esc(BRAND.slogan.toUpperCase())}</p></section></body></html>`;

fs.mkdirSync(path.join(ROOT, 'build'), { recursive: true });
const htmlPath = path.join(ROOT, 'build', 'guide.html');
fs.writeFileSync(htmlPath, html);
const b = await chromium.launch({ channel: 'msedge' });
const p = await b.newPage();
await p.goto(pathToFileURL(htmlPath).href, { waitUntil: 'load' });
await p.waitForTimeout(1500);
const out = path.join(ROOT, 'pdf', 'Eurohouse-Huong-dan-su-dung-NPP-Web-Manager.pdf');
fs.mkdirSync(path.dirname(out), { recursive: true });
await p.pdf({
  path: out, format: 'A4', printBackground: true, displayHeaderFooter: true, margin: { top: '0', bottom: '0' },
  headerTemplate: '<span></span>',
  footerTemplate: '<div style="width:100%;font-size:8px;color:#98A2B3;text-align:center;font-family:Arial">Eurohouse · Hướng dẫn sử dụng NPP Web Manager · trang <span class="pageNumber"></span>/<span class="totalPages"></span></div>',
});
await b.close();
console.log('OK', out, (fs.statSync(out).size / 1e6).toFixed(1) + ' MB');
