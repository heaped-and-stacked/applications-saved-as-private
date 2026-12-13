// What a press of Sync does. Plain async functions with no Solid, tested with
// a fake Remote.
//
// The rule: the local copy is the working copy, and Sync is the only step that
// writes to Drive. Before writing, ASAP checks whether Drive changed since the
// last sync. It never merges: when both sides changed, the user picks one.
import type { Remote, RemoteFile } from './remote';

/** What this browser remembers about the last sync. */
export interface SyncState {
  /** The Google account signed in now, or null when signed out. */
  account: string | null;
  /**
   * The account whose data this browser holds. Unlike account, it stays after
   * signing out (unless the data is removed), so a later sign-in with another
   * account is noticed.
   */
  owner: string | null;
  fileId: string | null;
  /** Drive's version of the file at the last sync. */
  version: string | null;
  /**
   * The document's content at the last sync (see Local.content). Compared
   * with the content now, it tells whether a side changed since.
   */
  syncedContent: string | null;
  /** When the local copy first changed after the last sync, as an ISO time. */
  changedSince: string | null;
  /** When this browser last synced, as an ISO time. */
  lastSyncedAt: string | null;
}

export const NO_SYNC: SyncState = { account: null, owner: null, fileId: null, version: null, syncedContent: null, changedSince: null, lastSyncedAt: null };

export interface Local {
  /** The document as JSON, ready to upload. */
  json: string;
  /** Its content: canonical JSON without the saved-at stamp, so the same content always gives the same text. */
  content: string;
  /** True when it has no applications: then there is nothing local to lose. */
  empty: boolean;
}

export type Outcome =
  | { kind: 'up-to-date' }
  | { kind: 'uploaded' }
  | { kind: 'downloaded'; json: string }
  | { kind: 'conflict'; json: string; file: RemoteFile };

export interface Result {
  outcome: Outcome;
  state: SyncState;
}

/** True when this browser holds another account's data, and someone else just signed in. */
export function isAccountSwitch(state: SyncState, account: string, local: Local): boolean {
  return state.owner !== null && state.owner !== account && !local.empty;
}

/** True when the local copy changed since the last sync. */
export function hasLocalChanges(state: SyncState, local: Local): boolean {
  return state.syncedContent === null ? !local.empty : local.content !== state.syncedContent;
}

/**
 * One sync. `contentOf` turns a downloaded file into content of the same kind
 * as `local.content`, so the same data compares equal however it was written.
 */
export async function sync(remote: Remote, state: SyncState, local: Local, contentOf: (json: string) => string): Promise<Result> {
  const file = await remote.find(state.fileId);
  const localChanged = hasLocalChanges(state, local);

  // Nothing in Drive yet: this browser's copy becomes the Drive copy.
  if (!file) {
    const created = await remote.create(local.json);
    return { outcome: { kind: 'uploaded' }, state: synced(state, created, local.content) };
  }

  const remoteChanged = file.id !== state.fileId || file.version !== state.version;
  if (!remoteChanged) {
    if (!localChanged) return { outcome: { kind: 'up-to-date' }, state };
    const updated = await remote.update(file.id, local.json);
    return { outcome: { kind: 'uploaded' }, state: synced(state, updated, local.content) };
  }

  // Drive changed since the last sync (or this browser never synced): look at it.
  const json = await remote.read(file.id);
  const remoteContent = contentOf(json);
  if (remoteContent === local.content) return { outcome: { kind: 'up-to-date' }, state: synced(state, file, local.content) };
  // Drive holds what this browser synced last: only its version number moved
  // (Drive can raise it after a write). Drive did not change.
  if (remoteContent === state.syncedContent) {
    if (!localChanged) return { outcome: { kind: 'up-to-date' }, state: synced(state, file, remoteContent) };
    const updated = await remote.update(file.id, local.json);
    return { outcome: { kind: 'uploaded' }, state: synced(state, updated, local.content) };
  }
  if (!localChanged) return { outcome: { kind: 'downloaded', json }, state: synced(state, file, remoteContent) };
  return { outcome: { kind: 'conflict', json, file }, state };
}

/** After a conflict, the user kept this browser's copy: it replaces the Drive copy. */
export async function keepLocal(remote: Remote, state: SyncState, file: RemoteFile, local: Local): Promise<SyncState> {
  const updated = await remote.update(file.id, local.json);
  return synced(state, updated, local.content);
}

/** After a conflict, the user kept the Drive copy: it replaces this browser's copy. */
export function keepRemote(state: SyncState, file: RemoteFile, remoteContent: string): SyncState {
  return synced(state, file, remoteContent);
}

function synced(state: SyncState, file: RemoteFile, content: string): SyncState {
  return { ...state, fileId: file.id, version: file.version, syncedContent: content, changedSince: null };
}

