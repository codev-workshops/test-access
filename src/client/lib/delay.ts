// Cancellable delay used to simulate a loading effect on drill-down.
// The delay only affects timing; it never changes any data.

export interface CancellableDelay {
  /** Resolves to true when the delay completed, false if it was cancelled. */
  promise: Promise<boolean>;
  cancel: () => void;
}

export function cancellableDelay(ms: number): CancellableDelay {
  let cancel = (): void => {};
  const promise = new Promise<boolean>((resolve) => {
    if (ms <= 0) {
      resolve(true);
      return;
    }
    const timer = setTimeout(() => resolve(true), ms);
    cancel = () => {
      clearTimeout(timer);
      resolve(false);
    };
  });
  return { promise, cancel };
}
