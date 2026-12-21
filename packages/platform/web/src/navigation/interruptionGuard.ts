type Guard = () => Promise<boolean>;

let activeGuard: Guard | undefined;
let pending: Promise<boolean> | undefined;

export function registerInterruptionGuard(guard: Guard) {
  activeGuard = guard;
  return () => {
    if (activeGuard === guard) activeGuard = undefined;
  };
}

export function requestInterruption() {
  if (!activeGuard) return Promise.resolve(true);
  if (pending) return Promise.resolve(false);
  pending = activeGuard().finally(() => {
    pending = undefined;
  });
  return pending;
}

export function runAfterInterruption(action: () => void) {
  if (!activeGuard) {
    action();
    return;
  }
  void requestInterruption().then((allowed) => {
    if (allowed) action();
  });
}

/** BrowserRouter writes through history. Replay a blocked traversal after restoring its entry. */
export function installNavigationInterruptionGuard() {
  const push = history.pushState;
  const replace = history.replaceState;
  let index: number = history.state?.idx ?? 0;
  let restoring: (() => void) | undefined;
  let replaying = false;
  history.pushState = function (...args) {
    push.apply(history, args);
    index = history.state?.idx ?? index;
  };
  history.replaceState = function (...args) {
    replace.apply(history, args);
    index = history.state?.idx ?? index;
  };
  const pop = (event: PopStateEvent) => {
    const next = event.state?.idx;
    if (restoring) {
      event.stopImmediatePropagation();
      const resume = restoring;
      restoring = undefined;
      resume();
      return;
    }
    if (
      replaying ||
      !activeGuard ||
      typeof next !== 'number' ||
      next === index
    ) {
      replaying = false;
      index = next ?? index;
      return;
    }
    event.stopImmediatePropagation();
    const delta = next - index;
    restoring = () => {
      void requestInterruption().then((allowed) => {
        if (!allowed) return;
        replaying = true;
        history.go(delta);
      });
    };
    history.go(-delta);
  };
  window.addEventListener('popstate', pop, true);
  return () => {
    history.pushState = push;
    history.replaceState = replace;
    window.removeEventListener('popstate', pop, true);
  };
}
