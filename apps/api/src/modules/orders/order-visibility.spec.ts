import assert from 'node:assert/strict';
import test from 'node:test';
import { isNppResaleOrder, redactNppResaleForCompany } from './order-visibility';

const resale = () => ({
  id: 'o1', code: 'ORD-20261203-001', sourceType: 'FACTORY', status: 'DELIVERED',
  nppOrgId: 'npp1', nppName: 'NPP An Phát', factoryOrgId: 'fac1', factoryName: 'Xưởng Bình', dealerName: 'Đại lý X',
  customerName: 'Nguyễn Văn A', customerPhone: '0901234567', deliveryAddress: '12 Lê Lợi',
  note: 'giao sáng', accessoriesNote: 'kèm 2 bộ khoá', dueNote: 'trả 30 ngày', pricingNote: 'giảm 2%',
  customerCode: 'KH01', invoiceNo: 'HD-1', poNo: 'PO-1',
  totalKg: 120, theoreticalTotalKg: 118, actualTotalKg: 121,
  totalAmount: 14_520_000, finalUnitPricePerKg: 120_000, pricingDiscountAmount: 100_000, pricingSurchargeAmount: 50_000,
  pricingStatus: 'FINALIZED',
  createdBy: { displayName: 'Bình', phone: '0911', email: 'b@x.vn', organization: { name: 'Xưởng Bình' } },
  factoryOrg: { name: 'Xưởng Bình', phone: '0911' },
  nppOrg: { name: 'NPP An Phát' },
  items: [{ id: 'i1', productCode: 'E70D110', productName: 'Đố 110', colorCode: 'XAM_NGOC_TRAI', quantity: 10, unit: 'cây', totalKg: 60, theoreticalTotalKg: 59, unitPrice: 100_000, totalPrice: 6_000_000, profile: { code: 'E70D110' } }],
  colorWeighings: [{ id: 'w1', colorCode: 'XAM_NGOC_TRAI', basis: 'BARE', actualKg: 60, unitPricePerKg: 120_000, amount: 7_200_000 }],
  histories: [{ id: 'h1', status: 'DELIVERED', note: 'đơn giá 120.000', createdAt: '2026-12-03' }],
});

test('đơn NPP bán xuống xưởng là đơn bán lại; đơn công ty bán cho NPP thì không', () => {
  assert.equal(isNppResaleOrder(resale()), true);
  assert.equal(isNppResaleOrder({ ...resale(), sourceType: 'NPP' }), true);
  assert.equal(isNppResaleOrder({ ...resale(), sourceType: 'ADMIN_TO_NPP' }), false);
  assert.equal(isNppResaleOrder({ ...resale(), sourceType: 'NPP_TO_ADMIN' }), false);
  assert.equal(isNppResaleOrder({ ...resale(), nppOrgId: null }), false);
});

test('bản gửi cho công ty giữ sản lượng, bỏ giá, khách và ghi chú', () => {
  const out = redactNppResaleForCompany(resale());
  assert.equal(out.code, 'ORD-20261203-001');
  assert.equal(out.status, 'DELIVERED');
  assert.equal(out.nppName, 'NPP An Phát');
  assert.equal(out.totalKg, 120);
  assert.equal(out.actualTotalKg, 121);
  assert.equal(out.items[0].quantity, 10);
  assert.equal(out.items[0].totalKg, 60);
  assert.equal(out.items[0].colorCode, 'XAM_NGOC_TRAI');
  assert.equal(out.colorWeighings[0].actualKg, 60);

  assert.equal(out.totalAmount, 0);
  assert.equal(out.finalUnitPricePerKg, null);
  assert.equal(out.pricingDiscountAmount, 0);
  assert.equal(out.pricingSurchargeAmount, 0);
  for (const f of ['customerName', 'customerPhone', 'deliveryAddress', 'note', 'accessoriesNote', 'dueNote', 'pricingNote', 'customerCode', 'invoiceNo', 'poNo', 'factoryName', 'dealerName']) {
    assert.equal((out as any)[f], '', f);
  }
  assert.equal(out.items[0].unitPrice, 0);
  assert.equal(out.items[0].totalPrice, 0);
  assert.equal(out.colorWeighings[0].unitPricePerKg, 0);
  assert.equal(out.colorWeighings[0].amount, 0);
  assert.equal(out.histories[0].note, '');
  assert.equal(out.histories[0].status, 'DELIVERED');
  assert.equal(out.factoryOrg, null);
  assert.equal(out.factoryOrgId, null);
  assert.equal(out.createdBy, null);
});

test('không có chuỗi nhạy cảm nào còn sót trong bản gửi cho công ty', () => {
  const text = JSON.stringify(redactNppResaleForCompany(resale()));
  for (const secret of ['Nguyễn Văn A', '0901234567', 'Lê Lợi', '14520000', '120000', '7200000', 'Xưởng Bình', 'giảm 2%']) {
    assert.equal(text.includes(secret), false, secret);
  }
});

test('không sửa đối tượng gốc', () => {
  const src = resale();
  redactNppResaleForCompany(src);
  assert.equal(src.customerName, 'Nguyễn Văn A');
  assert.equal(src.items[0].unitPrice, 100_000);
});
