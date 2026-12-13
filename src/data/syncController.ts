// Connects the sync logic (sync.ts) to the app: who is signed in, whether the
// local copy has changes Drive doesn't have, and what to ask on a conflict.
import { createEffect, createMemo, createSignal, onSettled } from 'solid-js';
import { createAutoSync } from './autoSync';
import type { SyncStatus } from './syncStatus';

export type { SyncStatus } from './syncStatus';
import { canonicalJson, emptyDocument, readDocument, writeDocument } from './document';
import { googleAuth, loadGoogle } from './google';
import { differences, type Difference } from './diff';
import type { AsapDocument } from './model';
import { driveRemote, type RemoteFile } from './remote';
import { hasLocalChanges, isAccountSwitch, keepLocal, keepRemote, NO_SYNC, sync, type Local, type SyncState } from './sync';

const KEY = 'asap.sync';

export interface Conflict {
  file: RemoteFile;
  json: string;
  /** When the Drive copy was saved. */
  savedAt: string;
  /** The applications that differ, to help the user choose. */
  differences: Difference[];
}

/** Someone signed in with a different account than the one whose data this browser holds. */
export interface AccountSwitch {
  previous: string;
  next: string;
}

/** What an automatic sync did. */
export type AutoSyncResult = 'synced' | 'skipped' | 'conflict' | 'failed';

export interface Sync {
  /** False until a Google client ID is set (see site.ts). */
  available: boolean;
  /** The signed-in Google account, or null in offline mode. */
  account: () => string | null;
  busy: () => boolean;
  /** True when the local copy has changes Drive doesn't have yet. */
  unsynced: () => boolean;
  conflict: () => Conflict | null;
  accountSwitch: () => AccountSwitch | null;
  /** After an account switch: remove this browser's data and load the new account's, or keep it. */
  resolveAccountSwitch: (choice: 'remove' | 'keep') => Promise<void>;
  cancelAccountSwitch: () => void;
  signIn: () => Promise<void>;
  syncNow: () => Promise<void>;
  /** A sync without the user: no sign-in request, and a conflict waits for syncNow. */
  autoSync: () => Promise<AutoSyncResult>;
  /**
   * Called when a change starts (SYNC-006). It syncs first, and without a
   * valid sign-in it asks Google for one. False when the change must not start: a conflict
   * or an account switch opened.
   */
  beforeChange: () => Promise<boolean>;
  status: () => SyncStatus;
  resolve: (keep: 'local' | 'remote') => Promise<void>;
  cancelConflict: () => void;
  signOut: (removeLocal: boolean) => void;
}

interface Deps {
  clientId: string;
  /** A tracking read of the whole document (deep), for the unsynced check. */
  doc: () => AsapDocument;
  /** The document as JSON to upload. */
  json: () => string;
  readOnly: () => boolean;
  /** Replaces the local document with downloaded JSON. */
  replace: (json: string) => void;
  /** Empties the local copy (signing out with "remove the data"). */
  clear: () => void;
  notify: (message: string) => void;
  /** Runs a change that replaces data, then offers Undo. */
  withUndo: (message: string, change: () => void) => void;
  /** Offers Undo back to the given JSON. */
  offerUndo: (json: string, message: string) => void;
}

/** The content of a document: canonical JSON without the saved-at stamp. */
function contentOf(document: AsapDocument): string {
  return canonicalJson({ ...document, savedAt: '' });
}

function contentOfJson(json: string): string {
  return contentOf(readDocument(JSON.parse(json)).document);
}

