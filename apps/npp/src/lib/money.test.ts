import assert from 'node:assert/strict';
import test from 'node:test';
import { formatMoneyDigits, moneyDigits, reformatMoney } from './money';

test('nhóm hàng nghìn bằng dấu chấm theo kiểu Việt Nam', () => {
  assert.equal(formatMoneyDigits('0'), '0');
  assert.equal(formatMoneyDigits('500'), '500');
  assert.equal(formatMoneyDigits('1000'), '1.000');
  assert.equal(formatMoneyDigits('1234567'), '1.234.567');
  assert.equal(formatMoneyDigits('10000000000'), '10.000.000.000');
});

test('rỗng thì để rỗng, bỏ số 0 đứng đầu', () => {
  assert.equal(formatMoneyDigits(''), '');
  assert.equal(formatMoneyDigits('007500'), '7.500');
  assert.equal(formatMoneyDigits('000'), '0');
});

test('moneyDigits chỉ giữ chữ số, chấp nhận số và chữ có dấu phân cách', () => {
  assert.equal(moneyDigits('1.234.567 đ'), '1234567');
  assert.equal(moneyDigits(65000), '65000');
  assert.equal(moneyDigits(null), '');
  assert.equal(moneyDigits(undefined), '');
  assert.equal(moneyDigits('abc'), '');
});

test('giữ con trỏ sau cùng chữ số khi dấu chấm được chèn thêm', () => {
  // gõ thêm số 0 ở cuối "100" -> "1000": con trỏ ở cuối chuỗi mới "1.000"
  assert.deepEqual(reformatMoney('1000', 4), { value: '1.000', caret: 5 });
  // gõ chữ số vào giữa: "1.0|00" thành "1.05|00" -> 10500 -> "10.500", con trỏ sau chữ số thứ 3
  assert.deepEqual(reformatMoney('1.050|00'.replace('|', ''), 5), { value: '105.000', caret: 5 });
  // xoá hết
  assert.deepEqual(reformatMoney('', 0), { value: '', caret: 0 });
});
