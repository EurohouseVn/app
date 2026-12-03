import assert from 'node:assert/strict';
import test from 'node:test';
import type { JwtUser } from '../../auth/current-user.decorator';
import { ProjectsService } from './projects.service';

function user(role: JwtUser['role']): JwtUser {
  return { sub: 'u-admin', email: 'a@x.test', displayName: 'A', role, organizationId: undefined } as JwtUser;
}

test('Admin and Staff project list excludes projects owned by NPP logins', async () => {
  for (const role of ['ADMIN', 'STAFF'] as const) {
    const calls: Array<Record<string, unknown>> = [];
    const prisma = { project: { findMany: async (args: { where: Record<string, unknown> }) => { calls.push(args.where); return []; } } };
    await new ProjectsService(prisma as never).listProjects(user(role));
    assert.deepEqual(calls[0].NOT, { owner: { is: { role: 'NPP' } } });
  }
});

test('Admin cannot open a project owned by an NPP login', async () => {
  const prisma = {
    project: { findFirst: async () => ({ id: 'p1', ownerId: 'u-npp', archivedAt: null }) },
    user: { findUnique: async () => ({ role: 'NPP' }) },
  };
  await assert.rejects(new ProjectsService(prisma as never).getProject('p1', user('ADMIN')), /quyen/i);
});

test('Admin cannot delete a project owned by an NPP login', async () => {
  const prisma = {
    project: { findFirst: async () => ({ id: 'p1', ownerId: 'u-npp', archivedAt: null }), update: async () => ({}) },
    user: { findUnique: async () => ({ role: 'NPP' }) },
  };
  await assert.rejects(new ProjectsService(prisma as never).deleteProject('p1', user('ADMIN')), /quyen/i);
});
