import assert from 'node:assert/strict';
import test from 'node:test';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { FinanceService } from './finance.service';

type Debt = { id: string; amount: number; paidAmount: number; status: string; direction: string; partnerName: string; nppOrgId: string };

function fake(debt: Debt) {
  const state = { debt: { ...debt }, cash: [] as Array<{ amount: number; debtId: string | null }> };
  const tx = {
    cashTransaction: {
      create: async ({ data }: { data: { amount: number; debtId: string | null; code: string; type: string; method: string; category: string; partnerName: string; note: string } }) => {
        state.cash.push({ amount: data.amount, debtId: data.debtId });
        return { ...data, id: 'c1', projectId: null, transDate: new Date(), createdAt: new Date() };
      },
    },
    debt: {
      findUnique: async () => ({ ...state.debt }),
      update: async ({ data }: { data: { paidAmount: number; status: string } }) => { Object.assign(state.debt, data); return state.debt; },
      updateMany: async ({ where, data }: { where: { paidAmount?: number }; data: { paidAmount: number; status: string } }) => {
        if (where.paidAmount !== undefined && where.paidAmount !== state.debt.paidAmount) return { count: 0 };
        Object.assign(state.debt, data); return { count: 1 };
      },
    },
  };
  const prisma = { ...tx, $transaction: async (cb: (t: typeof tx) => unknown) => cb(tx), cashTransaction: { ...tx.cashTransaction, count: async () => 0 } };
  return { service: new FinanceService(prisma as never), state };
}

const base: Debt = { id: 'd1', amount: 6_000_000, paidAmount: 0, status: 'OPEN', direction: 'RECEIVABLE', partnerName: 'Xưởng A', nppOrgId: 'npp1' };

test('ghi nhận trả một phần: còn lại giảm, trạng thái PARTIAL', async () => {
  const { service, state } = fake(base);
  await service.payNppDebt('d1', { amount: 2_000_000 }, 'npp1', 'u1');
  assert.equal(state.debt.paidAmount, 2_000_000);
  assert.equal(state.debt.status, 'PARTIAL');
});

test('trả đúng số còn lại thì PAID', async () => {
  const { service, state } = fake({ ...base, paidAmount: 5_000_000, status: 'PARTIAL' });
  await service.payNppDebt('d1', { amount: 1_000_000 }, 'npp1', 'u1');
  assert.equal(state.debt.paidAmount, 6_000_000);
  assert.equal(state.debt.status, 'PAID');
});

test('trả quá số nợ còn lại bị từ chối, không ghi phiếu thu, không đổi công nợ', async () => {
  const { service, state } = fake({ ...base, paidAmount: 5_000_000, status: 'PARTIAL' });
  await assert.rejects(() => service.payNppDebt('d1', { amount: 1_000_001 }, 'npp1', 'u1'), (e: unknown) => e instanceof BadRequestException && /lớn hơn công nợ còn lại/.test((e as Error).message));
  assert.equal(state.cash.length, 0);
  assert.equal(state.debt.paidAmount, 5_000_000);
});

test('công nợ đã trả đủ thì không nhận thêm', async () => {
  const { service, state } = fake({ ...base, paidAmount: 6_000_000, status: 'PAID' });
  await assert.rejects(() => service.payNppDebt('d1', { amount: 1 }, 'npp1', 'u1'), (e: unknown) => e instanceof BadRequestException && /đã được thanh toán đủ/.test((e as Error).message));
  assert.equal(state.cash.length, 0);
});

test('số tiền không hợp lệ (0, âm, lẻ, không phải số) bị từ chối', async () => {
  for (const amount of [0, -5, 1.5, Number.NaN]) {
    const { service, state } = fake(base);
    await assert.rejects(() => service.payNppDebt('d1', { amount }, 'npp1', 'u1'), BadRequestException);
    assert.equal(state.cash.length, 0);
  }
});

test('NPP khác không ghi nhận được công nợ này', async () => {
  const { service } = fake(base);
  await assert.rejects(() => service.payNppDebt('d1', { amount: 1000 }, 'npp-khac', 'u1'), NotFoundException);
});

const NPP_PRIVATE = [{ debt: { is: { factoryOrgId: { not: null } } } }, { createdBy: { is: { role: 'NPP' } } }];

test('company cash ledger excludes receipts on NPP-internal debts and NPP-entered rows', async () => {
  let where: any;
  const prisma = { cashTransaction: { findMany: async (a: any) => { where = a.where; return []; } } };
  await new FinanceService(prisma as never).listCashTransactions({});
  assert.deepEqual(where.NOT, NPP_PRIVATE);
});

test('company monthly P&L excludes NPP resale orders and NPP-private cash rows', async () => {
  const wheres: Record<string, any> = {};
  const prisma = {
    order: { findMany: async (a: any) => { wheres.order = a.where; return []; } },
    cashTransaction: { findMany: async (a: any) => { wheres.cash = a.where; return []; } },
    material: { findMany: async () => [] },
  };
  await new FinanceService(prisma as never).monthlyPnL(3);
  assert.deepEqual(wheres.order.OR, [{ nppOrgId: null }, { sourceType: { in: ['ADMIN_TO_NPP', 'NPP_TO_ADMIN'] } }]);
  assert.deepEqual(wheres.cash.NOT, NPP_PRIVATE);
});
