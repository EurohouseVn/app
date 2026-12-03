import test from 'node:test';
import assert from 'node:assert/strict';
import { itemsForBrandChange, brandFieldOptions } from './quoteBrand.ts';

const profile = { eurohouse: true, others: [{ name: 'Xingfa', colors: ['Trắng', 'Đen'], systems: ['Hệ 55'], doorTypes: ['Cửa lùa 2 cánh'] }] };
const euItem = { name: 'D1', color: 'Màu Café Metalic', system: 'Hệ Ecento 70', doorType: 'Cửa 1 cánh 110', templateId: 'tpl-1', widthMm: 1000, heightMm: 2000, quantity: 1, pricePerM2: 1 };

test('switching to another brand clears Eurohouse-only selections and formula', () => {
  const [item] = itemsForBrandChange([euItem], profile, 'Xingfa');
  assert.equal(item.color, '');
  assert.equal(item.system, '');
  assert.equal(item.doorType, '');
  assert.equal(item.templateId, undefined);
  assert.equal(item.widthMm, 1000);
});

test('values already valid for the new brand are kept', () => {
  const [item] = itemsForBrandChange([{ ...euItem, color: 'Đen', system: 'Hệ 55', doorType: 'Cửa lùa 2 cánh', templateId: undefined }], profile, 'Xingfa');
  assert.equal(item.color, 'Đen');
  assert.equal(item.system, 'Hệ 55');
  assert.equal(item.doorType, 'Cửa lùa 2 cánh');
});

test('switching back to Eurohouse restores defaults for emptied fields', () => {
  const [item] = itemsForBrandChange([{ ...euItem, color: 'Đen', system: 'Hệ 55', doorType: 'Cửa lùa' }], profile, 'Eurohouse');
  assert.equal(item.color, 'Màu Café Metalic');
  assert.equal(item.system, 'Hệ Ecento 70');
  assert.equal(item.doorType, 'Cửa 1 cánh 110');
});

test('brandFieldOptions returns user lists for other brands and null for Eurohouse', () => {
  assert.equal(brandFieldOptions(profile, 'Eurohouse'), null);
  assert.deepEqual(brandFieldOptions(profile, 'Xingfa'), { colors: ['Trắng', 'Đen'], systems: ['Hệ 55'], doorTypes: ['Cửa lùa 2 cánh'] });
});
