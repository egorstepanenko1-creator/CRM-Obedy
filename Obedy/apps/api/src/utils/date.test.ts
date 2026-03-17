import { dateKeyToUtcDayRange, dateKeyToUtcMidnight, dateToDateKey } from './date';

describe('dateKeyToUtcMidnight', () => {
  it('parses YYYY-MM-DD to UTC midnight', () => {
    const d = dateKeyToUtcMidnight('2026-03-04');
    expect(d.toISOString()).toBe('2026-03-04T00:00:00.000Z');
  });
});

describe('dateKeyToUtcDayRange', () => {
  it('returns [start, end) for the given date key', () => {
    const { start, end } = dateKeyToUtcDayRange('2026-03-04');
    expect(start.toISOString()).toBe('2026-03-04T00:00:00.000Z');
    expect(end.toISOString()).toBe('2026-03-05T00:00:00.000Z');
  });

  it('includes UTC midnight of that day in range (gte start, lt end)', () => {
    const { start, end } = dateKeyToUtcDayRange('2026-03-04');
    const dbDate = new Date('2026-03-04T00:00:00.000Z');
    expect(dbDate.getTime() >= start.getTime()).toBe(true);
    expect(dbDate.getTime() < end.getTime()).toBe(true);
  });

  it('so that GET /public/menu?date=2026-03-04 finds menu with Menu.date = 2026-03-04T00:00:00Z', () => {
    const menuDateInDb = new Date('2026-03-04T00:00:00.000Z');
    const { start, end } = dateKeyToUtcDayRange('2026-03-04');
    const inRange = menuDateInDb.getTime() >= start.getTime() && menuDateInDb.getTime() < end.getTime();
    expect(inRange).toBe(true);
  });
});

describe('dateToDateKey', () => {
  it('formats Date to YYYY-MM-DD by UTC', () => {
    const d = new Date('2026-03-04T00:00:00.000Z');
    expect(dateToDateKey(d)).toBe('2026-03-04');
  });
});
