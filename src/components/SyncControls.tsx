import { createSignal, For, Show, useContext } from 'solid-js';
import Modal from './Modal';
import { DataContext } from '../data/store';
import { formatDateTime, formatTime } from '../format';
import type { SyncStatus } from '../data/syncController';
import type { Difference, Part, Side } from '../data/diff';
import { RESULT_LABELS } from '../data/model';

/** Where the data lives, and the buttons to sign in, sync and sign out. */
export default function SyncControls() {
  const data = useContext(DataContext);
  const sync = data.sync;
  const [signingOut, setSigningOut] = createSignal(false);

  return (
    <>
      <Show
        when={sync.account()}
        fallback={
          <>
            <span class="storage" title="Your data is saved in this browser only.">
              Offline mode
            </span>
            <button
              type="button"
              disabled={!sync.available || sync.busy()}
              title={
                sync.available
                  ? 'Sign in with Google to keep your data in your own Google Drive.'
                  : 'Google Drive sync is not set up yet.'
              }
              onClick={() => void sync.signIn()}
            >
              Sign in
            </button>
          </>
        }
      >
        {(account) => (
          <>
            <span class={['storage', sync.status().kind]} title={statusTitle(sync.status(), account())}>
              {statusText(sync.status())}
            </span>
            <button
              type="button"
              class={{ primary: sync.status().kind === 'stuck' }}
              disabled={sync.busy()}
              title="Save to Google Drive, or load changes made on another device."
              onClick={() => void sync.syncNow()}
            >
              Sync
            </button>
            <button type="button" title={`Signed in as ${account()}`} onClick={() => setSigningOut(true)}>
              Sign out
            </button>
          </>
        )}
      </Show>

      <Show when={signingOut()}>
        <SignOutDialog
          unsynced={sync.unsynced()}
          onClose={() => setSigningOut(false)}
          onSignOut={(removeLocal) => {
            sync.signOut(removeLocal);
            setSigningOut(false);
          }}
        />
      </Show>

      <Show when={sync.accountSwitch()}>
        {(change) => (
          <Modal title="Data from another account" onClose={() => sync.cancelAccountSwitch()}>
            <div class="form">
              <p>
                This browser holds data from <strong>{change().previous}</strong>, and you signed in as{' '}
                <strong>{change().next}</strong>.
              </p>
              <p>
                <strong>Remove it and load mine</strong> clears this browser and loads {change().next}'s data from
                Google Drive. The other account's Drive file isn't touched.
              </p>
              <p class="muted">Keep it only if that data is yours too: it will then sync with {change().next}'s Drive.</p>
              <div class="form-actions">
                <button type="button" onClick={() => sync.cancelAccountSwitch()}>
                  Cancel
                </button>
                <span class="spacer" />
                <button type="button" disabled={sync.busy()} onClick={() => void sync.resolveAccountSwitch('keep')}>
                  Keep it
                </button>
                <button
                  type="button"
                  class="primary"
                  disabled={sync.busy()}
                  onClick={() => void sync.resolveAccountSwitch('remove')}
                >
                  Remove it and load mine
                </button>
              </div>
            </div>
          </Modal>
        )}
      </Show>

      <Show when={sync.conflict()}>
        {(conflict) => (
          <Modal title="Changed in two places" onClose={() => sync.cancelConflict()}>
            <div class="form">
              <p>
                Google Drive and this browser both have changes since the last sync. ASAP doesn't merge them. Keep one
                copy. After that, Undo puts the other copy back.
              </p>
              <Show when={conflict().savedAt}>
                <p class="muted">Drive's copy was saved {formatDateTime(conflict().savedAt)}.</p>
              </Show>
              <ul class="conflict-list">
                <For each={conflict().differences} fallback={<li class="muted">The applications are the same. Only their order or other data differs.</li>}>
                  {(difference) => <DifferenceRow difference={difference} />}
                </For>
              </ul>
              <div class="form-actions">
                <button type="button" onClick={() => sync.cancelConflict()}>
                  Cancel
                </button>
                <span class="spacer" />
                <button type="button" disabled={sync.busy()} onClick={() => void sync.resolve('remote')}>
                  Keep Drive's
                </button>
                <button type="button" class="primary" disabled={sync.busy()} onClick={() => void sync.resolve('local')}>
                  Keep this browser's
                </button>
              </div>
            </div>
          </Modal>
        )}
      </Show>
    </>
  );
}

function SignOutDialog(props: { unsynced: boolean; onClose: () => void; onSignOut: (removeLocal: boolean) => void }) {
  let remove!: HTMLInputElement;
  return (
    <Modal title="Sign out" onClose={props.onClose}>
      <div class="form">
        <p>ASAP stops syncing with Google Drive. Your Drive file stays where it is.</p>
        <Show when={props.unsynced}>
          <p class="warning">This browser has changes that are not in Drive yet. Sync first to keep them there.</p>
        </Show>
        <label class="check">
          <input ref={remove} type="checkbox" />
          Also remove the data from this browser (for a shared computer)
        </label>
        <div class="form-actions">
          <span class="spacer" />
          <button type="button" onClick={() => props.onClose()}>
            Cancel
          </button>
          <button type="button" class="primary" onClick={() => props.onSignOut(remove.checked)}>
            Sign out
          </button>
        </div>
      </div>
    </Modal>
  );
}

const PART_LABELS: Record<Part, string> = { details: 'details', rounds: 'rounds', notes: 'notes', result: 'result' };

function DifferenceRow(props: { difference: Difference }) {
  const summary = () => {
    const d = props.difference;
    if (!d.remote) return 'Only in this browser';
    if (!d.local) return 'Only in Google Drive';
    return `Different: ${d.parts.map((part) => PART_LABELS[part]).join(', ')}`;
  };
  return (
    <li>
      <strong>{props.difference.company || 'No company'}</strong>
      <Show when={props.difference.role}> · {props.difference.role}</Show>
      <span class="muted"> · {summary()}</span>
      <dl class="conflict-sides">
        <dt>This browser</dt>
        <dd>{facts(props.difference.local)}</dd>
        <dt>Drive</dt>
        <dd>{facts(props.difference.remote)}</dd>
      </dl>
    </li>
  );
}

function facts(side: Side | null): string {
  if (!side) return '—';
  const parts = [
    plural(side.rounds, 'round'),
    plural(side.notes, 'note'),
    side.result ? RESULT_LABELS[side.result] : 'Active',
  ];
  if (side.updatedAt) parts.push(`edited ${formatDateTime(side.updatedAt)}`);
  return parts.join(' · ');
}

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

function statusText(status: SyncStatus): string {
  if (status.kind === 'syncing') return 'Syncing…';
  if (status.kind === 'synced') return 'Synced';
  if (status.kind === 'stuck' && status.since) return `Not synced since ${formatTime(new Date(status.since))}`;
  return 'Not synced';
}

function statusTitle(status: SyncStatus, account: string): string {
  if (status.kind === 'synced') return `In sync with ${account}'s Google Drive.`;
  if (status.kind === 'stuck') return 'This browser has changes that are not in Google Drive. Sync saves them.';
  return 'This browser has changes that are not in Google Drive yet. They are saved there in a few seconds.';
}
