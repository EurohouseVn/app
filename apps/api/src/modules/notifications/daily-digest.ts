/** Nội dung thông báo hằng ngày: hàm thuần, dữ liệu do service truy vấn sẵn. */

export type DigestCategory = 'REMINDER' | 'PROMO' | 'ATTENDANCE';

export type NotificationPreferences = { reminders: boolean; promos: boolean; attendance: boolean };

export const DEFAULT_PREFERENCES: NotificationPreferences = { reminders: true, promos: true, attendance: true };

export type DigestItem = { category: DigestCategory; title: string; body: string };

export type DigestInput = {
  prefs: NotificationPreferences;
  /** Việc đến hạn hôm nay hoặc quá hạn, chưa hoàn thành. */
  dueReminders: Array<{ title: string }>;
  /** Công trình còn dở dang (đang làm / mới mở), Bé Eu gợi ý. */
  unfinishedProjects: Array<{ name: string; status: string }>;
  promotions: Array<{ title: string }>;
  /** null: xưởng chưa có công nhân nên không nhắc chấm công. */
  attendanceMarkedToday: boolean | null;
};

export function normalizePreferences(raw: unknown): NotificationPreferences {
  const source = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const pick = (key: keyof NotificationPreferences) => (typeof source[key] === 'boolean' ? (source[key] as boolean) : true);
  return { reminders: pick('reminders'), promos: pick('promos'), attendance: pick('attendance') };
}

function joinNames(names: string[]) {
  return names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} và ${names[names.length - 1]}`;
}

export function buildDailyDigest(input: DigestInput): DigestItem[] {
  const items: DigestItem[] = [];

  if (input.prefs.reminders) {
    const parts: string[] = [];
    if (input.dueReminders.length) {
      const shown = input.dueReminders.slice(0, 2).map((reminder) => reminder.title);
      const rest = input.dueReminders.length - shown.length;
      parts.push(`Bạn có ${input.dueReminders.length} việc cần làm: ${joinNames(shown)}${rest > 0 ? ` và ${rest} việc khác` : ''}.`);
    }
    if (input.unfinishedProjects.length) {
      const names = input.unfinishedProjects.slice(0, 3).map((project) => project.name);
      parts.push(`Bé Eu gợi ý: công trình ${joinNames(names)} còn dở dang, hôm nay xem lại tiến độ nhé.`);
    }
    if (parts.length) items.push({ category: 'REMINDER', title: 'Nhắc việc hôm nay', body: parts.join(' ') });
  }

  if (input.prefs.promos && input.promotions.length) {
    const shown = input.promotions.slice(0, 2).map((promotion) => promotion.title);
    items.push({ category: 'PROMO', title: 'Khuyến mại đang diễn ra', body: `${joinNames(shown)}. Mở app để xem chi tiết.` });
  }

  if (input.prefs.attendance && input.attendanceMarkedToday === false) {
    items.push({ category: 'ATTENDANCE', title: 'Nhớ chấm công', body: 'Hôm nay xưởng chưa chấm công. Mở app để chấm công cho công nhân.' });
  }

  return items;
}
