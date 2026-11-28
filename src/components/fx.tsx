"use client";

import { useRef, type ComponentProps, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";

export function SpotlightCard({ className = "", children, ...props }: ComponentProps<"div">) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={ref}
      onPointerMove={(e) => {
        const el = ref.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${e.clientX - r.left}px`);
        el.style.setProperty("--my", `${e.clientY - r.top}px`);
      }}
      className={`spotlight ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

type BlurFadeProps = {
  children: ReactNode;
  delay?: number;
  y?: number;
  blur?: number;
  duration?: number;
  inView?: boolean;
  className?: string;
  as?: "div" | "li" | "section";
};

export function BlurFade({ children, delay = 0, y = 14, blur = 8, duration = 0.6, inView = true, className, as = "div" }: BlurFadeProps) {
  const reduce = useReducedMotion();
  const Tag = motion[as];
  const shown = { opacity: 1, y: 0, filter: "blur(0px)", transitionEnd: { filter: "none", transform: "none" } };
  return (
    <Tag
      className={className}
      initial={reduce ? false : { opacity: 0, y, filter: `blur(${blur}px)` }}
      {...(inView ? { whileInView: shown, viewport: { once: true, margin: "-60px" } } : { animate: shown })}
      transition={{ duration, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </Tag>
  );
}

export function Reveal(props: BlurFadeProps) {
  return <BlurFade y={18} duration={0.7} {...props} />;
}
