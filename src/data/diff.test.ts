import { describe, expect, it } from 'vitest';
import { differences } from './diff';
import { readDocument } from './document';
import type { AsapDocument } from './model';

const doc = (applications: object[]): AsapDocument => readDocument({ app: 'asap', version: 1, applications }).document;
const app = (id: string, more: object = {}) => ({ id, company: `Company ${id}`, role: 'Dev', color: 0, createdAt: 'c', updatedAt: 'u', ...more });

describe('differences', () => {
  it('lists nothing for equal copies, and ignores the edit stamp', () => {
    expect(differences(doc([app('a')]), doc([app('a', { updatedAt: 'later' })]))).toEqual([]);
  });

  it('ignores the order of fields', () => {
    const local = doc([app('a')]);
    const reordered = structuredClone(local);
    reordered.applications[0] = Object.fromEntries(Object.entries(reordered.applications[0]).reverse()) as never;
    expect(differences(local, reordered)).toEqual([]);
  });

  it('names the parts that differ, with the facts of each side', () => {
    const local = doc([app('a', { rounds: [{ id: 'r1' }, { id: 'r2' }], updatedAt: '2026-11-28T10:00:00Z' })]);
    const remote = doc([app('a', { rounds: [{ id: 'r1' }], role: 'Lead', result: 'rejected', closedDate: '2026-11-27' })]);
    const [difference] = differences(local, remote);
    expect(difference.parts).toEqual(['details', 'rounds', 'result']);
    expect(difference.local).toMatchObject({ rounds: 2, result: '', updatedAt: '2026-11-28T10:00:00Z' });
    expect(difference.remote).toMatchObject({ rounds: 1, result: 'rejected' });
  });

  it('lists applications that are in one copy only', () => {
    const list = differences(doc([app('a'), app('b')]), doc([app('a'), app('c')]));
    expect(list.map((d) => [d.id, d.local !== null, d.remote !== null])).toEqual([
      ['b', true, false],
      ['c', false, true],
    ]);
  });
});
