import assert from 'node:assert/strict';
import test from 'node:test';
import type { JwtUser } from '../../auth/current-user.decorator';
import { NotificationsService } from './notifications.service';

const user = { sub: 'u1', role: 'FACTORY', organizationId: 'org1', email: 'a@b.c', displayName: 'A' } as JwtUser;

function fixture(overrides: Record<string, unknown> = {}) {
  const queries: Record<string, unknown[]> = {};
  const track = (name: string, result: unknown) => async (args: unknown) => { (queries[name] ??= []).push(args); return result; };
  let preference: Record<string, unknown> | null = null;
  const prisma = {
    notificationPreference: {
      findUnique: async () => preference,
      upsert: async (args: { create: Record<string, unknown> }) => { preference = args.create; return preference; },
    },
    workshopReminder: { findMany: track('reminder', [{ title: 'Gọi khách A' }]) },
    project: { findMany: track('project', [{ name: 'Nhà anh Nam', status: 'IN_PROGRESS' }]) },
    promotion: { findMany: track('promotion', [{ title: 'Giảm 5%' }]) },
    workshopWorker: { count: track('worker', 3) },
    workshopAttendance: { count: track('attendance', 0) },
    ...overrides,
  };
  return { service: new NotificationsService(prisma as never), queries };
}

test('daily digest is scoped to the caller organization and includes Bé Eu project suggestions', async () => {
  const { service, queries } = fixture();
  const digest = await service.dailyDigest(user, new Date('2026-12-03T08:00:00'));
  assert.deepEqual(digest.items.map((i) => i.category), ['REMINDER', 'PROMO', 'ATTENDANCE']);
  assert.match(digest.items[0].body, /Nhà anh Nam/);
  assert.equal((queries.reminder[0] as { where: { organizationId: string } }).where.organizationId, 'org1');
  const projectWhere = (queries.project[0] as { where: { OR: unknown[] } }).where;
  assert.deepEqual(projectWhere.OR, [{ ownerId: 'u1' }, { organizationId: 'org1' }]);
});

test('turning a category off skips its queries and notification', async () => {
  const { service, queries } = fixture();
  await service.updatePreferences('u1', { promos: false, attendance: false });
  assert.deepEqual(await service.getPreferences('u1'), { reminders: true, promos: false, attendance: false });
  const digest = await service.dailyDigest(user);
  assert.deepEqual(digest.items.map((i) => i.category), ['REMINDER']);
  assert.equal(queries.promotion, undefined);
  assert.equal(queries.worker, undefined);
});

test('preference update ignores non-boolean values', async () => {
  const { service } = fixture();
  assert.deepEqual(await service.updatePreferences('u1', { reminders: 'x', promos: false }), { reminders: true, promos: false, attendance: true });
});
