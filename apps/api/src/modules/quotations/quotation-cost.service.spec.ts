import assert from 'node:assert/strict';
import test from 'node:test';
import { QuotationCostService } from './quotation-cost.service';
import { QuotationsService } from './quotations.service';

const user = { sub: 'u1', role: 'FACTORY', organizationId: 'factory-1' } as never;
const colors = [{ code: 'CAFE_METALIC', name: 'Màu Café Metalic' }, { code: 'XAM_RITA', name: 'Màu Xám Rita (dự án)' }];

function build(options: { org?: Record<string, unknown>; prices?: Array<Record<string, unknown>>; rows?: unknown[]; issues?: string[] } = {}) {
  const orgs: Record<string, Record<string, unknown>> = {
    'factory-1': { id: 'factory-1', type: 'FACTORY', managedByNppId: 'npp-1', aluminumProfile: null, ...options.org },
    'npp-1': { id: 'npp-1', type: 'NPP', managedByNppId: null, aluminumProfile: null },
  };
  const queries: Array<Record<string, unknown>> = [];
  const prisma = {
    organization: { findUnique: async ({ where }: { where: { id: string } }) => orgs[where.id] ?? null },
    nppColorPrice: { findMany: async (args: Record<string, unknown>) => { queries.push(args); return options.prices ?? []; } },
  };
  const bom = {
    estimateAluminum: async () => ({
      rows: options.rows ?? [{ systemName: 'Hệ Ecento 70', colorCode: 'CAFE_METALIC', usedKg: 18, orderKg: 21.6, bars: 2 }],
      issues: options.issues ?? [],
    }),
  };
  const quotations = new QuotationsService(prisma as never, bom as never, {} as never);
  const service = new QuotationCostService(prisma as never, bom as never, { colors: async () => colors } as never, quotations);
  return { service, queries };
}

const d1 = { name: 'D1', system: 'Hệ Ecento 70', doorType: 'Cửa 1 cánh', templateId: 'tpl', color: 'Màu Café Metalic', widthMm: 1200, heightMm: 2200, quantity: 1, pricePerM2: 2_800_000, includesAccessories: true };
const input = { items: [d1], accessoryCost: 1_000_000, laborCost: 300_000, installCost: 200_000, depreciation: 0, profitPct: 0 };

test('Eurohouse: kg from the formula engine times the NPP color price, plus accessories, gives cost and suggestions', async () => {
  const { service, queries } = build({ prices: [{ colorCode: 'CAFE_METALIC', bundlePricePerKg: 110_000, barePricePerKg: 100_000 }] });
  const result = await service.estimate(input, user, true);
  assert.equal(result.brand, 'Eurohouse');
  assert.equal(result.summary.complete, true);
  assert.equal(result.aluminum[0].pricePerKg, 100_000);
  assert.equal(result.aluminum[0].kg, 21.6);
  assert.equal(result.summary.aluminumAmount, 2_160_000);
  assert.equal(result.summary.totalCost, 2_160_000 + 1_000_000 + 300_000 + 200_000);
  assert.equal(result.summary.suggestions.length, 3);
  assert.deepEqual((queries[0].where as { nppOrgId: string }), { nppOrgId: 'npp-1' });
});

test('Eurohouse: falls back to the bundle price when the bare price is empty, and says so', async () => {
  const { service } = build({ prices: [{ colorCode: 'CAFE_METALIC', bundlePricePerKg: 110_000, barePricePerKg: 0 }] });
  const result = await service.estimate(input, user, true);
  assert.equal(result.aluminum[0].pricePerKg, 110_000);
  assert.ok(result.notes.some((note) => /bó nguyên/.test(note)));
});

test('Eurohouse: no price for the color means no guess', async () => {
  const { service } = build({ prices: [{ colorCode: 'XAM_RITA', bundlePricePerKg: 1, barePricePerKg: 1 }] });
  const result = await service.estimate(input, user, true);
  assert.equal(result.summary.complete, false);
  assert.equal(result.summary.totalCost, null);
  assert.match(result.summary.missing[0], /Màu Café Metalic/);
});

