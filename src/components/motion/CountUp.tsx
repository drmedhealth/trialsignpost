"use client";

import { animate, useInView } from "framer-motion";
import { useEffect, useRef, useState } from "react";

import { useMotionOk } from "@/hooks/useMotionOk";

/**
 * Counts up to `value` when first visible. Screen readers get the final number straight away
 * (the animated digits are aria-hidden), and reduced motion shows the final number only.
 */
export function CountUp({ value, suffix = "" }: { value: number; suffix?: string }) {
  const ok = useMotionOk();
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (!ok || !inView) return;
    const controls = animate(0, value, {
      duration: 1.6,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setShown(Math.round(v)),
    });
    return () => controls.stop();
  }, [ok, inView, value]);

  const final = `${value.toLocaleString("en-US")}${suffix}`;
  return (
    <span ref={ref}>
      <span className="sr-only">{final}</span>
      <span aria-hidden className="tabular-nums">
        {ok ? `${shown.toLocaleString("en-US")}${suffix}` : final}
      </span>
    </span>
  );
}
