"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";

import { useMotionOk } from "@/hooks/useMotionOk";

const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * Fades and lifts content in when it scrolls into view. Without motion (reduced motion, before
 * hydration) it renders the children as-is, so content is never hidden.
 */
export function Reveal({
  children,
  delay = 0,
  className,
  as = "div",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "li" | "section";
}) {
  const ok = useMotionOk();
  if (!ok) {
    const Tag = as;
    return <Tag className={className}>{children}</Tag>;
  }
  const Tag = motion[as];
  return (
    <Tag
      className={className}
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -60px 0px" }}
      transition={{ duration: 0.6, delay, ease: EASE }}
    >
      {children}
    </Tag>
  );
}
