// When an automatic sync runs (SYNC-001). Plain timers, no Solid, so the
// rules can be tested with fake timers: a sync runs a short wait after the
// last change, or at once when the tab is hidden, and never two at once.

export interface AutoSyncDeps {
  /** True when a sync can run without asking the user. */
  canSync: () => boolean;
  /** Runs one sync. Never opens a pop-up or a sign-in. */
  sync: () => Promise<void>;
  /** The wait after the last change, in milliseconds. */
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

export function createAutoSync(deps: AutoSyncDeps): AutoSync {
  const delay = deps.delayMs ?? 5000;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let waiting = false;
  let running = false;
  let disposed = false;

  function stopTimer() {
    clearTimeout(timer);
    timer = undefined;
  }

  function schedule() {
    stopTimer();
    timer = setTimeout(() => {
      timer = undefined;
      run();
    }, delay);
  }

  function run() {
    if (disposed || running || !waiting || !deps.canSync()) return;
    stopTimer();
    waiting = false;
    running = true;
    // A failed sync does not wait again: the next change starts a new one.
    void deps
      .sync()
      .catch(() => {})
      .finally(() => {
        running = false;
        if (waiting && !disposed) schedule();
      });
  }

  return {
    changed() {
      if (disposed) return;
      waiting = true;
      // During a sync, the next one is scheduled when it ends.
      if (!running) schedule();
    },
    hidden() {
      run();
    },
    dispose() {
      disposed = true;
      stopTimer();
    },
  };
}
