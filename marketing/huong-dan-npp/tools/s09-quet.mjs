import { record } from './rec.mjs';
const clip = async (page, h) => {
  h.step('mo-quet'); await h.wait(900);
  await h.tap(page.getByRole('link', { name: 'Quét mã' })); await h.wait(2200);
  await h.shot('quet-tong', [{ at: page.locator('section.npp-content button', { hasText: 'Tra cứu' }).first(), n: 1, side: 'right' }, { at: page.locator('section.npp-content button', { hasText: 'Kiểm kê' }).first(), n: 2, side: 'right' }, { at: page.locator('section.npp-content button', { hasText: 'Bật camera' }).first(), n: 3, side: 'right' }]);
  h.step('che-do');
  for (const m of ['Nhập', 'Xuất', 'Kiểm kê', 'Tra cứu']) { await h.tap(page.locator('section.npp-content button', { hasText: m }).first()); await h.wait(900); }
  h.step('mo-kiem-ke');
  await h.tap(page.getByRole('link', { name: 'Kiểm kê' })); await h.wait(2200);
  await h.type(page.locator('label', { hasText: /^Tên đợt/ }).locator('input'), 'Kiểm kê cuối tháng 11', 60); await h.wait(500);
  await h.shot('kk-mo-dot', [{ at: page.locator('label', { hasText: /^Tên đợt/ }).locator('input'), up: 1, n: 1, side: 'left' }, { at: 'Mở đợt', n: 2, side: 'right', up: 0 }]);
  h.step('mo-dot');
  await h.tap('Mở đợt'); await h.wait(2500);
  await h.shot('kk-dot', [{ at: 'Các đợt gần đây', n: 1, side: 'left', box: false }, { at: page.getByText('Chỉ hiện dòng lệch'), n: 2, side: 'right', box: false }]);
  h.step('mo-phieu');
  await h.tap(page.getByRole('link', { name: 'Đọc phiếu' })); await h.wait(2200);
  await h.shot('dp-tong', [{ at: page.locator('label', { hasText: /^Loại phiếu/ }), n: 1, side: 'left' }, { at: page.locator('label', { hasText: /^Xưởng thợ gửi đơn/ }), n: 2, side: 'left' }, { at: 'Chọn ảnh', n: 3, side: 'right', up: 0 }, { at: 'Nhập tay (không ảnh)', n: 4, side: 'right', up: 0 }]);
  h.step('nhap-tay');
  await h.tap('Nhập tay (không ảnh)'); await h.wait(2000);
  await h.shot('dp-nhap-tay', []);
  h.step('ket-qua'); await h.wait(1200);
};
clip.warm = async (page, h) => { await h.go('/'); await h.wait(3000); };
await record('s09-quet', clip);
