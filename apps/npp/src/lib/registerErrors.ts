const messages: Record<string, string> = {
  NPP_NAME_REQUIRED: 'Vui lòng nhập tên nhà phân phối.',
  CONTACT_NAME_REQUIRED: 'Vui lòng nhập tên người liên hệ.',
  EMAIL_REQUIRED: 'Vui lòng nhập email.',
  PHONE_REQUIRED: 'Vui lòng nhập số điện thoại.',
  INVALID_IDENTIFIER: 'Email hoặc số điện thoại chưa đúng định dạng.',
  PASSWORD_TOO_SHORT: 'Mật khẩu phải có ít nhất 8 ký tự.',
  EMAIL_ALREADY_USED: 'Email này đã được đăng ký. Hãy đăng nhập hoặc dùng email khác.',
  PHONE_ALREADY_USED: 'Số điện thoại này đã được đăng ký. Hãy đăng nhập hoặc dùng số khác.',
  REGISTRATION_REJECTED: 'Không gửi được hồ sơ. Vui lòng thử lại.',
  REGISTRATION_QUEUE_FULL: 'Hệ thống đang nhận quá nhiều hồ sơ. Vui lòng thử lại sau.',
  NPP_PENDING_APPROVAL: 'Hồ sơ đăng ký của bạn đang chờ công ty duyệt. Bạn sẽ đăng nhập được sau khi được duyệt.',
  NPP_REJECTED: 'Hồ sơ đăng ký của bạn chưa được duyệt. Vui lòng liên hệ Eurohouse để biết thêm.',
};

/** Đổi mã lỗi API (hoặc 429 của bộ giới hạn tần suất) sang thông báo tiếng Việt. */
export function registerErrorMessage(status: number, message: unknown): string {
  if (status === 429) return 'Bạn thao tác quá nhanh. Vui lòng đợi vài phút rồi thử lại.';
  const text = Array.isArray(message) ? String(message[0] ?? '') : String(message ?? '');
  return messages[text] ?? (text && !/^[A-Z_]+$/.test(text) ? text : 'Không thực hiện được. Vui lòng thử lại.');
}
