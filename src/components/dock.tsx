"use client";

import Link from "next/link";
import { useRef } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from "motion/react";
import type { LucideIcon } from "lucide-react";
import { cn } from "./ui";

export type DockItem = { href: string; label: string; icon: LucideIcon; active?: boolean; primary?: boolean };

const BASE = 44;
const PEAK = 58;
const RANGE = 105;

export function Dock({ items, className }: { items: DockItem[]; className?: string }) {
  const pointerX = useMotionValue(Infinity);
  const reset = () => pointerX.set(Infinity);
  return (
    <nav
      aria-label="Main"
      className={cn("glass fixed bottom-3 left-1/2 z-40 flex -translate-x-1/2 touch-none items-end gap-1.5 rounded-[24px] p-2 shadow-pop", className)}
      onPointerMove={(e) => pointerX.set(e.clientX)}
      onPointerDown={(e) => pointerX.set(e.clientX)}
      onPointerLeave={reset}
      onPointerCancel={reset}
      onPointerUp={(e) => {
        if (e.pointerType !== "mouse") reset();
      }}
    >
      {items.map((item) => (
        <DockIcon key={item.href} item={item} pointerX={pointerX} />
      ))}
    </nav>
  );
}

function DockIcon({ item, pointerX }: { item: DockItem; pointerX: MotionValue<number> }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const reduce = useReducedMotion();
  const distance = useTransform(pointerX, (x) => {
    const r = ref.current?.getBoundingClientRect();
    return r ? x - (r.left + r.width / 2) : Infinity;
  });
  const target = useTransform(distance, [-RANGE, 0, RANGE], [BASE, PEAK, BASE]);
  const size = useSpring(target, { mass: 0.1, stiffness: 170, damping: 14 });
  const icon = useTransform(size, (s) => s * 0.42);
  const Icon = item.icon;

  return (
    <motion.span style={reduce ? { width: BASE, height: BASE } : { width: size, height: size }} className="relative flex shrink-0">
      <Link
        ref={ref}
        href={item.href}
        aria-label={item.label}
        aria-current={item.active ? "page" : undefined}
        className={cn(
          "group flex size-full items-center justify-center rounded-[16px] transition-colors",
          item.primary ? "btn-3d" : item.active ? "bg-ink/[0.08] text-ink ring-1 ring-line" : "bg-surface/60 text-secondary ring-1 ring-line hover:text-ink",
        )}
      >
        <motion.span style={reduce ? { width: 18, height: 18 } : { width: icon, height: icon }} className="flex items-center justify-center">
          <Icon aria-hidden className="size-full" strokeWidth={item.primary ? 2.4 : 2} />
        </motion.span>
        <span
          aria-hidden
          className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 translate-y-1 rounded-md bg-ink px-2 py-0.5 text-[11px] font-medium whitespace-nowrap text-on-fg opacity-0 transition-[opacity,transform] duration-150 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100"
        >
          {item.label}
        </span>
      </Link>
      {item.active && !item.primary ? <span aria-hidden className="absolute -bottom-1.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-ink" /> : null}
    </motion.span>
  );
}
