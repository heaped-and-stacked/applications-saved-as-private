import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAutoSync } from './autoSync';

/** A sync that ends when the test says so. */
function controlledSync() {
  const ends: (() => void)[] = [];
  let running = 0;
  let maxRunning = 0;
  const sync = vi.fn(
    () =>
      new Promise<void>((resolve) => {
        running++;
        maxRunning = Math.max(maxRunning, running);
        ends.push(() => {
          running--;
          resolve();
        });
      }),
  );
  return {
    sync,
    endNext: async () => {
      ends.shift()!();
      await vi.advanceTimersByTimeAsync(0);
    },
    get maxRunning() {
      return maxRunning;
    },
  };
}

describe('createAutoSync', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('C1: syncs once, 5000 ms after the last change', async () => {
    const sync = vi.fn(async () => {});
    const auto = createAutoSync({ canSync: () => true, sync });
    auto.changed();
    await vi.advanceTimersByTimeAsync(3000);
    auto.changed();
    await vi.advanceTimersByTimeAsync(4999);
    expect(sync).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(sync).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(20_000);
    expect(sync).toHaveBeenCalledTimes(1);
    auto.dispose();
  });

  it('C1: uses the given delay', async () => {
    const sync = vi.fn(async () => {});
    const auto = createAutoSync({ canSync: () => true, sync, delayMs: 100 });
    auto.changed();
    await vi.advanceTimersByTimeAsync(100);
    expect(sync).toHaveBeenCalledTimes(1);
    auto.dispose();
  });

  it('C2: hidden() syncs at once when a change waits, and cancels the timer', async () => {
    const sync = vi.fn(async () => {});
    const auto = createAutoSync({ canSync: () => true, sync });
    auto.changed();
    auto.hidden();
    await vi.advanceTimersByTimeAsync(0);
    expect(sync).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(sync).toHaveBeenCalledTimes(1);
    auto.dispose();
  });

  it('C2: hidden() does nothing without a waiting change', async () => {
    const sync = vi.fn(async () => {});
    const auto = createAutoSync({ canSync: () => true, sync });
    auto.hidden();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(sync).not.toHaveBeenCalled();
    auto.dispose();
  });

  it('C3: never runs two syncs at once; a change during a sync syncs again after it', async () => {
    const control = controlledSync();
    const auto = createAutoSync({ canSync: () => true, sync: control.sync });
    auto.changed();
    await vi.advanceTimersByTimeAsync(5000);
    expect(control.sync).toHaveBeenCalledTimes(1);
    auto.changed();
    auto.hidden();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(control.sync).toHaveBeenCalledTimes(1);
    await control.endNext();
    await vi.advanceTimersByTimeAsync(4999);
    expect(control.sync).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(control.sync).toHaveBeenCalledTimes(2);
    await control.endNext();
    expect(control.maxRunning).toBe(1);
    auto.dispose();
  });

  it('C3: does not sync while canSync() is false, and the change keeps waiting', async () => {
    let can = false;
    const sync = vi.fn(async () => {});
    const auto = createAutoSync({ canSync: () => can, sync });
    auto.changed();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(sync).not.toHaveBeenCalled();
    can = true;
    auto.hidden();
    await vi.advanceTimersByTimeAsync(0);
    expect(sync).toHaveBeenCalledTimes(1);
    auto.dispose();
  });

  it('a failed sync does not sync again until the next change', async () => {
    const sync = vi.fn(async () => {
      throw new Error('offline');
    });
    const auto = createAutoSync({ canSync: () => true, sync });
    auto.changed();
    await vi.advanceTimersByTimeAsync(5000);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(sync).toHaveBeenCalledTimes(1);
    auto.changed();
    await vi.advanceTimersByTimeAsync(5000);
    expect(sync).toHaveBeenCalledTimes(2);
    auto.dispose();
  });

  it('dispose() stops all timers', async () => {
    const sync = vi.fn(async () => {});
    const auto = createAutoSync({ canSync: () => true, sync });
    auto.changed();
    auto.dispose();
    await vi.advanceTimersByTimeAsync(10_000);
    auto.hidden();
    await vi.advanceTimersByTimeAsync(0);
    expect(sync).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });
});
