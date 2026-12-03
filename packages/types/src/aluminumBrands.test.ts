import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EUROHOUSE_BRAND,
  listBrandChoices,
  normalizeAluminumProfile,
  normalizeQuotationBrand,
  resolveBrandOptions,
} from './aluminumBrands.js';

test('default profile is Eurohouse only', () => {
  assert.deepEqual(normalizeAluminumProfile(undefined), { eurohouse: true, others: [] });
  assert.deepEqual(normalizeAluminumProfile('rác'), { eurohouse: true, others: [] });
});

test('other brands are trimmed, deduplicated and capped', () => {
  const profile = normalizeAluminumProfile({
    eurohouse: true,
    others: [
      { name: '  Xingfa ', colors: ['Trắng', ' trắng ', 'Đen', ''], systems: ['Hệ 55', 'Hệ 55'], doorTypes: ['Cửa 2 cánh'] },
      { name: 'xingfa', colors: ['Xám'] },
      { name: '', colors: ['Bỏ'] },
      { name: 'Eurohouse', colors: ['Bỏ'] },
    ],
  });
  assert.equal(profile.others.length, 1);
  assert.deepEqual(profile.others[0], { name: 'Xingfa', colors: ['Trắng', 'Đen'], systems: ['Hệ 55'], doorTypes: ['Cửa 2 cánh'] });
});

test('profile must keep at least one brand', () => {
  assert.deepEqual(normalizeAluminumProfile({ eurohouse: false, others: [] }), { eurohouse: true, others: [] });
  const only = normalizeAluminumProfile({ eurohouse: false, others: [{ name: 'Việt Pháp', colors: [], systems: [], doorTypes: [] }] });
  assert.equal(only.eurohouse, false);
  assert.deepEqual(listBrandChoices(only), ['Việt Pháp']);
});

test('limits: 10 brands, 40 values each, 60 chars each', () => {
  const others = Array.from({ length: 14 }, (_, i) => ({ name: `H${i}`, colors: Array.from({ length: 50 }, (_, j) => `C${j}`), systems: [], doorTypes: [] }));
  const profile = normalizeAluminumProfile({ eurohouse: true, others });
  assert.equal(profile.others.length, 10);
  assert.equal(profile.others[0].colors.length, 40);
  assert.equal(normalizeAluminumProfile({ others: [{ name: 'x'.repeat(100) }] }).others[0].name.length, 60);
});

test('brand choices list Eurohouse first', () => {
  const profile = normalizeAluminumProfile({ eurohouse: true, others: [{ name: 'Xingfa' }] });
  assert.deepEqual(listBrandChoices(profile), [EUROHOUSE_BRAND, 'Xingfa']);
});

test('resolveBrandOptions: Eurohouse means built-in lists, other means user lists', () => {
  const profile = normalizeAluminumProfile({ others: [{ name: 'Xingfa', colors: ['Trắng'], systems: ['Hệ 55'], doorTypes: ['Cửa lùa'] }] });
  assert.deepEqual(resolveBrandOptions(profile, 'Eurohouse'), { isEurohouse: true, colors: [], systems: [], doorTypes: [] });
  assert.deepEqual(resolveBrandOptions(profile, 'xingfa'), { isEurohouse: false, colors: ['Trắng'], systems: ['Hệ 55'], doorTypes: ['Cửa lùa'] });
  assert.deepEqual(resolveBrandOptions(profile, 'Không có'), { isEurohouse: false, colors: [], systems: [], doorTypes: [] });
});

test('normalizeQuotationBrand defaults to Eurohouse and trims', () => {
  assert.equal(normalizeQuotationBrand(undefined), 'Eurohouse');
  assert.equal(normalizeQuotationBrand('  '), 'Eurohouse');
  assert.equal(normalizeQuotationBrand(' Xingfa '), 'Xingfa');
  assert.equal(normalizeQuotationBrand('eurohouse'), 'Eurohouse');
});