test('Eurohouse: a workshop without an NPP link or without formula access is told what is missing', async () => {
  const noNpp = build({ org: { managedByNppId: null } });
  const a = await noNpp.service.estimate(input, user, true);
  assert.equal(a.summary.complete, false);
  assert.ok(a.summary.missing.some((m) => /NPP/.test(m)));
  const locked = build({ prices: [{ colorCode: 'CAFE_METALIC', bundlePricePerKg: 0, barePricePerKg: 100_000 }] });
  const b = await locked.service.estimate(input, user, false);
  assert.equal(b.summary.complete, false);
  assert.ok(b.summary.missing.some((m) => /công thức/i.test(m)));
  assert.deepEqual(b.aluminum, []);
});

test('Eurohouse: formula issues (item without template) block the total', async () => {
  const { service } = build({ prices: [{ colorCode: 'CAFE_METALIC', bundlePricePerKg: 0, barePricePerKg: 100_000 }], issues: ['Có bộ cửa chưa chọn mẫu công thức.'] });
  const result = await service.estimate(input, user, true);
  assert.equal(result.summary.totalCost, null);
  assert.deepEqual(result.summary.missing, ['Có bộ cửa chưa chọn mẫu công thức.']);
});

test('NPP users price from their own organization', async () => {
  const { service, queries } = build({ prices: [{ colorCode: 'CAFE_METALIC', bundlePricePerKg: 0, barePricePerKg: 100_000 }] });
  await service.estimate(input, { sub: 'n', role: 'NPP', organizationId: 'npp-1' } as never, true);
  assert.deepEqual(queries[0].where, { nppOrgId: 'npp-1' });
});

test('other brand: uses the kg per m² and price per kg the user typed in the workshop profile', async () => {
  const profile = { eurohouse: true, others: [{ name: 'Xingfa', colors: ['Đen'], systems: ['Hệ 55'], doorTypes: ['Cửa lùa'], kgPerM2: 8, pricePerKg: 95_000 }] };
  const { service } = build({ org: { aluminumProfile: profile } });
  const item = { ...d1, color: 'Đen', system: 'Hệ 55', templateId: undefined, widthMm: 2000, heightMm: 2000, quantity: 2 };
  const result = await service.estimate({ ...input, aluminumBrand: 'Xingfa', items: [item] }, user, false);
  assert.equal(result.brand, 'Xingfa');
  assert.equal(result.aluminum[0].kg, 64);
  assert.equal(result.summary.aluminumAmount, 64 * 95_000);
  assert.equal(result.summary.complete, true);
});

test('other brand without kg per m² or price per kg reports missing data instead of guessing', async () => {
  const profile = { eurohouse: true, others: [{ name: 'Xingfa', colors: [], systems: [], doorTypes: [] }] };
  const { service } = build({ org: { aluminumProfile: profile } });
  const result = await service.estimate({ ...input, aluminumBrand: 'Xingfa', items: [{ ...d1, templateId: undefined }] }, user, false);
  assert.equal(result.summary.complete, false);
  assert.equal(result.summary.totalCost, null);
  assert.ok(result.summary.missing.some((m) => /kg nhôm/.test(m)));
  assert.ok(result.summary.missing.some((m) => /đơn giá/i.test(m)));
});

test('extra products are counted as accessory cost', async () => {
  const { service } = build({ prices: [{ colorCode: 'CAFE_METALIC', bundlePricePerKg: 0, barePricePerKg: 100_000 }] });
  const result = await service.estimate({ ...input, accessoryCost: 0, extraProducts: [{ name: 'Tay nắm', unit: 'bộ', quantity: 2, unitPrice: 400_000, totalPrice: 800_000 }] }, user, true);
  assert.equal(result.summary.accessoriesCost, 800_000);
});
