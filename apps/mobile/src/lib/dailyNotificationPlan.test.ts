import test from 'node:test';
import assert from 'node:assert/strict';
import { planDailyNotifications, DAILY_SLOT } from './dailyNotificationPlan.ts';

const items = [
  { category: 'ATTENDANCE' as const, title: 'Nhớ chấm công', body: 'a' },
  { category: 'REMINDER' as const, title: 'Nhắc việc hôm nay', body: 'b' },
  { category: 'PROMO' as const, title: 'Khuyến mại', body: 'c' },
];

test('each category gets its own daily time slot', () => {
  assert.deepEqual(DAILY_SLOT, { ATTENDANCE: { hour: 7, minute: 45 }, REMINDER: { hour: 8, minute: 0 }, PROMO: { hour: 11, minute: 30 } });
});

test('plans one notification per category per day for the next 3 days, skipping slots already past', () => {
  const now = new Date(2026, 11, 3, 9, 0, 0); // 09:00: đã qua 07:45 và 08:00 của hôm nay
  const plan = planDailyNotifications(items, now);
  const today = plan.filter((entry) => entry.fireAt.getDate() === 3);
  assert.deepEqual(today.map((entry) => entry.category), ['PROMO']);
  assert.equal(plan.length, 1 + 3 + 3);
  assert.ok(plan.every((entry) => entry.fireAt.getTime() > now.getTime()));
  assert.ok(plan.every((entry) => entry.fireAt.getDate() <= 5));
});

test('identifiers are stable per category and day so a re-sync replaces instead of duplicating', () => {
  const now = new Date(2026, 11, 3, 6, 0, 0);
  const a = planDailyNotifications(items, now).map((entry) => entry.id);
  const b = planDailyNotifications(items, now).map((entry) => entry.id);
  assert.deepEqual(a, b);
  assert.equal(new Set(a).size, a.length);
  assert.ok(a.every((id) => id.startsWith('eu-daily-')));
});

test('no items means nothing is scheduled', () => {
  assert.deepEqual(planDailyNotifications([], new Date()), []);
});
