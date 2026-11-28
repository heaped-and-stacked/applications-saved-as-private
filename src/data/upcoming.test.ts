import { describe, expect, it } from 'vitest';
import { readDocument } from './document';
import type { Application } from './model';
import { byNextRound, nextRoundOf, splitRounds } from './upcoming';

const now = new Date('2026-11-28T12:00:00Z');
const app = (id: string, rounds: object[]): Application =>
  readDocument({ app: 'asap', version: 1, applications: [{ id, company: id, rounds }] }).document.applications[0];

describe('upcoming', () => {
  it('finds the soonest round that is dated, not cancelled and not started', () => {
    const a = app('a', [
      { id: 'past', at: '2026-11-20T10:00:00Z' },
      { id: 'cancelled', at: '2026-11-29T10:00:00Z', outcome: 'cancelled' },
      { id: 'later', at: '2026-12-05T10:00:00Z' },
      { id: 'soon', at: '2026-12-01T10:00:00Z' },
      { id: 'undated', at: null },
    ]);
    expect(nextRoundOf(a, now)?.id).toBe('soon');
  });

  it('lists only applications with an upcoming round, the soonest first', () => {
    const list = byNextRound(
      [
        app('late', [{ id: 'r', at: '2026-12-09T10:00:00Z' }]),
        app('none', [{ id: 'r', at: '2026-11-01T10:00:00Z' }]),
        app('early', [{ id: 'r', at: '2026-11-30T10:00:00Z' }]),
      ],
      now,
    );
    expect(list.map((a) => a.id)).toEqual(['early', 'late']);
  });

  it('puts rounds to come first, the soonest first, then past rounds, the newest first', () => {
    const a = app('a', [
      { id: 'old', at: '2026-10-01T10:00:00Z' },
      { id: 'undated', at: null },
      { id: 'later', at: '2026-12-05T10:00:00Z' },
      { id: 'recent', at: '2026-11-20T10:00:00Z' },
      { id: 'soon', at: '2026-12-01T10:00:00Z' },
    ]);
    const { coming, past } = splitRounds(a.rounds, now);
    expect(coming.map((r) => r.id)).toEqual(['soon', 'later', 'undated']);
    expect(past.map((r) => r.id)).toEqual(['recent', 'old']);
  });
});
