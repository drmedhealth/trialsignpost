"use client";

import { useReducedMotion } from "framer-motion";

import { useIsClient } from "./useIsClient";

/**
 * True when decorative motion may run: after hydration and only if the person has not asked
 * for reduced motion. Every animated component checks this so nothing moves under
 * `prefers-reduced-motion: reduce`.
 */
export function useMotionOk(): boolean {
  const reduce = useReducedMotion();
  const isClient = useIsClient();
  return isClient && !reduce;
}
