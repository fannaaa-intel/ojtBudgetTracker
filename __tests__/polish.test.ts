import { formatDayHeading, formatShortDate, greeting } from '../src/lib/dates';
import { formatHours, formatHoursNumber, parseWorkdays, serializeWorkdays } from '../src/lib/ojt';
import { compareTotals, previousReportRange } from '../src/lib/reports';

describe('formatShortDate / formatDayHeading', () => {
  it('drops the year and says Today / Yesterday', () => {
    expect(formatShortDate('2026-12-20')).toBe('Sun, Dec 20');
    expect(formatDayHeading('2026-12-15', '2026-12-15')).toBe('Today');
    expect(formatDayHeading('2026-12-14', '2026-12-15')).toBe('Yesterday');
    expect(formatDayHeading('2026-12-01', '2026-12-15')).toBe('Tue, Dec 1');
  });
  it('keeps the year for another year, and handles New Year', () => {
    expect(formatDayHeading('2026-12-31', '2027-01-01')).toBe('Yesterday');
    expect(formatDayHeading('2026-12-30', '2027-01-01')).toBe('Wed, Dec 30, 2026');
  });
});

describe('greeting', () => {
  // Manila = UTC+8
  const at = (manilaHour: number) => new Date(Date.UTC(2026, 11, 15, manilaHour - 8, 0, 0));
  it('follows the Manila clock', () => {
    expect(greeting(at(8))).toBe('Good morning');
    expect(greeting(at(12))).toBe('Good afternoon');
    expect(greeting(at(17))).toBe('Good afternoon');
    expect(greeting(at(18))).toBe('Good evening');
    expect(greeting(at(4))).toBe('Good evening');
    expect(greeting(at(5))).toBe('Good morning');
  });
});

describe('formatHours', () => {
  it('keeps quarter hours instead of rounding to one decimal', () => {
    expect(formatHours(7)).toBe('7 h');
    expect(formatHours(7.25)).toBe('7.25 h');
    expect(formatHours(7.5)).toBe('7.5 h');
    expect(formatHoursNumber(0.1 + 0.2)).toBe('0.3');
  });
});

describe('serializeWorkdays', () => {
  it('sorts, dedupes and round-trips with parseWorkdays', () => {
    expect(serializeWorkdays([5, 1, 3, 1])).toBe('1,3,5');
    expect(serializeWorkdays([6, 1, 2, 3, 4, 5])).toBe('1,2,3,4,5,6');
    expect(serializeWorkdays([0, 7, -1])).toBe('0');
    expect(parseWorkdays(serializeWorkdays([2, 4]))).toEqual([2, 4]);
  });
});

describe('previousReportRange', () => {
  it('compares the same days of last week', () => {
    // Wed Dec 16, 2026 → Mon Dec 7 … Wed Dec 9
    expect(previousReportRange('week', '2026-12-16')).toEqual({ from: '2026-12-07', to: '2026-12-09' });
  });
  it('compares the same days of last month, clamped to its length', () => {
    expect(previousReportRange('month', '2026-12-15')).toEqual({ from: '2026-11-01', to: '2026-11-15' });
    expect(previousReportRange('month', '2027-03-31')).toEqual({ from: '2027-02-01', to: '2027-02-28' });
    expect(previousReportRange('month', '2027-01-10')).toEqual({ from: '2026-12-01', to: '2026-12-10' });
  });
  it('has nothing to compare for the whole OJT', () => {
    expect(previousReportRange('ojt', '2026-12-15')).toBeNull();
  });
});

describe('compareTotals', () => {
  it('gives direction and a positive difference', () => {
    expect(compareTotals(500, 300)).toEqual({ direction: 'more', diff: 200 });
    expect(compareTotals(300, 500)).toEqual({ direction: 'less', diff: 200 });
    expect(compareTotals(300, 300)).toEqual({ direction: 'same', diff: 0 });
  });
});

import { categoryKeysMatching } from '../src/lib/labels';

describe('categoryKeysMatching', () => {
  it('finds a category by its English or Taglish label', () => {
    expect(categoryKeysMatching('fare')).toEqual(['commute']);
    expect(categoryKeysMatching('PAMA')).toEqual(['commute']);
    expect(categoryKeysMatching('food')).toEqual(['food']);
    expect(categoryKeysMatching('  ')).toEqual([]);
    expect(categoryKeysMatching('zzz')).toEqual([]);
  });
});
