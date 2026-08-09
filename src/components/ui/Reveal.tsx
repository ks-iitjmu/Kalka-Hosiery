"use client";

import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * Fade-and-rise as an element scrolls into view — the site's only entrance
 * animation. Wrap a group and pass increasing `delay` values (~80ms apart) to
 * stagger children.
 *
 * Under `prefers-reduced-motion` this renders the content with no animation at
 * all rather than a faster one, so nothing moves for people who asked for that.
 */
export function Reveal({
  children,
  delay = 0,
  className,
  as = "div",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "section" | "li" | "span";
}) {
  const reduceMotion = useReducedMotion();
  const MotionTag = motion[as];

  if (reduceMotion) {
    const Tag = as;
    return <Tag className={className}>{children}</Tag>;
  }

  return (
    <MotionTag
      className={cn(className)}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      // `once` stops sections re-animating when the user scrolls back up.
      // The negative bottom margin fires the reveal slightly before the
      // element reaches the viewport edge, so it never looks late.
      viewport={{ once: true, margin: "0px 0px -80px 0px" }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </MotionTag>
  );
}
