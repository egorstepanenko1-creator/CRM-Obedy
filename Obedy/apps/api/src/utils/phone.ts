export const normalizePhone = (raw: string): string => {
  const digits = raw.replace(/\D/g, '');

  if (digits.length === 0) {
    throw new Error('Phone is empty');
  }

  // Assume Russian numbers for MVP
  if (digits.length === 11 && (digits.startsWith('7') || digits.startsWith('8'))) {
    return `+7${digits.slice(1)}`;
  }

  if (digits.length === 10) {
    return `+7${digits}`;
  }

  if (digits.startsWith('7') && digits.length === 11) {
    return `+7${digits.slice(1)}`;
  }

  if (raw.startsWith('+')) {
    return raw;
  }

  // Fallback: return as-is with plus sign
  return `+${digits}`;
};

export const maskPhoneForLog = (raw: string | null | undefined): string | null => {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 4) {
    return '***';
  }
  const tail = digits.slice(-4);
  return `******${tail}`;
};

