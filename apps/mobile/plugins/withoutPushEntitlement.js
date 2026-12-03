// App chỉ dùng thông báo hẹn giờ trên máy (expo-notifications, scheduleNotificationAsync), không nhận thông báo đẩy từ máy chủ.
// Plugin expo-notifications tự thêm entitlement aps-environment, làm hồ sơ cấp phép iOS đòi quyền Push Notifications.
// Bỏ entitlement này để không phải bật Push Notifications trên App ID. Khi làm thông báo đẩy từ máy chủ thì xoá plugin này.
const { withEntitlementsPlist } = require('expo/config-plugins');

module.exports = function withoutPushEntitlement(config) {
  return withEntitlementsPlist(config, (cfg) => {
    delete cfg.modResults['aps-environment'];
    return cfg;
  });
};
