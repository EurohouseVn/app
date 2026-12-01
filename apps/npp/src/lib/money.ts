// Ô nhập tiền VND: hiển thị có dấu chấm ngăn cách hàng nghìn, giá trị lưu là chuỗi chỉ gồm chữ số.

/** Chỉ giữ chữ số. Nhận chuỗi hoặc số; null, undefined cho chuỗi rỗng. */
export function moneyDigits(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  return String(value).replace(/\D+/g, '');
}

/** "1234567" thành "1.234.567". Bỏ số 0 đứng đầu, rỗng giữ rỗng. */
export function formatMoneyDigits(value: string | number | null | undefined): string {
  const digits = moneyDigits(value);
  if (!digits) return '';
  const trimmed = digits.replace(/^0+(?=\d)/, '');
  return trimmed.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/**
 * Định dạng lại chuỗi người dùng vừa gõ và tính vị trí con trỏ mới, sao cho con trỏ vẫn đứng sau
 * đúng số chữ số đã có phía trước nó (dấu chấm thêm vào không làm con trỏ nhảy).
 */
export function reformatMoney(text: string, caret: number): { value: string; caret: number } {
  const digitsBeforeCaret = moneyDigits(text.slice(0, caret)).length;
  const value = formatMoneyDigits(text);
  if (!value) return { value, caret: 0 };
  // Bỏ số 0 đứng đầu làm lệch số chữ số trước con trỏ.
  const lostZeros = moneyDigits(text).length - moneyDigits(value).length;
  let remaining = Math.max(0, digitsBeforeCaret - lostZeros);
  let pos = 0;
  while (pos < value.length && remaining > 0) {
    if (value[pos] !== '.') remaining -= 1;
    pos += 1;
  }
  return { value, caret: pos };
}
