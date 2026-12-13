# Automatic sync

- **Status:** Done
- **Feature:** [Sync](/docs/design/model.md#sync)
- **Depends on:** none
- **Test writer:** claude
- **Implementer:** claude
- **Misses:** 0

## Goal

ASAP syncs automatically while the Google sign-in is valid, and shows an amber status when it cannot sync.

## Questions

- [judgment] C7 (implementer): the look of the amber status in the light and dark themes.
  - Context: the status sits in the top bar next to the Sync button. It must stand out from "Not synced" without looking like an error.
  - Options: an amber text color only, or an amber background like the "Offline mode" badge.
  - Proposal: the amber background of the "Offline mode" badge, which the top bar already uses.
  - Default (implementer): the proposal. "Not synced" while a sync is due changed to a neutral grey, so only the stuck state is amber. The Sync button is highlighted only in the stuck state.
- [action] C9 (implementer): sign in with Google in the dev preview or on the site, make a change, and look at Drive about 5 seconds later. The agent cannot sign in.
  - Done (developer): ...

## Acceptance criteria

- **C1:** After `changed()`, the timing module calls `sync` once, 5000 ms after the last `changed()` call. Calls within those 5000 ms restart the wait. See [SYNC-001](/docs/decisions.md#sync-001).
- **C2:** `hidden()` calls `sync` at once when a change waits. Without a waiting change, it does not call `sync`.
- **C3:** The timing module never runs two calls of `sync` at once. When `canSync()` returns false, it does not call `sync`, and the change keeps waiting.
- **C4:** Without a valid Google token, `autoSync()` returns `'skipped'`. It makes no Drive call and does not request a token.
- **C5:** With a valid token and local changes only, `autoSync()` writes to Drive and returns `'synced'`. When both sides changed, it returns `'conflict'`, and `conflict()` stays null until `syncNow()`. See [SYNC-005](/docs/decisions.md#sync-005).
- **C6:** When a Drive call fails, `autoSync()` returns `'failed'` and shows no notice.
- **C7:** `status()` is `'stuck'` with `since` set when local changes wait and no valid token exists, or after `autoSync()` returned `'conflict'` or `'failed'`. `since` is the time of the first change after the last sync. The top bar then shows "Not synced since HH:MM" in amber. See [UX-002](/docs/decisions.md#ux-002).
- **C8:** `since` is kept in the shared sync state, so every tab shows the same time, also after a reload. A sync clears it.
- **C9:** In the browser, a change made after a click on Sync reaches Drive about 5 seconds later, with no click. Evidence: the steps, the network requests and a screenshot of the amber status.

## Boundary

- `createAutoSync(deps: AutoSyncDeps): AutoSync` in `src/data/autoSync.ts`:
  - `AutoSyncDeps`: `canSync(): boolean`, `sync(): Promise<void>`, `delayMs?: number` (default 5000).
  - `AutoSync`: `changed()`, `hidden()`, `dispose()`.
- In `src/data/syncController.ts`:
  - `Sync.autoSync(): Promise<'synced' | 'skipped' | 'conflict' | 'failed'>`.
  - `Sync.status(): { kind: 'offline' | 'synced' | 'syncing' | 'pending' | 'stuck'; since: string | null }`. `since` is an ISO time for `'stuck'`, else null.
- `GoogleAuth.hasToken(): boolean` in `src/data/google.ts`: true while the current token is valid, without asking Google.
- The screen: the status in the top bar, in `src/components/SyncControls.tsx`.

## Plan

1. Write `createAutoSync` with one timer, a waiting flag and a running flag. A failed sync does not wait again.
2. Add `hasToken()` to `GoogleAuth`.
3. Add `changedSince` to the sync state: set at the first change after a sync, cleared by a sync.
4. Add `autoSync()` and `status()` to `createSync`. `autoSync()` shares the busy flag with `syncNow()`.
5. Create the timing module in `createSync`. Call `changed()` when the local content changes, and `hidden()` when the tab is hidden.
6. Show `status()` in `SyncControls`, with the amber style.
7. Update the README section "Where your data lives".

Files: `src/data/autoSync.ts`, `src/data/google.ts`, `src/data/sync.ts`, `src/data/syncController.ts`, `src/components/SyncControls.tsx`, `src/theme.css`, `README.md`. Plan estimate: about 210 lines.

## Acceptance tests

- [src/data/autoSync.test.ts](/src/data/autoSync.test.ts)
- [src/data/syncController.test.ts](/src/data/syncController.test.ts)

## Evidence

- Test approval: the tests were committed before the code, in "Acceptance tests for task 001". The same agent wrote both, as the experiment asks.
- C1 to C8: 17 tests in the two files above pass. `npm run verify` passes: 59 tests.
- C7 screen: in the dev preview, with a sync state that has an account and no token, the top bar shows "Not synced since 11:42" in amber, in the dark and light themes. No console errors.
- C9: not recorded. The developer merged the pull request before the check. Automatic sync is live since v1.0.0.
- Usage: one session for both roles, about 60k tokens for the build, a rough estimate. No cold start: the code and decisions were already in context.

## Notes

- Stated default: the delay is 5000 ms, as agreed in discovery.
- Stated default: a failed automatic sync does not retry until the next change.
- The token lives in the tab's memory. After a reload, or in a new tab, automatic sync starts after the next click on Sync.
- Tests can replace `./remote` and `./google` with `vi.mock`, and run `createSync` inside `createRoot`.
- Experiment: one agent takes both build roles, writing the tests first as their own commit. It records its usage in Evidence.
