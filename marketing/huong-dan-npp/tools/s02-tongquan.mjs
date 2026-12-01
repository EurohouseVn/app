import { record } from './rec.mjs';
const clip = async (page, h) => {
  h.step('tong-quan'); await h.wait(1500);
  await h.shot('tq-tong-quan', [
    { at: page.locator('aside.npp-sidebar'), n: 1, side: 'right', dx: 6, dy: 400 },
    { at: page.locator('.npp-user-card'), n: 2, side: 'right' },
    { at: 'Tổng đơn hàng', up: 1, n: 3, side: 'left' },
    { at: 'Công nợ còn mở', up: 1, n: 4, side: 'left' },
  ]);
  h.step('menu');
  await page.mouse.move(120, 520);
  for (let i = 0; i < 40; i++) { await page.mouse.wheel(0, 14); await page.waitForTimeout(24); }
  await h.wait(900);
  await h.shot('tq-menu-duoi', [{ at: page.getByRole('link', { name: 'Tài khoản' }), n: 1, side: 'right' }, { at: page.locator('button.npp-logout'), n: 2, side: 'right' }]);
  for (let i = 0; i < 40; i++) { await page.mouse.wheel(0, -14); await page.waitForTimeout(16); }
  h.step('so-lieu'); await h.wait(500);
  await h.scroll(420, 1300); await h.wait(1200);
  h.step('cuoi'); await h.wait(600);
};
clip.warm = async (page, h) => { await h.go('/'); await h.wait(3000); };
await record('s02-tongquan', clip);
