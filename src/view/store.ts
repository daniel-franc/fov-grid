type Listener<State> = (state: State) => void;

export interface Store<State> {
  get(): State;
  update(patch: Partial<State>): void;
  /** Calls the listener now and after every update. */
  subscribe(listener: Listener<State>): void;
}

export function createStore<State extends object>(
  initial: State,
  constrain: (state: State) => State,
): Store<State> {
  let state = constrain(initial);
  const listeners = new Set<Listener<State>>();

  return {
    get: () => state,
    update(patch) {
      state = constrain({ ...state, ...patch });
      for (const listener of listeners) listener(state);
    },
    subscribe(listener) {
      listeners.add(listener);
      listener(state);
    },
  };
}
