export type DigestCategory = 'REMINDER' | 'PROMO' | 'ATTENDANCE';

export type DigestItem = { category: DigestCategory; title: string; body: string };

export type PlannedNotification = DigestItem & { id: string; fireAt: Date };

/** Giờ báo mỗi loại trong ngày: chấm công sớm nhất, nhắc việc đầu giờ làm, khuyến mại cuối buổi sáng. */
export const DAILY_SLOT: Record<DigestCategory, { hour: number; minute: number }> = {
  ATTENDANCE: { hour: 7, minute: 45 },
  REMINDER: { hour: 8, minute: 0 },
  PROMO: { hour: 11, minute: 30 },
};

export const PLAN_DAYS = 3;
export const DAILY_ID_PREFIX = 'eu-daily-';

/**
 * Đặt lịch báo trên máy cho vài ngày tới từ nội dung máy chủ trả về. Mỗi lần mở app đặt lại,
 * nên nội dung luôn mới; id cố định theo loại + ngày để đặt lại thì thay chứ không nhân đôi.
 */
export function planDailyNotifications(items: DigestItem[], now: Date): PlannedNotification[] {
  const planned: PlannedNotification[] = [];
  for (let offset = 0; offset < PLAN_DAYS; offset += 1) {
    for (const item of items) {
      const slot = DAILY_SLOT[item.category];
      const fireAt = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, slot.hour, slot.minute, 0, 0);
      if (fireAt.getTime() <= now.getTime()) continue;
      const day = `${fireAt.getFullYear()}${String(fireAt.getMonth() + 1).padStart(2, '0')}${String(fireAt.getDate()).padStart(2, '0')}`;
      planned.push({ ...item, id: `${DAILY_ID_PREFIX}${item.category}-${day}`, fireAt });
    }
  }
  return planned;
}
