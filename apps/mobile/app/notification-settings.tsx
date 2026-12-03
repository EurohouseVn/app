import { useCallback, useState } from 'react';
import { Alert, Platform, StyleSheet, Switch, Text, View } from 'react-native';
import { Stack, router, useFocusEffect } from 'expo-router';
import { api } from '../src/lib/api';
import { syncDailyNotifications, type NotificationPreferences } from '../src/lib/dailyNotifications';
import { Banner, Card, Loading, SubHeader, ws, wsStyles } from '../src/components/ws';

type Key = keyof NotificationPreferences;

const ROWS: Array<{ key: Key; title: string; desc: string; time: string }> = [
  { key: 'reminders', title: 'Nhắc việc', desc: 'Việc đến hạn hôm nay và công trình còn dở dang do Bé Eu gợi ý.', time: '8:00 mỗi ngày' },
  { key: 'promos', title: 'Chương trình khuyến mại', desc: 'Khuyến mại Eurohouse đang diễn ra dành cho bạn.', time: '11:30 mỗi ngày' },
  { key: 'attendance', title: 'Chấm công', desc: 'Nhắc chấm công cho công nhân khi hôm nay xưởng chưa chấm.', time: '7:45 mỗi ngày' },
];

export default function NotificationSettingsScreen() {
  const [prefs, setPrefs] = useState<NotificationPreferences | null>(null);
  const [busy, setBusy] = useState<Key | null>(null);
  const [notice, setNotice] = useState('');

  useFocusEffect(
    useCallback(() => {
      let active = true;
      api.get<NotificationPreferences>('/notifications/preferences')
        .then((value) => { if (active) setPrefs(value); })
        .catch(() => { if (active) setNotice('Không tải được cài đặt thông báo.'); });
      return () => { active = false; };
    }, []),
  );

  async function toggle(key: Key, value: boolean) {
    if (!prefs) return;
    const previous = prefs;
    setPrefs({ ...prefs, [key]: value });
    setBusy(key);
    setNotice('');
    try {
      const saved = await api.put<NotificationPreferences>('/notifications/preferences', { [key]: value });
      setPrefs(saved);
      const result = await syncDailyNotifications({ askPermission: value });
      if (value && result.permission === 'denied') {
        setNotice('Bạn chưa cho phép thông báo. Hãy bật quyền Thông báo cho Eurohouse trong Cài đặt điện thoại.');
      }
    } catch {
      setPrefs(previous);
      Alert.alert('Chưa lưu được', 'Vui lòng thử lại.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <View style={wsStyles.screen}>
      <Stack.Screen options={{ headerShown: false }} />
      <SubHeader title="Thông báo" subtitle="Bật hoặc tắt từng loại thông báo hằng ngày" onBack={() => router.back()} />
      {!prefs ? <Loading /> : (
        <View style={styles.content}>
          {Platform.OS === 'web' ? <Banner tone="info" text="Thông báo hằng ngày chỉ hiện trên app điện thoại. Cài đặt vẫn được lưu theo tài khoản." /> : null}
          {notice ? <Banner tone="warning" text={notice} /> : null}
          <Card>
            {ROWS.map((row, index) => (
              <View key={row.key} style={[styles.row, index > 0 && styles.rowBorder]}>
                <View style={wsStyles.grow}>
                  <Text style={styles.title}>{row.title}</Text>
                  <Text style={wsStyles.rowMeta}>{row.desc}</Text>
                  <Text style={styles.time}>{row.time}</Text>
                </View>
                <Switch
                  accessibilityLabel={row.title}
                  value={prefs[row.key]}
                  disabled={busy !== null}
                  onValueChange={(value) => void toggle(row.key, value)}
                  trackColor={{ true: ws.orange, false: '#D0D5DD' }}
                />
              </View>
            ))}
          </Card>
          <Text style={wsStyles.hint}>Nội dung được cập nhật mỗi lần bạn mở app.</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 14, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  rowBorder: { borderTopWidth: 1, borderTopColor: ws.line },
  title: { color: ws.ink, fontSize: 14.5, fontWeight: '800' },
  time: { color: ws.orangeText, fontSize: 12, fontWeight: '700', marginTop: 4 },
});
