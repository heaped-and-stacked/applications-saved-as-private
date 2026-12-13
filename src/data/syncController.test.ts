import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot, createSignal, flush } from 'solid-js';
import { canonicalJson, emptyDocument, readDocument, writeDocument } from './document';
import type { AsapDocument } from './model';
import type { Remote, RemoteFile } from './remote';

// The Google sign-in and the Drive file, replaced by fakes the tests control.
const google = vi.hoisted(() => ({ valid: false, token: vi.fn() }));
const drive = vi.hoisted(() => ({
  file: null as (RemoteFile & { json: string }) | null,
  fail: false,
  calls: 0,
}));

vi.mock('./google', () => ({
  loadGoogle: async () => {},
  googleAuth: () => ({
    token: google.token,
    hasToken: () => google.valid,
    forget: () => {
      google.valid = false;
    },
  }),
}));

vi.mock('./remote', () => ({
  driveRemote: (): Remote => {
    const touch = () => {
      drive.calls++;
      if (drive.fail) throw new Error('Drive could not be reached.');
    };
    return {
      account: async () => (touch(), 'me@example.com'),
      find: async () => (touch(), drive.file && { id: drive.file.id, version: drive.file.version }),
      read: async () => (touch(), drive.file!.json),
      create: async (json) => {
        touch();
        drive.file = { id: 'f1', version: '1', json };
        return { id: 'f1', version: '1' };
      },
      update: async (_id, json) => {
        touch();
        drive.file = { id: 'f1', version: String(Number(drive.file!.version) + 1), json };
        return { id: 'f1', version: drive.file.version };
      },
    };
  },
}));

const { createSync } = await import('./syncController');

function documentWith(...companies: string[]): AsapDocument {
  return readDocument({
    app: 'asap',
    version: emptyDocument().version,
    savedAt: '',
    applications: companies.map((company) => ({ id: company, company })),
  }).document;
}

const contentOf = (document: AsapDocument) => canonicalJson({ ...document, savedAt: '' });

/** One tab of the app: a document and its sync controller. */
function openTab(initial: AsapDocument) {
  const notify = vi.fn();
  return createRoot((dispose) => {
    const [doc, setDoc] = createSignal(initial);
    const sync = createSync({
      clientId: 'test-client',
      doc,
      json: () => writeDocument(doc()),
      readOnly: () => false,
      replace: (json) => setDoc(readDocument(JSON.parse(json)).document),
      clear: () => setDoc(emptyDocument()),
      notify,
      withUndo: (_message, change) => change(),
      offerUndo: () => {},
    });
    flush();
    return {
      sync,
      notify,
      current: doc,
      dispose,
      edit(next: AsapDocument) {
        setDoc(next);
        flush();
      },
    };
  });
}

/** This browser and Drive both hold `synced`, from a sync with me@example.com. */
function syncedBefore(synced: AsapDocument) {
  drive.file = { id: 'f1', version: '1', json: writeDocument(synced) };
  localStorage.setItem(
    'asap.sync',
    JSON.stringify({ account: 'me@example.com', owner: 'me@example.com', fileId: 'f1', version: '1', syncedContent: contentOf(synced) }),
  );
}

function storedState() {
  return JSON.parse(localStorage.getItem('asap.sync') ?? '{}');
}

const tabs: { dispose: () => void }[] = [];
function tab(initial: AsapDocument) {
  const opened = openTab(initial);
  tabs.push(opened);
  return opened;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-13T10:00:00Z'));
  const store = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, String(value)),
    removeItem: (key: string) => void store.delete(key),
  });
  const events = new EventTarget();
  vi.stubGlobal('window', events);
  vi.stubGlobal('document', Object.assign(new EventTarget(), { visibilityState: 'visible' }));
  google.valid = false;
  google.token.mockReset();
  google.token.mockResolvedValue('token');
  drive.file = null;
  drive.fail = false;
  drive.calls = 0;
});

