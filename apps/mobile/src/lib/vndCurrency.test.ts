import assert from 'node:assert/strict';
import test from 'node:test';
import { formatVndInput, parseVndInput, vndDigits } from './vndCurrency.ts';

test('formats Vietnamese currency input with dot thousands separators', () => {
  assert.equal(formatVndInput('455000000'), '455.000.000');
  assert.equal(formatVndInput('0001250000'), '1.250.000');
  assert.equal(formatVndInput('0'), '0');
});

test('parses formatted Vietnamese currency back to an integer', () => {
  assert.equal(parseVndInput('455.000.000 đ'), 455_000_000);
  assert.equal(parseVndInput(''), 0);
});

test('vndDigits giữ chuỗi chỉ gồm chữ số để lưu, bỏ dấu chấm, chữ, số 0 đứng đầu', () => {
  assert.equal(vndDigits('1.250.000'), '1250000');
  assert.equal(vndDigits('1.250.000 đ'), '1250000');
  assert.equal(vndDigits('0007500'), '7500');
  assert.equal(vndDigits('0'), '0');
  assert.equal(vndDigits(''), '');
  assert.equal(vndDigits('abc'), '');
  assert.equal(vndDigits(900000), '900000');
});
