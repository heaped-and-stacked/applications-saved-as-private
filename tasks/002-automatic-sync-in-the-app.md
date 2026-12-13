# Automatic sync in the app

- **Status:** Ready
- **Feature:** [Sync](/docs/design/model.md#sync)
- **Depends on:** [001](/tasks/001-automatic-sync-timing.md)
- **Test writer:** claude
- **Implementer:** claude
- **Misses:** 0

## Goal

The app syncs automatically while the Google sign-in is valid, without a pop-up or a sign-in request.

## Questions

None.

## Acceptance criteria

- **C1:** Without a valid Google token, `autoSync()` returns `'skipped'`. It makes no Drive call and does not request a token. See [SYNC-001](/docs/decisions.md#sync-001).
- **C2:** With a valid token and local changes, `autoSync()` writes the local copy to Drive and returns `'synced'`. After it, `unsynced()` is false.
- **C3:** When both sides changed, `autoSync()` returns `'conflict'`, and `conflict()` stays null. A later `syncNow()` sets `conflict()`. See [SYNC-005](/docs/decisions.md#sync-005).
- **C4:** When a Drive call fails, `autoSync()` returns `'failed'` and shows no notice.
- **C5:** In the browser, a change made after a click on Sync reaches Drive about 5 seconds later, with no click. Evidence: the steps and the network requests.

## Boundary

- `Sync.autoSync(): Promise<'synced' | 'skipped' | 'conflict' | 'failed'>` in `src/data/syncController.ts`.
- `GoogleAuth.hasToken(): boolean` in `src/data/google.ts`: true while the current token is valid, without asking Google.
- The screen: the app after a click on Sync.

## Plan

1. Add `hasToken()` to `GoogleAuth`.
2. Add `autoSync()` to `createSync`. It shares the busy flag with `syncNow()`, so the two never overlap.
3. Create the timing module from task 001 in `createSync`. Call `changed()` when the local content changes, and `hidden()` on `visibilitychange` to hidden.
4. Update the README section "Where your data lives": ASAP syncs on its own for about an hour after a sign-in or a click on Sync.

Files: `src/data/google.ts`, `src/data/syncController.ts`, `README.md`. Plan estimate: about 80 lines.

## Acceptance tests

## Evidence

## Notes

- The token lives in the tab's memory. After a reload, or in a new tab, automatic sync starts after the next click on Sync.
- Tests can replace `./remote` and `./google` with `vi.mock`, and run `createSync` inside `createRoot`.