afterEach(() => {
  tabs.splice(0).forEach((opened) => opened.dispose());
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('autoSync', () => {
  it('C4: without a valid token, skips without a Drive call or a token request', async () => {
    syncedBefore(documentWith('Acme'));
    const app = tab(documentWith('Acme'));
    app.edit(documentWith('Acme', 'Globex'));
    drive.calls = 0;
    expect(await app.sync.autoSync()).toBe('skipped');
    expect(drive.calls).toBe(0);
    expect(google.token).not.toHaveBeenCalled();
  });

  it('C5: with a valid token and only local changes, writes to Drive', async () => {
    syncedBefore(documentWith('Acme'));
    google.valid = true;
    const app = tab(documentWith('Acme'));
    app.edit(documentWith('Acme', 'Globex'));
    expect(app.sync.unsynced()).toBe(true);
    expect(await app.sync.autoSync()).toBe('synced');
    flush();
    expect(app.sync.unsynced()).toBe(false);
    expect(contentOf(readDocument(JSON.parse(drive.file!.json)).document)).toBe(contentOf(documentWith('Acme', 'Globex')));
  });

  it('C5: a conflict leaves the pop-up closed until Sync is pressed', async () => {
    syncedBefore(documentWith('Acme'));
    drive.file = { id: 'f1', version: '2', json: writeDocument(documentWith('Acme', 'Initech')) };
    google.valid = true;
    const app = tab(documentWith('Acme'));
    app.edit(documentWith('Acme', 'Globex'));
    expect(await app.sync.autoSync()).toBe('conflict');
    expect(app.sync.conflict()).toBeNull();
    await app.sync.syncNow();
    expect(app.sync.conflict()).not.toBeNull();
  });

  it('C6: a failed Drive call returns failed and shows no notice', async () => {
    syncedBefore(documentWith('Acme'));
    google.valid = true;
    const app = tab(documentWith('Acme'));
    app.edit(documentWith('Acme', 'Globex'));
    drive.fail = true;
    expect(await app.sync.autoSync()).toBe('failed');
    expect(app.notify).not.toHaveBeenCalled();
  });
});

describe('status', () => {
  it('C7: is stuck since the first change when no valid token exists', () => {
    syncedBefore(documentWith('Acme'));
    const app = tab(documentWith('Acme'));
    expect(app.sync.status()).toEqual({ kind: 'unchecked', since: null });
    app.edit(documentWith('Acme', 'Globex'));
    vi.setSystemTime(new Date('2026-12-13T10:30:00Z'));
    app.edit(documentWith('Acme', 'Globex', 'Initech'));
    expect(app.sync.status()).toEqual({ kind: 'stuck', since: '2026-12-13T10:00:00.000Z' });
  });

  it('C7: is pending while an automatic sync can run', () => {
    syncedBefore(documentWith('Acme'));
    google.valid = true;
    const app = tab(documentWith('Acme'));
    app.edit(documentWith('Acme', 'Globex'));
    expect(app.sync.status().kind).toBe('pending');
  });

  it('C7: is stuck after an automatic sync found a conflict or failed', async () => {
    syncedBefore(documentWith('Acme'));
    google.valid = true;
    const app = tab(documentWith('Acme'));
    app.edit(documentWith('Acme', 'Globex'));
    drive.fail = true;
    await app.sync.autoSync();
    flush();
    expect(app.sync.status()).toEqual({ kind: 'stuck', since: '2026-12-13T10:00:00.000Z' });
  });

  it('C7: is offline when signed out', () => {
    const app = tab(documentWith('Acme'));
    expect(app.sync.status()).toEqual({ kind: 'offline', since: null });
  });

  it('C8: the time of the first change is shared, kept after a reload, and cleared by a sync', async () => {
    syncedBefore(documentWith('Acme'));
    const first = tab(documentWith('Acme'));
    first.edit(documentWith('Acme', 'Globex'));
    expect(storedState().changedSince).toBe('2026-12-13T10:00:00.000Z');

    vi.setSystemTime(new Date('2026-12-13T11:00:00Z'));
    const reloaded = tab(documentWith('Acme', 'Globex'));
    expect(reloaded.sync.status()).toEqual({ kind: 'stuck', since: '2026-12-13T10:00:00.000Z' });

    google.valid = true;
    expect(await reloaded.sync.autoSync()).toBe('synced');
    flush();
    expect(storedState().changedSince ?? null).toBeNull();
    expect(reloaded.sync.status()).toEqual({ kind: 'synced', since: null });
  });
});

/** As syncedBefore, with the time of that sync in the sync state. */
function syncedAt(synced: AsapDocument, time: string) {
  syncedBefore(synced);
  localStorage.setItem('asap.sync', JSON.stringify({ ...storedState(), lastSyncedAt: time }));
}

/** Google gives a token when asked, as after the user's click. */
function googleGivesToken() {
  google.token.mockImplementation(async () => {
    google.valid = true;
    return 'token';
  });
}

const companies = (document: AsapDocument) => document.applications.map((app) => app.company);

describe('beforeChange (task 002)', () => {
  it('C1: without a valid token, requests one, syncs, and lets the change start', async () => {
    syncedAt(documentWith('Acme'), '2026-12-13T09:00:00.000Z');
    googleGivesToken();
    const app = tab(documentWith('Acme'));
    drive.calls = 0;
    expect(await app.sync.beforeChange()).toBe(true);
    expect(google.token).toHaveBeenCalledTimes(1);
    expect(drive.calls).toBeGreaterThan(0);
    flush();
    expect(app.sync.status().kind).toBe('synced');
  });

  it('C1: with a valid token, checks Drive without a token request, and lets the change start', async () => {
    syncedAt(documentWith('Acme'), '2026-12-13T09:00:00.000Z');
    google.valid = true;
    const app = tab(documentWith('Acme'));
    drive.calls = 0;
    expect(await app.sync.beforeChange()).toBe(true);
    expect(drive.calls).toBeGreaterThan(0);
    expect(google.token).not.toHaveBeenCalled();
  });

  it('C2: with a valid token, loads a change made on another device before the change starts', async () => {
    syncedAt(documentWith('Acme'), '2026-12-13T09:00:00.000Z');
    google.valid = true;
    const app = tab(documentWith('Acme'));
    drive.file = { id: 'f1', version: '2', json: writeDocument(documentWith('Acme', 'Initech')) };
    expect(await app.sync.beforeChange()).toBe(true);
    flush();
    expect(companies(app.current())).toEqual(['Acme', 'Initech']);
  });

  it('C2: loads a newer Drive copy before the change starts', async () => {
    syncedAt(documentWith('Acme'), '2026-12-13T09:00:00.000Z');
    drive.file = { id: 'f1', version: '2', json: writeDocument(documentWith('Acme', 'Initech')) };
    googleGivesToken();
    const app = tab(documentWith('Acme'));
    expect(await app.sync.beforeChange()).toBe(true);
    flush();
    expect(companies(app.current())).toEqual(['Acme', 'Initech']);
  });

  it('C3: when both changed, opens the conflict and the change does not start', async () => {
    syncedAt(documentWith('Acme'), '2026-12-13T09:00:00.000Z');
    drive.file = { id: 'f1', version: '2', json: writeDocument(documentWith('Acme', 'Initech')) };
    googleGivesToken();
    const app = tab(documentWith('Acme'));
    app.edit(documentWith('Acme', 'Globex'));
    expect(await app.sync.beforeChange()).toBe(false);
    expect(app.sync.conflict()).not.toBeNull();
  });

  it('C4: when the token request fails, the change starts, with no notice, and the status is stuck', async () => {
    syncedAt(documentWith('Acme'), '2026-12-13T09:00:00.000Z');
    google.token.mockRejectedValue(new Error('Sign-in was closed before it finished.'));
    const app = tab(documentWith('Acme'));
    expect(await app.sync.beforeChange()).toBe(true);
    flush();
    expect(app.notify).not.toHaveBeenCalled();
    expect(app.sync.status()).toEqual({ kind: 'stuck', since: '2026-12-13T09:00:00.000Z' });
  });

  it('C4: when Drive fails, the change starts, with no notice, and the status is stuck', async () => {
    syncedAt(documentWith('Acme'), '2026-12-13T09:00:00.000Z');
    googleGivesToken();
    drive.fail = true;
    const app = tab(documentWith('Acme'));
    expect(await app.sync.beforeChange()).toBe(true);
    flush();
    expect(app.notify).not.toHaveBeenCalled();
    expect(app.sync.status().kind).toBe('stuck');
  });
});

describe('sync right after a change (task 002)', () => {
  it('C5: a change reaches Drive with no wait', async () => {
    syncedAt(documentWith('Acme'), '2026-12-13T09:00:00.000Z');
    google.valid = true;
    const app = tab(documentWith('Acme'));
    app.edit(documentWith('Acme', 'Globex'));
    // waitFor moves the fake clock by at most 1 s, far less than the old 5 s wait.
    await vi.waitFor(() => expect(companies(readDocument(JSON.parse(drive.file!.json)).document)).toEqual(['Acme', 'Globex']));
  });
});

describe('status in a new visit (task 002)', () => {
  it('C6: is unchecked with the last sync time until this tab syncs, then synced', async () => {
    syncedAt(documentWith('Acme'), '2026-12-13T09:00:00.000Z');
    googleGivesToken();
    const app = tab(documentWith('Acme'));
    expect(app.sync.status()).toEqual({ kind: 'unchecked', since: '2026-12-13T09:00:00.000Z' });
    await app.sync.beforeChange();
    flush();
    expect(app.sync.status()).toEqual({ kind: 'synced', since: null });
    expect(storedState().lastSyncedAt).toBe('2026-12-13T10:00:00.000Z');
  });
});

describe('back to the tab (task 002)', () => {
  it('C10: with a valid token, loads a change made on another device when the tab becomes visible', async () => {
    syncedAt(documentWith('Acme'), '2026-12-13T09:00:00.000Z');
    google.valid = true;
    const app = tab(documentWith('Acme'));
    drive.file = { id: 'f1', version: '2', json: writeDocument(documentWith('Acme', 'Initech')) };
    Object.assign(document, { visibilityState: 'visible' });
    document.dispatchEvent(new Event('visibilitychange'));
    await vi.waitFor(() => {
      flush();
      expect(companies(app.current())).toEqual(['Acme', 'Initech']);
    });
  });

  it('C10: without a valid token, makes no Drive call when the tab becomes visible', async () => {
    syncedAt(documentWith('Acme'), '2026-12-13T09:00:00.000Z');
    tab(documentWith('Acme'));
    drive.calls = 0;
    Object.assign(document, { visibilityState: 'visible' });
    document.dispatchEvent(new Event('visibilitychange'));
    await vi.advanceTimersByTimeAsync(100);
    expect(drive.calls).toBe(0);
    expect(google.token).not.toHaveBeenCalled();
  });
});
