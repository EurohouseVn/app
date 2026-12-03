import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_MARGINS, matchColorCode, summarizeCostEstimate, suggestPrices } from './costEstimate.js';

test('suggested prices add the margin on cost and round up to 1.000 đ', () => {
  assert.deepEqual(DEFAULT_MARGINS, [15, 25, 35]);
  assert.deepEqual(suggestPrices(10_000_000, [15, 25]), [
    { marginPct: 15, price: 11_500_000, profit: 1_500_000 },
    { marginPct: 25, price: 12_500_000, profit: 2_500_000 },
  ]);
  assert.equal(suggestPrices(1_234_567, [20])[0].price, 1_482_000);
  assert.equal(suggestPrices(1_234_567, [20])[0].profit, 247_433);
});

test('margins are cleaned: invalid or negative values dropped, capped at 300', () => {
  assert.deepEqual(suggestPrices(1000, [-5, NaN, 400, 10]).map((s) => s.marginPct), [300, 10]);
  assert.deepEqual(suggestPrices(0, [10]), []);
});

test('complete estimate adds aluminum, accessories and other costs, then suggests prices', () => {
  const result = summarizeCostEstimate({
    aluminum: [
      { key: 'a', label: 'Hệ Ecento 70 · Màu Café Metalic', kg: 20, pricePerKg: 100_000 },
      { key: 'b', label: 'Hệ 55 · Màu Xám', kg: 5.5, pricePerKg: 90_000 },
    ],
    accessoriesCost: 1_500_000,
    laborCost: 500_000,
    installCost: 300_000,
    depreciation: 0,
  });
  assert.equal(result.complete, true);
  assert.deepEqual(result.missing, []);
  assert.equal(result.aluminumKg, 25.5);
  assert.equal(result.aluminumAmount, 2_000_000 + 495_000);
  assert.equal(result.totalCost, 2_495_000 + 1_500_000 + 500_000 + 300_000);
  assert.equal(result.suggestions.length, 3);
  assert.equal(result.suggestions[0].price, Math.ceil(result.totalCost * 1.15 / 1000) * 1000);
});

test('missing unit price never gets guessed: no total, no suggestions, clear message', () => {
  const result = summarizeCostEstimate({
    aluminum: [{ key: 'a', label: 'Hệ 55 · Trắng', kg: 10, pricePerKg: null }, { key: 'b', label: 'Hệ 55 · Đen', kg: 4, pricePerKg: 0 }],
    accessoriesCost: 0, laborCost: 0, installCost: 0, depreciation: 0,
  });
  assert.equal(result.complete, false);
  assert.equal(result.totalCost, null);
  assert.deepEqual(result.suggestions, []);
  assert.equal(result.missing.length, 2);
  assert.match(result.missing[0], /Hệ 55 · Trắng/);
  assert.equal(result.aluminumKg, 14);
});

test('no aluminum rows at all is incomplete, not zero cost', () => {
  const result = summarizeCostEstimate({ aluminum: [], accessoriesCost: 100, laborCost: 0, installCost: 0, depreciation: 0 });
  assert.equal(result.complete, false);
  assert.equal(result.totalCost, null);
});

test('matchColorCode matches display names ignoring accents, case and the word Màu', () => {
  const colors = [{ code: 'CAFE_METALIC', name: 'Màu Café Metalic' }, { code: 'XAM_RITA', name: 'Màu Xám Rita (dự án)' }];
  assert.equal(matchColorCode('Màu Café Metalic', colors), 'CAFE_METALIC');
  assert.equal(matchColorCode('cafe metalic', colors), 'CAFE_METALIC');
  assert.equal(matchColorCode('CAFE_METALIC', colors), 'CAFE_METALIC');
  assert.equal(matchColorCode('Màu lạ', colors), null);
  assert.equal(matchColorCode('', colors), null);
});

test('extra missing reasons block the total even when every listed row has a price', () => {
  const result = summarizeCostEstimate({
    aluminum: [{ key: 'a', label: 'x', kg: 1, pricePerKg: 100 }],
    accessoriesCost: 0, laborCost: 0, installCost: 0, depreciation: 0,
    extraMissing: ['Có bộ cửa chưa chọn mẫu công thức.'],
  });
  assert.equal(result.complete, false);
  assert.equal(result.totalCost, null);
  assert.deepEqual(result.missing, ['Có bộ cửa chưa chọn mẫu công thức.']);
});
