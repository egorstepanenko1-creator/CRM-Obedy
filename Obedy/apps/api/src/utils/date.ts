import { z } from 'zod';

export const DateKeySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in format YYYY-MM-DD');

// Normalize YYYY-MM-DD to Date at 00:00:00 UTC
export const dateKeyToUtcMidnight = (dateKey: string): Date => {
  DateKeySchema.parse(dateKey);
  const [year, month, day] = dateKey.split('-').map((v) => parseInt(v, 10));
  return new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
};

/** UTC day range for a date key: [start, end) so DB date comparison is timezone-safe */
export const dateKeyToUtcDayRange = (
  dateKey: string
): { start: Date; end: Date } => {
  DateKeySchema.parse(dateKey);
  const parsed = new Date(dateKey + 'T00:00:00.000Z');
  const start = new Date(
    Date.UTC(
      parsed.getUTCFullYear(),
      parsed.getUTCMonth(),
      parsed.getUTCDate(),
      0,
      0,
      0,
      0
    )
  );
  const end = new Date(
    Date.UTC(
      parsed.getUTCFullYear(),
      parsed.getUTCMonth(),
      parsed.getUTCDate() + 1,
      0,
      0,
      0,
      0
    )
  );
  return { start, end };
};

export const dateToDateKey = (date: Date): string => {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

