import type { ReactNode } from "react";

/**
 * Re-mounts on every navigation, so each page enters with a short CSS fade/lift. The keyframe
 * ends at the element's resting style, so a page can never be left invisible, and it is
 * switched off under prefers-reduced-motion by the global rule in globals.css.
 */
export default function Template({ children }: { children: ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
