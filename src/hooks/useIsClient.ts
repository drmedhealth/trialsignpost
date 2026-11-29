import { useSyncExternalStore } from "react";

const subscribe = () => () => undefined;

/** False during static prerender and hydration, true afterwards. Avoids hydration mismatches. */
export function useIsClient(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
