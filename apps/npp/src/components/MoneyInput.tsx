'use client';

import { useLayoutEffect, useRef, useState, type CSSProperties, type FocusEvent } from 'react';
import { formatMoneyDigits, moneyDigits, reformatMoney } from '../lib/money';

type Props = {
  /** Chuỗi hoặc số tiền (đồng). Bỏ trống `value` để dùng chế độ tự giữ giá trị với `defaultValue`. */
  value?: string | number;
  defaultValue?: string | number;
  /** Nhận chuỗi chỉ gồm chữ số (không có dấu chấm), "" khi xoá hết. */
  onValueChange?: (digits: string) => void;
  onBlurValue?: (digits: string, event: FocusEvent<HTMLInputElement>) => void;
  placeholder?: string;
  disabled?: boolean;
  style?: CSSProperties;
  className?: string;
  'aria-label'?: string;
};

/** Ô nhập tiền VND: tự chia dấu chấm hàng nghìn khi gõ (1.234.567), giữ nguyên vị trí con trỏ. */
export function MoneyInput({ value, defaultValue, onValueChange, onBlurValue, placeholder, disabled, style, className, ...rest }: Props) {
  const controlled = value !== undefined;
  const [inner, setInner] = useState(() => moneyDigits(defaultValue));
  const digits = controlled ? moneyDigits(value) : inner;
  const ref = useRef<HTMLInputElement>(null);
  const caretRef = useRef<number | null>(null);

  useLayoutEffect(() => {
    if (caretRef.current !== null && ref.current && document.activeElement === ref.current) {
      ref.current.setSelectionRange(caretRef.current, caretRef.current);
    }
    caretRef.current = null;
  });

  return (
    <input
      ref={ref}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      className={className}
      style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums', ...style }}
      placeholder={placeholder}
      disabled={disabled}
      aria-label={rest['aria-label']}
      value={formatMoneyDigits(digits)}
      onChange={(event) => {
        const next = reformatMoney(event.target.value, event.target.selectionStart ?? event.target.value.length);
        caretRef.current = next.caret;
        const nextDigits = moneyDigits(next.value);
        if (!controlled) setInner(nextDigits);
        onValueChange?.(nextDigits);
      }}
      onBlur={(event) => onBlurValue?.(moneyDigits(event.target.value), event)}
      onFocus={(event) => event.currentTarget.select()}
    />
  );
}