export function createSync(deps: Deps): Sync {
  const available = deps.clientId !== '';
  const auth = available ? googleAuth(deps.clientId) : null;
  const remote = driveRemote(() => auth!.token());

  const [state, setState] = createSignal<SyncState>(loadState());
  const [busy, setBusy] = createSignal(false);
  const [conflict, setConflict] = createSignal<Conflict | null>(null);
  const [accountSwitch, setAccountSwitch] = createSignal<AccountSwitch | null>(null);
  /** True after an automatic sync found a conflict or failed, until a sync succeeds. */
  const [stuck, setStuck] = createSignal(false);
  /** True once this tab, or another one, synced in this visit: then "Synced" is a checked fact. */
  const [checked, setChecked] = createSignal(false);

  const localContent = createMemo(() => contentOf(deps.doc()));
  const empty = createMemo(() => deps.doc().applications.length === 0);
  const unsynced = createMemo(() => state().account !== null && hasLocalChanges(state(), { json: '', content: localContent(), empty: empty() }));

  function save(next: SyncState) {
    setState(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // Without storage, the sync state lasts until the page closes.
    }
  }

  // Values are read here, in event handlers, not in tracking scopes.
  const local = (): Local => ({ json: deps.json(), content: localContent(), empty: empty() });

  /** Saves the state after a successful sync. */
  function saveSynced(next: SyncState) {
    save({ ...next, lastSyncedAt: new Date().toISOString() });
    setChecked(true);
    setStuck(false);
  }

  // A sync right after each change (SYNC-001).
  const auto = createAutoSync({ canSync: () => !busy(), sync: async () => void (await autoSync()), delayMs: 0 });

  // Remember when the local copy first changed after the last sync, in the shared state.
  createEffect(
    () => ({ pending: unsynced(), current: state() }),
    ({ pending, current }) => {
      if (pending && current.changedSince === null) save({ ...current, changedSince: new Date().toISOString() });
    },
  );
  // Each change waits for an automatic sync.
  createEffect(
    () => ({ content: localContent(), pending: unsynced() }),
    ({ pending }) => {
      if (pending) auto.changed();
    },
  );

  onSettled(() => {
    if (available && state().account) void loadGoogle().catch(() => {});
    // The browser's own "Leave site?" warning, while Drive is missing changes.
    const warn = (event: BeforeUnloadEvent) => {
      if (unsynced()) event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    // Another tab synced or signed out: all tabs show the same state.
    const shared = (event: StorageEvent) => {
      if (event.key !== KEY) return;
      const next = parseState(event.newValue);
      // Another tab synced: this browser's data matches Drive too.
      if (next.lastSyncedAt !== null && next.lastSyncedAt !== state().lastSyncedAt) setChecked(true);
      setState(next);
    };
    window.addEventListener('storage', shared);
    // Leaving the tab: sync now, as the tab may close. Coming back: load what
    // changed on another device meanwhile (autoSync does nothing without a valid sign-in).
    const hide = () => {
      if (document.visibilityState === 'hidden') auto.hidden();
      else void autoSync();
    };
    document.addEventListener('visibilitychange', hide);
    return () => {
      window.removeEventListener('beforeunload', warn);
      window.removeEventListener('storage', shared);
      document.removeEventListener('visibilitychange', hide);
      auto.dispose();
    };
  });

  async function run(task: () => Promise<void>) {
    if (busy()) return;
    setBusy(true);
    try {
      await task();
    } catch (error) {
      deps.notify(error instanceof Error ? error.message : 'Sync did not complete.');
    } finally {
      setBusy(false);
    }
  }

  async function syncNow() {
    if (!available) return;
    if (deps.readOnly()) {
      deps.notify('This data is from a newer version of ASAP, so it is not synced.');
      return;
    }
    // Read everything first: the work below happens after the click, outside any tracking.
    let current = state();
    const copy = local();
    const localDoc = deps.doc();
    await run(async () => {
      const account = await remote.account();
      // This browser holds someone else's data: ask before anything moves.
      if (isAccountSwitch(current, account, copy)) {
        setAccountSwitch({ previous: current.owner!, next: account });
        return;
      }
      if (current.account !== account) {
        current = { ...NO_SYNC, account, owner: current.owner };
        save(current);
      }
      await syncAs(account, current, copy, localDoc);
    });
  }

  async function autoSync(): Promise<AutoSyncResult> {
    const current = state();
    if (!available || deps.readOnly() || !current.account || !auth!.hasToken() || busy()) return 'skipped';
    const copy = local();
    setBusy(true);
    try {
      const result = await sync(remote, current, copy, contentOfJson);
      // A conflict waits for the Sync button (SYNC-005).
      if (result.outcome.kind === 'conflict') {
        setStuck(true);
        return 'conflict';
      }
      if (result.outcome.kind === 'downloaded') {
        deps.replace(result.outcome.json);
        deps.notify('Loaded the latest data from Google Drive.');
      }
      saveSynced({ ...result.state, owner: current.account });
      return 'synced';
    } catch {
      // The status shows it (UX-002): no notice.
      setStuck(true);
      return 'failed';
    } finally {
      setBusy(false);
    }
  }

  async function beforeChange(): Promise<boolean> {
    if (!available || deps.readOnly() || busy()) return true;
    let current = state();
    if (!current.account) return true;
    const signedIn = auth!.hasToken();
    const copy = local();
    const localDoc = deps.doc();
    setBusy(true);
    try {
      // Without a valid sign-in, ask Google first, while the click still counts as a user action.
      if (!signedIn) await auth!.token();
      const account = signedIn ? current.account : await remote.account();
      if (isAccountSwitch(current, account, copy)) {
        setAccountSwitch({ previous: current.owner!, next: account });
        return false;
      }
      if (current.account !== account) {
        current = { ...NO_SYNC, account, owner: current.owner };
        save(current);
      }
      return await syncAs(account, current, copy, localDoc);
    } catch {
      // The change starts anyway; the status shows that Drive was not checked (UX-002).
      setStuck(true);
      return true;
    } finally {
      setBusy(false);
    }
  }

  /** One sync for `account`, from the given state and local copy. False on a conflict. */
  async function syncAs(account: string, current: SyncState, copy: Local, localDoc: AsapDocument): Promise<boolean> {
    const result = await sync(remote, current, copy, contentOfJson);
    const outcome = result.outcome;
    if (outcome.kind === 'conflict') {
      const remoteDoc = readDocument(JSON.parse(outcome.json)).document;
      setConflict({
        file: outcome.file,
        json: outcome.json,
        savedAt: remoteDoc.savedAt,
        differences: differences(localDoc, remoteDoc),
      });
      return false;
    }
    if (outcome.kind === 'downloaded') {
      deps.replace(outcome.json);
      deps.notify('Loaded the latest data from Google Drive.');
    }
    saveSynced({ ...result.state, owner: account });
    return true;
  }

  return {
    available,
    account: () => state().account,
    busy,
    unsynced,
    conflict,
    accountSwitch,
    async resolveAccountSwitch(choice) {
      const open = accountSwitch();
      if (!open) return;
      setAccountSwitch(null);
      // Removing: the local copy becomes empty now, so build the empty copy
      // directly (in Solid 2, store reads lag writes until the update applies).
      const copy = choice === 'remove' ? emptyLocal() : local();
      const localDoc = choice === 'remove' ? emptyDocument() : deps.doc();
      if (choice === 'remove') deps.clear();
      const fresh: SyncState = { ...NO_SYNC, account: open.next, owner: open.next };
      save(fresh);
      await run(async () => void (await syncAs(open.next, fresh, copy, localDoc)));
    },
    cancelAccountSwitch: () => setAccountSwitch(null),
    signIn: syncNow,
    syncNow,
    autoSync,
    beforeChange,
    status() {
      const current = state();
      if (!current.account) return { kind: 'offline', since: null };
      if (busy()) return { kind: 'syncing', since: null };
      if (unsynced()) {
        if (stuck() || !auth?.hasToken()) return { kind: 'stuck', since: current.changedSince ?? current.lastSyncedAt };
        return { kind: 'pending', since: null };
      }
      if (stuck()) return { kind: 'stuck', since: current.lastSyncedAt };
      if (!checked()) return { kind: 'unchecked', since: current.lastSyncedAt };
      return { kind: 'synced', since: null };
    },
    async resolve(keep) {
      const open = conflict();
      if (!open) return;
      const current = state();
      const copy = local();
      await run(async () => {
        if (keep === 'local') {
          saveSynced({ ...(await keepLocal(remote, current, open.file, copy)), owner: current.account });
          deps.offerUndo(open.json, "Kept this browser's data. It replaced the copy in Google Drive.");
        } else {
          deps.withUndo("Loaded the data from Google Drive. It replaced this browser's copy.", () =>
            deps.replace(open.json),
          );
          saveSynced({ ...keepRemote(current, open.file, contentOfJson(open.json)), owner: current.account });
        }
        setConflict(null);
      });
    },
    cancelConflict: () => setConflict(null),
    signOut(removeLocal) {
      auth?.forget();
      // Remember whose data stays here, so another account signing in later is asked first.
      save({ ...NO_SYNC, owner: removeLocal ? null : state().owner });
      if (removeLocal) deps.clear();
    },
  };
}

/** The local copy as it is right after removing the data. */
function emptyLocal(): Local {
  const document = emptyDocument();
  return { json: writeDocument(document), content: contentOf(document), empty: true };
}

function loadState(): SyncState {
  try {
    return parseState(localStorage.getItem(KEY));
  } catch {
    return NO_SYNC;
  }
}

function parseState(json: string | null): SyncState {
  try {
    // syncedHash is from before the content was kept. Without content, the next
    // Sync compares the copies once more.
    const { syncedHash: _old, ...stored } = JSON.parse(json ?? '{}');
    return { ...NO_SYNC, ...stored };
  } catch {
    return NO_SYNC;
  }
}
