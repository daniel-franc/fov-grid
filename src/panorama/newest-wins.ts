interface Outcomes<T> {
  /** A value newer than the one on screen; `newest` is false while a later request is pending. */
  show(value: T, newest: boolean): void;
  /** A value that arrived after a newer one was shown. */
  discard(value: T): void;
  /** The newest request failed. */
  fail(error: unknown): void;
}

/**
 * Settles loads that can finish out of order: the newest value reaches the screen, an older one
 * that arrives later is discarded, and only the newest request reports a failure.
 */
export function newestWins<T>(outcomes: Outcomes<T>): (loading: Promise<T>) => Promise<void> {
  let requested = 0;
  let shown = 0;
  return (loading) => {
    requested += 1;
    const request = requested;
    return loading.then(
      (value) => {
        if (request < shown) {
          outcomes.discard(value);
          return;
        }
        shown = request;
        outcomes.show(value, request === requested);
      },
      (error: unknown) => {
        if (request === requested) outcomes.fail(error);
      },
    );
  };
}
