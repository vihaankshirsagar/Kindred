"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { buttonClass, cn } from "./ui";

type Variant = Parameters<typeof buttonClass>[0];
type Size = Parameters<typeof buttonClass>[1];

export function HoldButton({
  children,
  holdMs = 1100,
  variant = "primary",
  size = "md",
  pendingLabel = "Working",
  className,
  disabled,
  hint,
}: {
  children: ReactNode;
  hint?: string;
  holdMs?: number;
  variant?: Variant;
  size?: Size;
  pendingLabel?: string;
  className?: string;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  const reduce = useReducedMotion();
  const ref = useRef<HTMLButtonElement>(null);
  const hintId = useId();
  const progress = useMotionValue(0);
  const height = useTransform(progress, (p) => `${p * 100}%`);
  const waveOpacity = useTransform(progress, [0, 0.04], [0, 1]);
  const run = useRef<ReturnType<typeof animate> | null>(null);
  const pressing = useRef(false);
  const [holding, setHolding] = useState(false);
  const [armed, setArmed] = useState(false);

  const submit = () => {
    pressing.current = false;
    setHolding(false);
    setArmed(false);
    ref.current?.form?.requestSubmit();
    window.setTimeout(() => progress.set(0), 700);
  };

  const start = () => {
    if (disabled || pending) return;
    pressing.current = true;
    setHolding(true);
    run.current?.stop();
    const remaining = (1 - progress.get()) * holdMs;
    run.current = animate(progress, 1, { duration: remaining / 1000, ease: "linear", onComplete: submit });
  };

  const cancel = () => {
    if (!pressing.current) return;
    pressing.current = false;
    setHolding(false);
    run.current?.stop();
    if (progress.get() < 1) run.current = animate(progress, 0, reduce ? { duration: 0 } : { type: "spring", stiffness: 300, damping: 30 });
  };

  useEffect(() => {
    if (!armed) return;
    const t = window.setTimeout(() => setArmed(false), 4000);
    return () => window.clearTimeout(t);
  }, [armed]);

  useEffect(() => () => run.current?.stop(), []);

  const label = pending ? pendingLabel : armed ? "Press again to confirm" : holding ? "Keep holding…" : children;

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        ref={ref}
        type="button"
        disabled={pending || disabled}
        aria-busy={pending || undefined}
        aria-describedby={hintId}
        className={cn(
          buttonClass(variant, size, className),
          "relative touch-none overflow-hidden select-none",
          variant === "danger" && "hover:bg-error-soft hover:text-error",
        )}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          start();
        }}
        onPointerUp={cancel}
        onPointerCancel={cancel}
        onLostPointerCapture={cancel}
        onKeyDown={(e) => {
          if ((e.key === " " || e.key === "Enter") && !e.repeat) {
            e.preventDefault();
            start();
          }
        }}
        onKeyUp={(e) => {
          if (e.key === " " || e.key === "Enter") cancel();
        }}
        onClick={(e) => {
          if (e.detail === 0 && !pressing.current && progress.get() === 0) {
            if (armed) submit();
            else setArmed(true);
          }
        }}
        onContextMenu={(e) => e.preventDefault()}
      >
        <motion.span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0" style={{ height, background: "color-mix(in oklab, currentColor 24%, transparent)" }}>
          {!reduce ? (
            <motion.svg
              viewBox="0 0 120 8"
              preserveAspectRatio="none"
              className="absolute -top-[5px] left-0 h-[6px] w-[200%]"
              style={{ fill: "color-mix(in oklab, currentColor 24%, transparent)", opacity: waveOpacity }}
              animate={holding ? { x: ["0%", "-50%"] } : { x: "0%" }}
              transition={holding ? { duration: 0.9, ease: "linear", repeat: Infinity } : { duration: 0.2 }}
            >
              <path d="M0 4 Q 7.5 0 15 4 T 30 4 T 45 4 T 60 4 T 75 4 T 90 4 T 105 4 T 120 4 V 8 H 0 Z" />
            </motion.svg>
          ) : null}
        </motion.span>
        <span className="relative">{label}</span>
      </button>
      <span id={hintId} aria-live="polite" className="text-[12px] text-faint">
        {hint ? `${hint} ` : ""}
        {armed ? "Activate again to confirm." : "Press and hold to confirm."}
      </span>
    </span>
  );
}
