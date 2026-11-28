"use client";

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "./ui";

export type VanishHandle = {
  vanish: () => Promise<void>;
  restore: () => void;
};

type Particle = { x: number; y: number; r: number; color: string; vx: number; vy: number; start: number };

export function VanishTextarea({
  value,
  onValueChange,
  placeholders,
  rows = 4,
  maxLength,
  className,
  ref,
  ...aria
}: {
  value: string;
  onValueChange: (v: string) => void;
  placeholders: string[];
  rows?: number;
  maxLength?: number;
  className?: string;
  ref?: Ref<VanishHandle>;
  "aria-label"?: string;
  "aria-describedby"?: string;
}) {
  const reduce = useReducedMotion();
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [index, setIndex] = useState(0);
  const [hidden, setHidden] = useState(false);
  const [focused, setFocused] = useState(false);
  const textHidden = hidden && value !== "";

  useEffect(() => {
    if (value || reduce || placeholders.length < 2) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") setIndex((i) => (i + 1) % placeholders.length);
    }, 3200);
    return () => window.clearInterval(id);
  }, [value, reduce, placeholders.length]);

  useImperativeHandle(ref, () => ({
    restore: () => setHidden(false),
    vanish: () =>
      new Promise<void>((resolve) => {
        const area = areaRef.current;
        const canvas = canvasRef.current;
        if (!area || !canvas || !area.value.trim() || reduce) {
          setHidden(true);
          resolve();
          return;
        }
        const particles = sampleText(area, canvas);
        setHidden(true);
        animateParticles(canvas, particles, resolve);
      }),
  }));

  const left = maxLength ? maxLength - value.length : 0;
  return (
    <div>
      <div className="relative">
        <textarea
          ref={areaRef}
          rows={rows}
          maxLength={maxLength}
          value={value}
          onChange={(e) => {
            setHidden(false);
            onValueChange(e.target.value);
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className={cn("field-input min-h-28 resize-y leading-[1.55] transition-colors", textHidden && "text-transparent caret-transparent", className)}
          {...aria}
        />
        <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 size-full" />
        {!value ? (
          <div aria-hidden className="pointer-events-none absolute inset-x-[15px] top-[11px] overflow-hidden text-[15px] leading-[1.55] text-faint">
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={index}
                initial={{ y: 8, opacity: 0, filter: "blur(4px)" }}
                animate={{ y: 0, opacity: focused ? 0.75 : 1, filter: "blur(0px)" }}
                exit={{ y: -10, opacity: 0, filter: "blur(4px)" }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              >
                {placeholders[index % placeholders.length]}
              </motion.p>
            </AnimatePresence>
          </div>
        ) : null}
      </div>
      {maxLength ? (
        <p aria-live="polite" className={cn("mt-1.5 text-right text-[13px] tabular-nums", left < maxLength * 0.1 ? "font-medium text-error" : "text-faint")}>
          {left} character{left === 1 ? "" : "s"} left
        </p>
      ) : null}
    </div>
  );
}

function sampleText(area: HTMLTextAreaElement, canvas: HTMLCanvasElement): Particle[] {
  const cs = getComputedStyle(area);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = area.clientWidth;
  const h = area.clientHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [];
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  ctx.fillStyle = cs.color;
  ctx.textBaseline = "top";
  const padL = parseFloat(cs.paddingLeft) + 1;
  const padT = parseFloat(cs.paddingTop) + 1;
  const maxW = w - padL - parseFloat(cs.paddingRight) - 1;
  const lineH = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.5;
  const offset = (lineH - parseFloat(cs.fontSize)) / 2 - area.scrollTop;

  let y = padT + offset;
  for (const para of area.value.split("\n")) {
    let line = "";
    for (const word of para.split(" ")) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, padL, y);
        line = word;
        y += lineH;
      } else line = test;
    }
    ctx.fillText(line, padL, y);
    y += lineH;
    if (y > h) break;
  }

  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const particles: Particle[] = [];
  const step = Math.round(2 * dpr);
  for (let py = 0; py < canvas.height; py += step) {
    for (let px = 0; px < canvas.width; px += step) {
      const i = (py * canvas.width + px) * 4;
      if (data[i + 3] > 90) {
        const x = px / dpr;
        particles.push({
          x,
          y: py / dpr,
          r: 1,
          color: `rgba(${data[i]},${data[i + 1]},${data[i + 2]},${data[i + 3] / 255})`,
          vx: 0.6 + Math.random() * 2.4,
          vy: (Math.random() - 0.5) * 1.6,
          start: ((w - x) / w) * 320 + Math.random() * 80,
        });
      }
    }
  }
  return particles;
}

function animateParticles(canvas: HTMLCanvasElement, particles: Particle[], done: () => void) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return done();
  const dpr = canvas.width / (canvas.clientWidth || 1);
  const t0 = performance.now();
  const frame = () => {
    const t = performance.now() - t0;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = 0;
    for (const p of particles) {
      if (t > p.start) {
        p.x += p.vx;
        p.y += p.vy;
        p.r -= 0.018;
      }
      if (p.r <= 0) continue;
      alive++;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.r * 1.6, p.r * 1.6);
    }
    if (alive && t < 1600) window.setTimeout(frame, 16);
    else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      done();
    }
  };
  frame();
}
