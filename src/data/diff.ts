// What differs between two copies of the document, application by
// application, so the user can choose a copy after a sync conflict.
import { canonicalJson } from './document';
import type { Application, AsapDocument, Result } from './model';

export type Part = 'details' | 'rounds' | 'notes' | 'result';

/** The facts shown for one copy of an application. */
export interface Side {
  rounds: number;
  notes: number;
  result: Result;
  updatedAt: string;
}

export interface Difference {
  id: string;
  company: string;
  role: string;
  /** The parts that differ. Empty when the application is in one copy only. */
  parts: Part[];
  /** Null when this copy doesn't have the application. */
  local: Side | null;
  remote: Side | null;
}

export function differences(local: AsapDocument, remote: AsapDocument): Difference[] {
  const remoteById = new Map(remote.applications.map((a) => [a.id, a]));
  const localIds = new Set(local.applications.map((a) => a.id));
  const list: Difference[] = [];
  for (const mine of local.applications) {
    const theirs = remoteById.get(mine.id);
    if (!theirs) {
      list.push(entry(mine, [], mine, null));
      continue;
    }
    const parts = changedParts(mine, theirs);
    if (parts.length > 0) list.push(entry(mine, parts, mine, theirs));
  }
  for (const theirs of remote.applications) {
    if (!localIds.has(theirs.id)) list.push(entry(theirs, [], null, theirs));
  }
  return list;
}

function changedParts(a: Application, b: Application): Part[] {
  const parts: Part[] = [];
  if (!same(details(a), details(b))) parts.push('details');
  if (!same(a.rounds, b.rounds)) parts.push('rounds');
  if (!same(a.notes, b.notes)) parts.push('notes');
  if (a.result !== b.result || a.closedDate !== b.closedDate) parts.push('result');
  return parts;
}

/** Everything that the other parts don't cover. The edit stamp is not content. */
function details(application: Application): Record<string, unknown> {
  const { rounds: _r, notes: _n, result: _s, closedDate: _c, updatedAt: _u, ...rest } = application;
  return rest;
}

function same(a: unknown, b: unknown): boolean {
  return canonicalJson(a) === canonicalJson(b);
}

function entry(application: Application, parts: Part[], local: Application | null, remote: Application | null): Difference {
  return {
    id: application.id,
    company: application.company,
    role: application.role,
    parts,
    local: local && side(local),
    remote: remote && side(remote),
  };
}

function side(application: Application): Side {
  return {
    rounds: application.rounds.length,
    notes: application.notes.length,
    result: application.result,
    updatedAt: application.updatedAt,
  };
}
