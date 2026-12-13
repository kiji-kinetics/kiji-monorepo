import * as React from 'react';

/** True while the media query matches. The value is correct on the first render. */
export function useMediaQuery(query: string): boolean {
  const subscribe = React.useCallback(
    (change: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', change);
      return () => list.removeEventListener('change', change);
    },
    [query],
  );
  return React.useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}
