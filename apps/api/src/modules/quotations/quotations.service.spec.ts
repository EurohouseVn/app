import assert from 'node:assert/strict';
import test from 'node:test';
import type { JwtUser } from '../../auth/current-user.decorator';
import { QuotationsService } from './quotations.service';

function user(overrides: Partial<JwtUser>): JwtUser {
  return {
    sub: 'user-own',
    email: 'user@example.test',
    displayName: 'Test user',
    role: 'FACTORY',
    organizationId: 'org-own',
    ...overrides,
  };
}

function serviceWithQuotationCapture() {
  const calls: Array<Record<string, unknown>> = [];
  const prisma = {
    quotation: {
      findMany: async (args: { where: Record<string, unknown> }) => {
        calls.push(args.where);
        return [];
      },
    },
  };
  return { service: new QuotationsService(prisma as never, {} as never, {} as never), calls };
}

test('CSSX quotation list ignores a forged creator filter', async () => {
  const { service, calls } = serviceWithQuotationCapture();
  await service.listQuotations({ createdById: 'user-other' }, user({ role: 'FACTORY' }));
  assert.equal(calls[0].createdById, 'user-own');
});

test('NPP quotation list is scoped to its own login', async () => {
  const { service, calls } = serviceWithQuotationCapture();
  await service.listQuotations({}, user({ role: 'NPP' }));
  assert.equal(calls[0].createdById, 'user-own');
});

test('Admin may explicitly filter quotations by creator', async () => {
  const { service, calls } = serviceWithQuotationCapture();
  await service.listQuotations({ createdById: 'user-other' }, user({ role: 'ADMIN' }));
  assert.equal(calls[0].createdById, 'user-other');
});

test('issuer profile is resolved from the organization of the requested login', async () => {
  const prisma = {
    user: {
      findUnique: async (args: { where: { id: string } }) => {
        assert.equal(args.where.id, 'factory-user');
        return {
          id: 'factory-user',
          email: 'xuong-a@example.test',
          displayName: 'Tài khoản xưởng A',
          phone: '0900000000',
          role: 'FACTORY',
          organizationId: 'factory-a',
          organization: {
            id: 'factory-a',
            code: 'CSSX-A',
            type: 'FACTORY',
            name: 'Xưởng A',
            productionName: 'NHÔM KÍNH XƯỞNG A',
            logoUrl: '/static/uploads/factory-a/logo.png',
            address: 'Địa chỉ A',
            phone: '0911111111',
            email: 'contact@xuong-a.test',
            fanpage: 'xuong-a.test',
            mainCategories: 'Nhôm kính dân dụng',
          },
        };
      },
    },
  };
  const service = new QuotationsService(prisma as never, {} as never, {} as never);
  const profile = await service.getNppProfile('factory-user');
  assert.equal(profile?.organizationId, 'factory-a');
  assert.equal(profile?.productionName, 'NHÔM KÍNH XƯỞNG A');
  assert.equal(profile?.logoUrl, '/static/uploads/factory-a/logo.png');
  assert.equal(profile?.phone, '0911111111');
});

test('profile updates are scoped to the current user organization', async () => {
  const updates: Array<Record<string, unknown>> = [];
  let organization = {
    id: 'factory-own',
    code: 'CSSX-OWN',
    type: 'FACTORY',
    name: 'Xưởng cũ',
    productionName: 'Xưởng cũ',
    logoUrl: '',
    address: '',
    phone: '',
    email: '',
    fanpage: '',
    mainCategories: '',
  };
  const prisma = {
    user: {
      findUnique: async () => ({
        id: 'user-own', email: 'own@example.test', displayName: 'Xưởng cũ', phone: '', role: 'FACTORY',
        organizationId: 'factory-own', organization,
      }),
    },
    organization: {
      update: async (args: { where: { id: string }; data: Record<string, string> }) => {
        updates.push(args as unknown as Record<string, unknown>);
        organization = { ...organization, ...args.data };
        return organization;
      },
    },
  };
  const service = new QuotationsService(prisma as never, {} as never, {} as never);
  const profile = await service.updateNppProfile('user-own', {
    productionName: '  NHÔM KÍNH MINH AN  ',
    logoUrl: ' /static/uploads/factory-own/logo.png ',
    organizationId: 'factory-other',
  });
  assert.deepEqual((updates[0].where as Record<string, unknown>), { id: 'factory-own' });
  assert.deepEqual(updates[0].data, {
    productionName: 'NHÔM KÍNH MINH AN',
    logoUrl: '/static/uploads/factory-own/logo.png',
    name: 'NHÔM KÍNH MINH AN',
  });
  assert.equal(profile?.organizationId, 'factory-own');
  assert.equal(profile?.productionName, 'NHÔM KÍNH MINH AN');
});

