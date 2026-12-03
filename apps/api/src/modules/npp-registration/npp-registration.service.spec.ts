import assert from 'node:assert/strict';
import test from 'node:test';
import { NppRegistrationService } from './npp-registration.service';

type Row = Record<string, any>;

function fakePrisma(seed: { users?: Row[]; orgs?: Row[] } = {}) {
  const users: Row[] = [...(seed.users ?? [])];
  const orgs: Row[] = [...(seed.orgs ?? [])];
  const matches = (row: Row, where: Row): boolean => {
    if (where.OR) return where.OR.some((w: Row) => matches(row, w));
    return Object.entries(where).every(([k, v]) => (v && typeof v === 'object' && 'in' in (v as Row) ? (v as Row).in.includes(row[k]) : row[k] === v));
  };
  const prisma: Row = {
    users, orgs,
    user: {
      findFirst: async (a: Row) => users.find((u) => matches(u, a.where)) ?? null,
      findUnique: async (a: Row) => {
        const u = users.find((x) => matches(x, a.where));
        return u ? { ...u, organization: orgs.find((o) => o.id === u.organizationId) } : null;
      },
      findMany: async (a: Row) => users.filter((u) => matches(u, a.where)).map((u) => ({ ...u, organization: orgs.find((o) => o.id === u.organizationId) })),
      count: async (a: Row) => users.filter((u) => matches(u, a.where)).length,
      create: async (a: Row) => { const row = { id: `u${users.length + 1}`, createdAt: new Date(), ...a.data }; users.push(row); return row; },
      update: async (a: Row) => { const row = users.find((u) => u.id === a.where.id)!; Object.assign(row, a.data); return row; },
    },
    organization: {
      findUnique: async (a: Row) => orgs.find((o) => matches(o, a.where)) ?? null,
      create: async (a: Row) => { const row = { id: `o${orgs.length + 1}`, ...a.data }; orgs.push(row); return row; },
    },
  };
  prisma.$transaction = async (fn: (tx: Row) => Promise<unknown>) => fn(prisma);
  return prisma;
}

const valid = { businessName: 'NPP Hải Phòng', contactName: 'Nguyễn Văn A', email: 'A@Example.com', phone: '0912 345 678', password: 'matkhau123', province: 'Hải Phòng' };

test('registration creates a PENDING NPP with an auto-generated code, normalized identity and no approval yet', async () => {
  const prisma = fakePrisma();
  const result = await new NppRegistrationService(prisma as never).register(valid);
  assert.match(result.code, /^NPP-[A-Z0-9]{6}$/);
  assert.equal(result.status, 'PENDING');
  const user = prisma.users[0];
  assert.equal(user.role, 'NPP');
  assert.equal(user.approvalStatus, 'PENDING');
  assert.equal(user.emailNormalized, 'a@example.com');
  assert.equal(user.phoneNormalized, '+84912345678');
  assert.equal(user.verifiedAt, null);
  assert.notEqual(user.passwordHash, 'matkhau123');
  assert.equal(prisma.orgs[0].type, 'NPP');
  assert.equal(prisma.orgs[0].code, result.code);
  assert.equal(prisma.orgs[0].shortLabel, result.code);
});

test('registration validates required fields, phone format and password', async () => {
  const svc = new NppRegistrationService(fakePrisma() as never);
  await assert.rejects(() => svc.register({ ...valid, businessName: ' ' }), /NPP_NAME_REQUIRED/);
  await assert.rejects(() => svc.register({ ...valid, email: '' }), /EMAIL_REQUIRED/);
  await assert.rejects(() => svc.register({ ...valid, phone: '' }), /PHONE_REQUIRED/);
  await assert.rejects(() => svc.register({ ...valid, phone: '12345' }), /INVALID_IDENTIFIER/);
  await assert.rejects(() => svc.register({ ...valid, password: 'short' }), /PASSWORD_TOO_SHORT/);
});

test('duplicate email or phone is blocked, whatever the formatting', async () => {
  const prisma = fakePrisma();
  const svc = new NppRegistrationService(prisma as never);
  await svc.register(valid);
  await assert.rejects(() => svc.register({ ...valid, phone: '0988111222' }), /EMAIL_ALREADY_USED/);
  await assert.rejects(() => svc.register({ ...valid, email: 'khac@example.com', phone: '+84 912-345-678' }), /PHONE_ALREADY_USED/);
  assert.equal(prisma.users.length, 1);
});

test('honeypot field and a full pending queue stop spam', async () => {
  const svc = new NppRegistrationService(fakePrisma() as never);
  await assert.rejects(() => svc.register({ ...valid, website: 'http://spam' }), /REGISTRATION_REJECTED/);
  const full = fakePrisma({ users: Array.from({ length: 300 }, (_, i) => ({ id: `p${i}`, role: 'NPP', approvalStatus: 'PENDING' })) });
  await assert.rejects(() => new NppRegistrationService(full as never).register(valid), /REGISTRATION_QUEUE_FULL/);
});

test('approve unlocks login (clears status, verifies) and records the reviewer', async () => {
  const prisma = fakePrisma();
  const svc = new NppRegistrationService(prisma as never);
  await svc.register(valid);
  const approved = await svc.approve('u1', 'admin-1');
  assert.equal(approved.status, 'APPROVED');
  const user = prisma.users[0];
  assert.equal(user.approvalStatus, null);
  assert.ok(user.verifiedAt instanceof Date);
  assert.equal(user.approvalReviewedById, 'admin-1');
  await assert.rejects(() => svc.approve('u1', 'admin-1'), /NPP_REGISTRATION_NOT_FOUND/);
});

test('reject needs a reason, keeps the account locked and can be re-approved later', async () => {
  const prisma = fakePrisma();
  const svc = new NppRegistrationService(prisma as never);
  await svc.register(valid);
  await assert.rejects(() => svc.reject('u1', 'admin-1', '  '), /REJECT_REASON_REQUIRED/);
  await svc.reject('u1', 'admin-1', 'Thông tin không khớp');
  assert.equal(prisma.users[0].approvalStatus, 'REJECTED');
  assert.equal(prisma.users[0].approvalReason, 'Thông tin không khớp');
  assert.equal(prisma.users[0].verifiedAt, null);
  await svc.approve('u1', 'admin-2');
  assert.equal(prisma.users[0].approvalStatus, null);
});

test('list returns pending requests by default, with business details', async () => {
  const prisma = fakePrisma();
  const svc = new NppRegistrationService(prisma as never);
  await svc.register(valid);
  await svc.register({ ...valid, email: 'b@example.com', phone: '0988111222' });
  await svc.reject('u2', 'admin-1', 'Spam');
  const pending = await svc.list();
  assert.equal(pending.length, 1);
  assert.deepEqual({ name: pending[0].businessName, email: pending[0].email, phone: pending[0].phone, province: pending[0].province, status: pending[0].status }, { name: 'NPP Hải Phòng', email: 'a@example.com', phone: '+84912345678', province: 'Hải Phòng', status: 'PENDING' });
  assert.equal((await svc.list('REJECTED')).length, 1);
  assert.equal((await svc.list('ALL')).length, 2);
});
