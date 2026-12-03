import assert from 'node:assert/strict';
import test from 'node:test';
import { buildDailyDigest, normalizePreferences, DEFAULT_PREFERENCES } from './daily-digest';

const base = {
  prefs: DEFAULT_PREFERENCES,
  dueReminders: [] as Array<{ title: string }>,
  unfinishedProjects: [] as Array<{ name: string; status: string }>,
  promotions: [] as Array<{ title: string }>,
  attendanceMarkedToday: null as boolean | null,
};

test('empty day produces no notifications', () => {
  assert.deepEqual(buildDailyDigest(base), []);
});

test('reminders list the first titles and count the rest', () => {
  const [item] = buildDailyDigest({ ...base, dueReminders: [{ title: 'Gọi khách A' }, { title: 'Đặt kính' }, { title: 'Đi đo' }, { title: 'Thu tiền' }] });
  assert.equal(item.category, 'REMINDER');
  assert.equal(item.title, 'Nhắc việc hôm nay');
  assert.match(item.body, /4 việc/);
  assert.match(item.body, /Gọi khách A/);
  assert.match(item.body, /Đặt kính/);
  assert.match(item.body, /2 việc khác/);
});

test('Bé Eu suggests unfinished projects inside the reminder, even with no due tasks', () => {
  const [item] = buildDailyDigest({ ...base, unfinishedProjects: [{ name: 'Nhà anh Nam', status: 'IN_PROGRESS' }, { name: 'Quán cà phê Mây', status: 'OPEN' }] });
  assert.equal(item.category, 'REMINDER');
  assert.match(item.body, /Bé Eu/);
  assert.match(item.body, /Nhà anh Nam/);
  assert.match(item.body, /Quán cà phê Mây/);
});

test('promotions and attendance notifications', () => {
  const items = buildDailyDigest({ ...base, promotions: [{ title: 'Giảm 5% hệ 55' }], attendanceMarkedToday: false });
  assert.deepEqual(items.map((i) => i.category), ['PROMO', 'ATTENDANCE']);
  assert.match(items[0].body, /Giảm 5% hệ 55/);
  assert.equal(buildDailyDigest({ ...base, attendanceMarkedToday: true }).length, 0);
  assert.equal(buildDailyDigest({ ...base, attendanceMarkedToday: null }).length, 0);
});

test('turned-off categories are skipped', () => {
  const items = buildDailyDigest({
    ...base,
    prefs: { reminders: false, promos: false, attendance: true },
    dueReminders: [{ title: 'x' }], promotions: [{ title: 'y' }], unfinishedProjects: [{ name: 'z', status: 'OPEN' }], attendanceMarkedToday: false,
  });
  assert.deepEqual(items.map((i) => i.category), ['ATTENDANCE']);
});

test('normalizePreferences keeps booleans and defaults everything else to on', () => {
  assert.deepEqual(normalizePreferences({ reminders: false, promos: 'no', foo: 1 }), { reminders: false, promos: true, attendance: true });
  assert.deepEqual(normalizePreferences(null), DEFAULT_PREFERENCES);
});
