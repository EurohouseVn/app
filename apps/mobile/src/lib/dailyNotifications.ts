import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { api } from './api';
import { DAILY_ID_PREFIX, planDailyNotifications, type DigestItem } from './dailyNotificationPlan';

export type NotificationPreferences = { reminders: boolean; promos: boolean; attendance: boolean };

type DailyDigest = { generatedAt: string; preferences: NotificationPreferences; items: DigestItem[] };

const CHANNEL_ID = 'eurohouse-daily';

export function configureNotificationHandler() {
  if (Platform.OS === 'web') return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldPlaySound: false, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }),
  });
}

async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Nhắc việc hằng ngày',
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

async function cancelOurs() {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((entry) => entry.identifier.startsWith(DAILY_ID_PREFIX))
      .map((entry) => Notifications.cancelScheduledNotificationAsync(entry.identifier)),
  );
}

export async function cancelDailyNotifications() {
  if (Platform.OS === 'web') return;
  await cancelOurs();
}

/**
 * Lấy nội dung hôm nay từ máy chủ rồi đặt lịch báo trên máy cho vài ngày tới.
 * Gọi mỗi lần mở app và mỗi lần đổi cài đặt. Trả về số thông báo đã đặt.
 * `askPermission`: chỉ hỏi quyền khi người dùng chủ động bật; lúc tự đồng bộ thì không làm phiền.
 */
export async function syncDailyNotifications(options: { askPermission?: boolean } = {}): Promise<{ scheduled: number; permission: 'granted' | 'denied' | 'unsupported' }> {
  if (Platform.OS === 'web') return { scheduled: 0, permission: 'unsupported' };
  let permission = await Notifications.getPermissionsAsync();
  if (!permission.granted && options.askPermission) permission = await Notifications.requestPermissionsAsync();
  if (!permission.granted) {
    await cancelOurs();
    return { scheduled: 0, permission: 'denied' };
  }
  await ensureChannel();
  const digest = await api.get<DailyDigest>('/notifications/daily-digest');
  await cancelOurs();
  const plan = planDailyNotifications(digest.items, new Date());
  for (const entry of plan) {
    await Notifications.scheduleNotificationAsync({
      identifier: entry.id,
      content: { title: entry.title, body: entry.body, data: { category: entry.category, source: 'eu-daily' } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: entry.fireAt, channelId: CHANNEL_ID },
    });
  }
  return { scheduled: plan.length, permission: 'granted' };
}
