import { describe, expect, it } from 'vitest';
import { fromDayTime, toDayInput, toTimeInput } from './format';

describe('day and time inputs', () => {
  it('round-trips a start time in local time', () => {
    const iso = fromDayTime('2026-12-01', '14:30')!;
    expect(toDayInput(iso)).toBe('2026-12-01');
    expect(toTimeInput(iso)).toBe('14:30');
  });

  it('gives null without a day, and the start of the day without a time', () => {
    expect(fromDayTime('', '14:30')).toBeNull();
    expect(toTimeInput(fromDayTime('2026-12-01', ''))).toBe('00:00');
  });
});
