"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Bell, CircleCheck, Sparkles, X } from "lucide-react";
import { cn } from "./ui";

export type IslandEvent = { kind?: "notice" | "success" | "info"; title: string; body?: string; href?: string };

const EVENT = "kindred:island";
const ICONS = { notice: Bell, success: CircleCheck, info: Sparkles } as const;

export function showIsland(event: IslandEvent) {
  window.dispatchEvent(new CustomEvent<IslandEvent>(EVENT, { detail: event }));
}

export function DynamicIsland({ className }: { className?: string }) {
  const reduce = useReducedMotion();
  const [item, setItem] = useState<(IslandEvent & { id: number }) | null>(null);
  const [expanded, setExpanded] = useState(false);
  const held = useRef(false);
  const closeTimer = useRef(0);

  const close = useCallback(() => {
    window.clearTimeout(closeTimer.current);
    setExpanded(false);
    closeTimer.current = window.setTimeout(() => setItem(null), 320);
  }, []);

  const scheduleClose = useCallback(
    (ms = 5200) => {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = window.setTimeout(() => {
        if (!held.current) close();
      }, ms);
    },
    [close],
  );

  useEffect(() => {
    const onEvent = (e: Event) => {
      const detail = (e as CustomEvent<IslandEvent>).detail;
      window.clearTimeout(closeTimer.current);
      setItem({ ...detail, id: Date.now() });
      setExpanded(false);
    };
    window.addEventListener(EVENT, onEvent);
    return () => window.removeEventListener(EVENT, onEvent);
  }, []);

  useEffect(() => {
    if (!item) return;
    const t = window.setTimeout(
      () => {
        setExpanded(true);
        scheduleClose();
      },
      reduce ? 0 : 420,
    );
    return () => window.clearTimeout(t);
  }, [item, reduce, scheduleClose]);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  const Icon = ICONS[item?.kind ?? "notice"];
  const hold = () => {
    held.current = true;
    window.clearTimeout(closeTimer.current);
  };
  const release = () => {
    held.current = false;
    if (expanded) scheduleClose(2400);
  };

  return (
    <div className={cn("pointer-events-none fixed top-2.5 left-1/2 z-[70] flex -translate-x-1/2 justify-center", className)}>
      <div role="status" aria-live="polite" className="sr-only">
        {item ? `${item.title}. ${item.body ?? ""}` : ""}
      </div>
      <AnimatePresence>
        {item ? (
          <motion.div
            key={item.id}
            layout
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.75, y: -6, filter: "blur(4px)" }}
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
            style={{ borderRadius: expanded ? 26 : 20 }}
            className="pointer-events-auto overflow-hidden bg-[#0b0b0e] text-white shadow-[0_18px_50px_-12px_rgba(0,0,0,0.55)] ring-1 ring-white/10"
            onPointerEnter={hold}
            onPointerLeave={release}
            onFocus={hold}
            onBlur={release}
          >
            <AnimatePresence mode="popLayout" initial={false}>
              {expanded ? (
                <motion.div
                  key="full"
                  initial={{ opacity: 0, filter: "blur(6px)" }}
                  animate={{ opacity: 1, filter: "blur(0px)" }}
                  exit={{ opacity: 0, filter: "blur(6px)" }}
                  transition={{ duration: 0.22 }}
                  className="flex w-[min(88vw,390px)] items-start gap-3 p-3 pr-2.5"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-[14px] bg-white/10">
                    <Icon aria-hidden className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1 pt-0.5">
                    <p className="text-[14.5px] leading-snug font-semibold">{item.title}</p>
                    {item.body ? <p className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-white/65">{item.body}</p> : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-1 self-center">
                    {item.href ? (
                      <Link href={item.href} onClick={close} className="rounded-full bg-white px-3.5 py-1.5 text-[12.5px] font-semibold text-black transition-transform active:scale-95">
                        View
                      </Link>
                    ) : null}
                    <button type="button" onClick={close} aria-label="Dismiss" className="flex size-8 items-center justify-center rounded-full text-white/60 transition-colors hover:bg-white/10 hover:text-white">
                      <X aria-hidden className="size-4" />
                    </button>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="compact"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, filter: "blur(4px)" }}
                  transition={{ duration: 0.18 }}
                  className="flex h-9 items-center gap-2 pr-3.5 pl-2"
                >
                  <span className="flex size-6 items-center justify-center rounded-full bg-white/[0.12]">
                    <Icon aria-hidden className="size-3.5" />
                  </span>
                  <span className="max-w-[170px] truncate text-[12.5px] font-medium">{item.title}</span>
                  <span aria-hidden className="size-1.5 animate-pulse rounded-full bg-white/80" />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
