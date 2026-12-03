import { describe, expect, it, vi } from 'vitest';
import { newestWins } from './newest-wins';

/** A promise settled from outside (Promise.withResolvers is ES2024; the lib stops at ES2023). */
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const setup = () => {
  const outcomes = { show: vi.fn(), discard: vi.fn(), fail: vi.fn() };
  const load = newestWins<string>(outcomes);
  const older = deferred<string>();
  const newer = deferred<string>();
  const settleOlder = load(older.promise); // requested first
  const settleNewer = load(newer.promise);
  return { outcomes, older, newer, settleOlder, settleNewer };
};

describe('newestWins', () => {
  it('discards an older value that arrives after a newer one was shown', async () => {
    const { outcomes, settleOlder, settleNewer, older, newer } = setup();

    newer.resolve('file');
    await settleNewer;
    older.resolve('default');
    await settleOlder;

    expect(outcomes.show.mock.calls).toEqual([['file', true]]);
    expect(outcomes.discard).toHaveBeenCalledWith('default');
  });

  it('shows an older value that arrives first, as not the newest, then the newer one', async () => {
    const { outcomes, settleOlder, settleNewer, older, newer } = setup();

    older.resolve('default');
    await settleOlder;
    newer.resolve('file');
    await settleNewer;

    expect(outcomes.show.mock.calls).toEqual([
      ['default', false],
      ['file', true],
    ]);
    expect(outcomes.discard).not.toHaveBeenCalled();
  });

  it('reports the failure of the newest request', async () => {
    const { outcomes, settleNewer, newer } = setup();
    const error = new Error('unreadable');

    newer.reject(error);
    await settleNewer;

    expect(outcomes.fail).toHaveBeenCalledWith(error);
  });

  it('keeps quiet about an older request that fails', async () => {
    const { outcomes, settleOlder, older } = setup();

    older.reject(new Error('missing'));
    await settleOlder;

    expect(outcomes.fail).not.toHaveBeenCalled();
  });
});
