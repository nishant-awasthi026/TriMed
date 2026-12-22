// A tiny router: the app has 4 screens, so no router library is needed.
import { useSyncExternalStore } from 'react';

const listeners = new Set();

function subscribe(fn) {
  listeners.add(fn);
  addEventListener('popstate', fn);
  return () => {
    listeners.delete(fn);
    removeEventListener('popstate', fn);
  };
}

export function navigate(to, { replace = false } = {}) {
  history[replace ? 'replaceState' : 'pushState'](null, '', to);
  listeners.forEach((fn) => fn());
  scrollTo(0, 0);
}

export const usePath = () => useSyncExternalStore(subscribe, () => location.pathname.replace(/\/+$/, '') || '/');
