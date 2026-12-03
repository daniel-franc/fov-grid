import { describe, expect, it, vi } from 'vitest';
import { createStore } from './store';

const keepPositive = (state: { count: number }) => ({ count: Math.max(0, state.count) });

describe('createStore', () => {
  it('gives a new listener the current state at once', () => {
    const listener = vi.fn();
    createStore({ count: 1 }, keepPositive).subscribe(listener);
    expect(listener).toHaveBeenCalledWith({ count: 1 });
  });

  it('notifies listeners with the constrained state after an update', () => {
    const store = createStore({ count: 1 }, keepPositive);
    const listener = vi.fn();
    store.subscribe(listener);

    store.update({ count: -3 });

    expect(listener).toHaveBeenLastCalledWith({ count: 0 });
    expect(store.get()).toEqual({ count: 0 });
  });
});
