import { useCallback, useSyncExternalStore } from 'react';

// Subscribes to a CSS media query and returns its live match state
export const useMediaQuery = (query) => {
  const subscribe = useCallback(
    (callback) => {
      const mql = window.matchMedia(query);
      mql.addEventListener('change', callback);
      return () => mql.removeEventListener('change', callback);
    },
    [query]
  );

  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false
  );
};

// Returns true when viewport width meets the Tailwind sm breakpoint
export const useIsWide = () => useMediaQuery('(min-width: 640px)');
