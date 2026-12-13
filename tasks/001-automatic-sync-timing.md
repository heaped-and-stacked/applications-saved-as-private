# Automatic sync timing

- **Status:** Ready
- **Feature:** [Sync](/docs/design/model.md#sync)
- **Depends on:** none
- **Test writer:** claude
- **Implementer:** claude
- **Misses:** 0

## Goal

A timing module decides when an automatic sync runs, so changes reach Drive without a click.

## Questions

None.

## Acceptance criteria

- **C1:** After `changed()`, the module calls `sync` once, 5000 ms after the last `changed()` call. Calls within those 5000 ms restart the wait. See [SYNC-001](/docs/decisions.md#sync-001).
- **C2:** `hidden()` calls `sync` at once when a change waits, and cancels the waiting timer. Without a waiting change, `hidden()` does not call `sync`.
- **C3:** The module never runs two calls of `sync` at the same time. A `changed()` call during a running sync leads to one more sync, 5000 ms after that sync ends.
- **C4:** When `canSync()` returns false at the moment a sync is due, the module does not call `sync`. The change keeps waiting until the next `changed()` or `hidden()` call.
- **C5:** After `dispose()`, the module calls `sync` no more, and no timer stays scheduled.

## Boundary

The module `src/data/autoSync.ts`:

```ts
export interface AutoSyncDeps {
  /** True when a sync can run without asking the user: signed in, valid token, not read-only. */
  canSync: () => boolean;
  /** Runs one sync. Never opens a pop-up or a sign-in. */
  sync: () => Promise<void>;
  /** The wait after the last change, in milliseconds. Default 5000. */
  delayMs?: number;
}

export interface AutoSync {
  /** The document changed. */
  changed(): void;
  /** The tab was hidden. */
  hidden(): void;
  /** Stops all timers. */
  dispose(): void;
}

export function createAutoSync(deps: AutoSyncDeps): AutoSync;
```

## Plan

1. Write `createAutoSync` with one timer, a `waiting` flag and a `running` flag.
2. A failed `sync` (a rejected promise) ends the run. The change does not wait again, so a failure does not loop.

Files: `src/data/autoSync.ts`. Plan estimate: about 60 lines.

## Acceptance tests

## Evidence

## Notes

- Stated default: the delay is 5000 ms, as agreed in discovery. The developer can change it at PR review.
