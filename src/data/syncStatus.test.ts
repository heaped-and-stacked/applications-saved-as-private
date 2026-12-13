import { describe, expect, it } from 'vitest';
import { statusText } from './syncStatus';

const now = new Date(2026, 11, 13, 15, 0);
const today = new Date(2026, 11, 13, 14, 2).toISOString();
const yesterday = new Date(2026, 11, 12, 14, 2).toISOString();

describe('statusText', () => {
  it('C7: gives the text for each state', () => {
    expect(statusText({ kind: 'synced', since: null }, now)).toBe('Synced');
    expect(statusText({ kind: 'pending', since: null }, now)).toBe('Not synced');
    expect(statusText({ kind: 'syncing', since: null }, now)).toBe('Syncing…');
    expect(statusText({ kind: 'unchecked', since: today }, now)).toBe('Last synced 14:02');
    expect(statusText({ kind: 'stuck', since: today }, now)).toBe('Not synced since 14:02');
  });

  it('C7: a time from another day shows its date too', () => {
    expect(statusText({ kind: 'unchecked', since: yesterday }, now)).toBe('Last synced 12 Dec, 14:02');
    expect(statusText({ kind: 'stuck', since: yesterday }, now)).toBe('Not synced since 12 Dec, 14:02');
  });

  it('without a known time, gives the state alone', () => {
    expect(statusText({ kind: 'unchecked', since: null }, now)).toBe('Synced earlier');
    expect(statusText({ kind: 'stuck', since: null }, now)).toBe('Not synced');
  });
});