test('project order draft allows the same CSSX organization and resolves legacy quotation codes', async () => {
  const prisma = {
    project: {
      findUnique: async () => ({
        id: 'project-shared', ownerId: 'user-other', organizationId: 'org-own', quotationId: 'BG-LEGACY-01',
        name: 'Công trình chung', code: 'CT-01', customerName: 'Khách hàng', customerPhone: '0901', address: 'Hà Nội',
      }),
    },
    quotation: {
      findFirst: async (args: { where: { OR: Array<Record<string, string>> } }) => {
        assert.deepEqual(args.where.OR, [{ id: 'BG-LEGACY-01' }, { code: 'BG-LEGACY-01' }]);
        return {
          id: 'quotation-id', createdById: 'user-own',
          items: [{ templateId: 'formula-1', system: 'Hệ trượt quay', color: 'CAFE_METALIC' }],
        };
      },
    },
  };
  const quotationBom = {
    buildOrderItems: async () => [{ profileId: 'profile-1', productCode: 'TQ01', quantity: 2 }],
  };
  const service = new QuotationsService(prisma as never, quotationBom as never, {} as never);
  const draft = await service.createOrderDraftFromProject('project-shared', user({ sub: 'user-own', organizationId: 'org-own' }));
  assert.equal(draft.customerName, 'Khách hàng');
  assert.equal(draft.items.length, 1);
  assert.equal(draft.items[0].productCode, 'TQ01');
});

test('profile exposes a normalized aluminum brand profile and saves edits scoped to the organization', async () => {
  const updates: Array<Record<string, unknown>> = [];
  let organization: Record<string, unknown> = { id: 'factory-own', code: 'C', type: 'FACTORY', name: 'X', aluminumProfile: null };
  const prisma = {
    user: { findUnique: async () => ({ id: 'u', displayName: 'X', role: 'FACTORY', organizationId: 'factory-own', organization }) },
    organization: {
      update: async (args: { data: Record<string, unknown> }) => {
        updates.push(args.data);
        organization = { ...organization, ...args.data };
        return organization;
      },
    },
  };
  const service = new QuotationsService(prisma as never, {} as never, {} as never);
  assert.deepEqual((await service.getNppProfile('u'))?.aluminumProfile, { eurohouse: true, others: [] });
  const saved = await service.updateNppProfile('u', {
    aluminumProfile: { eurohouse: false, others: [{ name: ' Xingfa ', colors: ['Trắng', 'trắng'], systems: ['Hệ 55'], doorTypes: ['Cửa lùa'] }] },
  });
  assert.deepEqual(updates[0].aluminumProfile, { eurohouse: false, others: [{ name: 'Xingfa', colors: ['Trắng'], systems: ['Hệ 55'], doorTypes: ['Cửa lùa'], kgPerM2: null, pricePerKg: null }] });
  assert.equal((saved?.aluminumProfile as { eurohouse: boolean }).eurohouse, false);
});

test('quotation stores and returns its aluminum brand', async () => {
  let created: Record<string, unknown> = {};
  const prisma = {
    quotation: {
      count: async () => 0,
      create: async (args: { data: Record<string, unknown> }) => {
        created = args.data;
        return { ...args.data, id: 'q1', code: 'BG-1', createdAt: new Date('2026-12-03T00:00:00Z'), items: [] };
      },
    },
  };
  const service = new QuotationsService(prisma as never, {} as never, {} as never);
  const input = { items: [], accessoryCost: 0, laborCost: 0, installCost: 0, depreciation: 0, profitPct: 0 };
  const record = await service.createQuotation({ ...input, aluminumBrand: '  Xingfa ' }, 'u');
  assert.equal(created.aluminumBrand, 'Xingfa');
  assert.equal(record.aluminumBrand, 'Xingfa');
  await service.createQuotation(input, 'u');
  assert.equal(created.aluminumBrand, 'Eurohouse');
});

test('Admin and Staff quotation list excludes quotations written by NPP logins', async () => {
  for (const role of ['ADMIN', 'STAFF'] as const) {
    const { service, calls } = serviceWithQuotationCapture();
    await service.listQuotations({}, user({ role, organizationId: undefined }));
    assert.deepEqual(calls[0].NOT, { createdBy: { is: { role: 'NPP' } } });
  }
});

test('Admin cannot open a quotation written by an NPP login', async () => {
  const prisma = {
    quotation: { findFirst: async () => ({ id: 'q1', code: 'BG-1', createdById: 'u-npp', items: [] }) },
    user: { findUnique: async () => ({ role: 'NPP' }) },
  };
  const service = new QuotationsService(prisma as never, {} as never, {} as never);
  await assert.rejects(service.getQuotation('q1', user({ role: 'ADMIN', organizationId: undefined })), /quyen|Khong/i);
});

test('Admin can still open a quotation written by a workshop login', async () => {
  const row = { id: 'q1', code: 'BG-1', createdById: 'u-fac', items: [], customerName: 'A', createdAt: new Date(), updatedAt: new Date() };
  const prisma = {
    quotation: { findFirst: async () => row },
    user: { findUnique: async () => ({ role: 'FACTORY' }) },
  };
  const service = new QuotationsService(prisma as never, {} as never, {} as never);
  const q = await service.getQuotation('q1', user({ role: 'ADMIN', organizationId: undefined }));
  assert.equal(q.code, 'BG-1');
});
