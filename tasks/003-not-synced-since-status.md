# Not synced since status

- **Status:** Ready
- **Feature:** [Sync](/docs/design/model.md#sync)
- **Depends on:** [002](/tasks/002-automatic-sync-in-the-app.md)
- **Test writer:** claude
- **Implementer:** claude
- **Misses:** 0

## Goal

The status shows an amber "Not synced since HH:MM" when ASAP cannot sync, so the user sees it without an interruption.

## Questions

- [judgment] C1 (implementer): the look of the amber status in the light and dark themes.
  - Context: the status sits in the top bar next to the Sync button. It must stand out from "Not synced" without looking like an error.
  - Options: an amber text color only, or an amber background like the "Offline mode" badge.
  - Proposal: the amber background of the "Offline mode" badge, which the top bar already uses.

## Acceptance criteria

- **C1:** With local changes and no valid Google token, the status shows "Not synced since HH:MM" in amber. HH:MM is the local time of the first change after the last sync. See [UX-002](/docs/decisions.md#ux-002).
- **C2:** After an automatic sync returns `'conflict'` or `'failed'`, the status shows the same amber text.
- **C3:** While an automatic sync is due and can run, the status shows "Not synced" without amber.
- **C4:** After a sync, the status shows "Synced". The time of the first change resets.
- **C5:** The time of the first change is the same in every tab, and stays after a reload.

## Boundary

- `Sync.status(): { kind: 'offline' | 'synced' | 'syncing' | 'pending' | 'stuck'; since: string | null }` in `src/data/syncController.ts`. `since` is an ISO time for `'stuck'`, else null.
- The screen: the status in the top bar, in `src/components/SyncControls.tsx`. C1 to C3 also need a screenshot as evidence.

## Plan

1. Keep `changedSince` in the sync state (`asap.sync`): set at the first change after a sync, cleared by a sync. The state is shared across tabs already.
2. Add `status()` to `createSync`, from the sync state, the busy flag, `hasToken()` and the last `autoSync()` result.
3. Show it in `SyncControls`, with the amber style.

Files: `src/data/sync.ts`, `src/data/syncController.ts`, `src/components/SyncControls.tsx`, `src/theme.css`. Plan estimate: about 70 lines.

## Acceptance tests

## Evidence

## Notes
