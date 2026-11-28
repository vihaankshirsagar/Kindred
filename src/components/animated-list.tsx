"use client";

import { Children, isValidElement, useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export function AnimatedList({
  children,
  as = "ol",
  className,
  itemClassName,
  stagger = 0.06,
}: {
  children: ReactNode;
  as?: "ol" | "ul";
  className?: string;
  itemClassName?: string;
  stagger?: number;
}) {
  const reduce = useReducedMotion();
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setSettled(true), 800);
    return () => window.clearTimeout(t);
  }, []);
  const List = as === "ol" ? motion.ol : motion.ul;
  const items = Children.toArray(children).filter(isValidElement);

  return (
    <List className={className}>
      <AnimatePresence initial={!reduce}>
        {items.map((child, i) => (
          <motion.li
            key={child.key ?? i}
            layout={reduce ? false : "position"}
            className={itemClassName}
            initial={{ opacity: 0, y: -14, scale: 0.97, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)", transitionEnd: { filter: "none" } }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 380, damping: 32, delay: settled ? 0 : Math.min(i, 10) * stagger }}
          >
            {child}
          </motion.li>
        ))}
      </AnimatePresence>
    </List>
  );
}
