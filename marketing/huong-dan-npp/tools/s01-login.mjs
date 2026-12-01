import { record } from './rec.mjs';
const clip = async (page, h) => {
  h.step('mo-trang'); await h.wait(1800);
  await h.shot('login-man-hinh', [{ at: page.locator('h2', { hasText: 'Đăng nhập' }), n: 1, side: 'left', box: false }]);
  h.step('nhap-email');
  const em = page.locator('input').nth(0), pw = page.locator('input').nth(1);
  await h.type(em, 'npp@eurohouse.vn', 60); await h.wait(500);
  h.step('nhap-mat-khau');
  await h.type(pw, 'Eurohouse@2026', 60); await h.wait(500);
  await h.tap(page.getByTitle('Hiện mật khẩu')); await h.wait(900);
  await h.shot('login-da-nhap', [{ at: em, up: 1, n: 1, side: 'left' }, { at: pw, up: 1, n: 2, side: 'left' }, { at: page.getByTitle('Ẩn mật khẩu'), n: 3, side: 'below', box: false }, { at: page.getByText('Vào hệ thống'), n: 4, side: 'right' }]);
  h.step('vao-he-thong');
  await h.tap('Vào hệ thống'); await h.wait(3800);
  h.step('tong-quan'); await h.wait(1500);
  await h.saveState(process.env.TEMP + '/eh-guide/npp-state.json');
};
clip.warm = async (page, h) => { await h.go('/'); await h.wait(2500); };
await record('s01-login', clip, { auth: false });
