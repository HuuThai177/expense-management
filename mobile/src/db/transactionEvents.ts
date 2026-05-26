type Listener = () => void;

const listeners = new Set<Listener>();

export function subscribeToTransactionChanges(listener: Listener) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function notifyTransactionChanged() {
  for (const listener of listeners) {
    listener();
  }
}
