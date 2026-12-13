# Sync before a change

- **Status:** Done
- **Feature:** [Sync](/docs/design/model.md#sync)
- **Depends on:** [001](/tasks/done/001-automatic-sync.md)
- **Test writer:** claude
- **Implementer:** claude
- **Misses:** 0

## Goal

A change starts on the latest copy and reaches Drive right after it, with no Sync click, and the status says whether this browser matches Drive.

## Questions

- [action] C9 (implementer): the developer checks the live site and a phone before the pull request merges. The agent cannot sign in, and the Google client allows no localhost origin.
  - Done (developer): partly, see Evidence.

## Acceptance criteria

- **C1:** Without a valid Google token, `beforeChange()` requests a token, syncs, and resolves `true`. With a valid token, it syncs without a token request and resolves `true`. See [SYNC-006](/docs/decisions.md#sync-006).
- **C2:** When Drive changed and this browser did not, `beforeChange()` loads the Drive copy before it resolves `true`, with or without a valid token at the start.
- **C3:** When both changed, `beforeChange()` sets `conflict()` and resolves `false`. See [SYNC-005](/docs/decisions.md#sync-005).
- **C4:** When the token request or a Drive call fails, `beforeChange()` resolves `true`, shows no notice, and `status()` is `'stuck'`.
- **C5:** With a valid token, a change reaches Drive with no wait: once the pending timers run at 0 ms. See [SYNC-001](/docs/decisions.md#sync-001).
- **C6:** Before a sync in this tab, without local changes, `status()` is `'unchecked'`, with `since` the time of the last sync. After a sync in this tab, it is `'synced'`. The time of the last sync is in the shared sync state. See [UX-002](/docs/decisions.md#ux-002).
- **C7:** `statusText()` gives "Last synced 14:02", "Not synced since 14:02", "Synced", "Not synced" and "Syncing…". A time from another day shows its date too, such as "Last synced 12 Dec, 14:02".
- **C8:** Each change action in SYNC-006 calls `beforeChange()` first and starts only when it resolves `true`. Evidence: the list of call sites, and a click on each in the dev preview.
- **C10:** With a valid token, ASAP syncs when the tab becomes visible, so a change made on another device shows. Without one, it makes no Drive call and requests no token. See [SYNC-001](/docs/decisions.md#sync-001).
- **C9:** On the live site, in a new visit, a click on Add opens Google's pop-up, syncs, then opens the form. A change made on a phone, with the screen locked at once, shows on the computer at its next change. Evidence: the developer's check.

## Boundary

- `Sync.beforeChange(): Promise<boolean>` in `src/data/syncController.ts`: `true` when the change can start.
- `Sync.status()`: the kind `'unchecked'` is new. `since` is the time of the first change, or of the last sync when no change waits.
- `SyncState.lastSyncedAt: string | null` in `src/data/sync.ts`.
- `statusText(status: SyncStatus, now: Date): string` in `src/data/syncStatus.ts`.
- The screens: the change actions in SYNC-006, in `src/pages/Home.tsx`, `src/pages/Application.tsx`, `src/components/Rounds.tsx`, `src/components/Notes.tsx`, and Upload in the top bar.

## Plan

1. Add `lastSyncedAt` to the sync state. A sync sets it.
2. Add `beforeChange()`: without a valid token, run the same steps as `syncNow()`, with no notice on failure. A conflict opens the pop-up.
3. Keep a per-tab flag for "synced in this visit". Add the kind `'unchecked'` to `status()`.
4. Move the status text to `src/data/syncStatus.ts`, with the date rule.
5. Create the timing module with a delay of 0.
6. Call `beforeChange()` at each change action.
7. Update the README section "Where your data lives".

Plan estimate: about 150 lines.

## Acceptance tests

- [src/data/syncController.test.ts](/src/data/syncController.test.ts)
- [src/data/syncStatus.test.ts](/src/data/syncStatus.test.ts)

## Evidence

- Test approval: the tests were committed before the code, in "Acceptance tests for task 002". One task 001 test changed there: it expected "synced" at opening, which UX-002 now calls "unchecked".
- C1 to C7 and C10: the tests above pass. `npm run verify` passes: 73 tests.
- C8: `startChange` in `src/data/store.tsx` calls `beforeChange()`. Call sites: Add (Home); Close application, Reopen and Edit (Application); Add round and a round's Edit (Rounds); Add note and a note's Edit (Notes). Delete is inside the Edit pop-up. Upload calls `beforeChange()` after the file is chosen, because the file chooser needs the click.
- C8 in the dev preview: offline, Add opened the form at once. Signed in without a token, Add asked Google for a token. The pane blocked the pop-up, the form opened, and the status stayed amber.
- C9, on v1.1.0-rc.1 (developer): a sign-in at Add worked, and so did signing out with the data removed, then signing in again. A closed Google pop-up let the change start with the amber status. The phone test found a gap: a tab with a valid sign-in did not check Drive, so an edit on the computer ran into a conflict with the phone's note. The task then added the check before every change and the sync on return to the tab (C1, C2, C10). Those additions were not checked on the live site.
- Usage: about 70k tokens for planning and build, one context, a rough estimate.

## Notes

- Lightweight mode: one agent takes both build roles, and the tests are committed first.
