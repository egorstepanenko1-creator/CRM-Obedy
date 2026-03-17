import { useCallback } from 'react';

/**
 * Инпут телефона: +7 подставляется автоматически.
 * Если пользователь начинает с 8 — заменяется на +7.
 */
export function PhoneInput({ value, onChange, ...props }) {
  const formatDisplay = (raw) => {
    const digits = String(raw || '').replace(/\D/g, '');
    let normalized = digits;
    if (normalized.startsWith('8') && normalized.length >= 1) {
      normalized = '7' + normalized.slice(1);
    } else if (normalized.startsWith('7') && normalized.length > 1) {
      // уже 7...
    } else if (normalized.length > 0) {
      normalized = '7' + normalized;
    }
    return normalized;
  };

  const handleChange = useCallback(
    (e) => {
      const raw = e.target.value;
      const digits = raw.replace(/\D/g, '');
      let result = digits;
      if (result.startsWith('8')) {
        result = '7' + result.slice(1);
      } else if (result.length > 0 && !result.startsWith('7')) {
        result = '7' + result;
      }
      const maxLen = 11; // 7 + 10 digits
      result = result.slice(0, maxLen);
      onChange('+' + result);
    },
    [onChange]
  );

  const displayValue = (() => {
    const v = value || '';
    const digits = v.replace(/\D/g, '');
    let d = digits;
    if (d.startsWith('8')) d = '7' + d.slice(1);
    else if (d.length > 0 && !d.startsWith('7')) d = '7' + d;
    if (d.length === 0) return '';
    return '+' + d;
  })();

  return (
    <input
      {...props}
      type="tel"
      inputMode="numeric"
      autoComplete="tel"
      value={displayValue}
      onChange={handleChange}
      placeholder="+7 900 123 45 67"
    />
  );
}
