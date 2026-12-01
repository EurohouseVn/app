import { record } from './rec.mjs';
const clip = async (page, h) => {
  h.step('mo-bang-gia'); await h.wait(900);
  await h.tap(page.getByRole('link', { name: 'Bảng giá màu' })); await h.wait(2000);
  await h.shot('gia-trang', [{ at: page.getByRole('link', { name: 'Bảng giá màu' }), n: 1, side: 'right' }, { at: 'Giá bó nguyên (đ/kg)', n: 2, side: 'right', box: false }, { at: 'Giá nhôm trần (đ/kg)', n: 3, side: 'right', box: false }]);
  h.step('nhap-gia');
  const rows = [['Màu Café Metalic', '64500', '60500'], ['Màu Xám Ngọc Trai', '65000', '61000'], ['Màu Vân gỗ Cẩm Lai', '71000', '67000']];
  for (const [c, a, b] of rows) {
    await h.type(page.getByLabel('Giá bó nguyên ' + c), a, 60); await h.type(page.getByLabel('Giá nhôm trần ' + c), b, 60);
  }
  await h.wait(500);
  await h.shot('gia-da-nhap', [{ at: page.getByLabel('Giá bó nguyên Màu Café Metalic'), n: 1, side: 'left' }, { at: page.getByLabel('Giá nhôm trần Màu Café Metalic'), n: 2, side: 'right' }, { at: 'Lưu bảng giá', n: 3, side: 'right', up: 0 }]);
  h.step('luu');
  await h.tap('Lưu bảng giá'); await h.wait(2000);
  await h.shot('gia-da-luu', [{ at: page.getByText('Đã lưu bảng giá', { exact: false }), n: 1, side: 'right' }]);
  h.step('ket-qua'); await h.wait(1200);
};
clip.warm = async (page, h) => { await h.go('/'); await h.wait(3000); };
await record('s04-giamau', clip);
