// The text of the sync status in the top bar (UX-002). Plain functions, so
// the wording and the date rule can be tested without the app.
import { formatTime } from '../format';

/**
 * Where the data stands. 'unchecked': no sync in this visit yet, and since is
 * the last sync. 'pending': a sync is due. 'stuck': ASAP cannot sync without
 * the user, and since is the first change, or the last sync.
 */
export interface SyncStatus {
  kind: 'offline' | 'unchecked' | 'synced' | 'syncing' | 'pending' | 'stuck';
  since: string | null;
}

const DAY_MONTH = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });

/** "14:02" today, "12 Dec, 14:02" on another day. */
function when(iso: string, now: Date): string {
  const date = new Date(iso);
  const sameDay =
    date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate();
  return sameDay ? formatTime(date) : `${DAY_MONTH.format(date)}, ${formatTime(date)}`;
}

export function statusText(status: SyncStatus, now: Date): string {
  switch (status.kind) {
    case 'offline':
      return 'Offline mode';
    case 'synced':
      return 'Synced';
    case 'syncing':
      return 'Syncing…';
    case 'pending':
      return 'Not synced';
    case 'unchecked':
      return status.since ? `Last synced ${when(status.since, now)}` : 'Synced earlier';
    case 'stuck':
      return status.since ? `Not synced since ${when(status.since, now)}` : 'Not synced';
  }
}
