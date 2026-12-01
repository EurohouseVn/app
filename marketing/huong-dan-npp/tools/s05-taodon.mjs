import { record } from './rec.mjs';
const clip = async (page, h) => {
  h.step('mo-don'); await h.wait(900);
  await h.tap(page.getByRole('link', { name: 'Đơn hàng' })); await h.wait(2000);
  await h.shot('don-danh-sach', [{ at: page.getByRole('link', { name: 'Đơn hàng' }), n: 1, side: 'right' }, { at: 'Tạo đơn cho CSSX', n: 2, side: 'left', up: 0 }]);
  h.step('bam-tao');
  await h.tap('Tạo đơn cho CSSX'); await h.wait(2200);
  h.step('chon-xuong');
  const sel = page.locator('select');
  await sel.nth(0).selectOption({ label: 'Xưởng Nhôm Kính Hùng Phát (CSSX-092093B63D6B)' }); await h.wait(500);
  await sel.nth(1).selectOption({ label: 'Màu Xám Ngọc Trai' }); await h.wait(700);
  await h.shot('don-chon-xuong', [{ at: sel.nth(0), n: 1, side: 'left' }, { at: sel.nth(1), n: 2, side: 'left' }]);
  h.step('chon-thanh');
  await h.type(page.getByPlaceholder('Ví dụ: C3300, Hệ 55...'), 'E70', 90); await h.wait(900);
  for (const [code, n] of [['E70KD', 4], ['E70D110', 5], ['E70NK', 2]]) {
    const plus = page.getByLabel('Tăng ' + code);
    for (let i = 0; i < n; i++) { await h.tap(plus); await h.wait(120); }
  }
  await h.wait(600);
  await h.shot('don-chon-thanh', [{ at: page.getByPlaceholder('Ví dụ: C3300, Hệ 55...'), n: 1, side: 'left' }, { at: page.getByLabel('Tăng E70KD'), n: 2, side: 'right' }, { at: page.getByLabel('Giảm E70KD'), n: 3, side: 'left' }]);
  h.step('tong-hop');
  await h.scroll(700, 1200); await h.wait(700);
  await h.type(page.getByPlaceholder('Thời gian giao, người nhận...'), 'Giao trước 10h sáng mai, anh Hùng nhận', 40); await h.wait(500);
  await h.shot('don-tong-hop', [{ at: 'Tổng hợp đơn', n: 1, side: 'left', box: false }, { at: page.getByPlaceholder('Thời gian giao, người nhận...'), n: 2, side: 'left' }, { at: 'Tạo đơn và chuyển sang chuẩn bị giao', n: 3, side: 'right', up: 0 }]);
  h.step('tao-don');
  await h.tap('Tạo đơn và chuyển sang chuẩn bị giao'); await h.wait(3500);
  await h.shot('don-da-tao', [{ at: page.locator('tbody tr').first(), n: 1, side: 'left' }]);
  h.step('ket-qua'); await h.wait(1500);
};
clip.warm = async (page, h) => { await h.go('/'); await h.wait(3000); };
await record('s05-taodon', clip);
