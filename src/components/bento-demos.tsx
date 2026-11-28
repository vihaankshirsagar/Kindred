"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Sparkles } from "lucide-react";

const RAW = "can someone look at my cv?? interview on tues and its a mess";

export function HelpDeskDemo() {
  const reduce = useReducedMotion();
  const [typed, setTyped] = useState(reduce ? RAW.length : 0);
  const [phase, setPhase] = useState<"typing" | "thinking" | "done">(reduce ? "done" : "typing");

  useEffect(() => {
    if (reduce) return;
    let t: ReturnType<typeof setTimeout>;
    if (phase === "typing") {
      if (typed < RAW.length) t = setTimeout(() => setTyped((n) => n + 1), 38);
      else t = setTimeout(() => setPhase("thinking"), 500);
    } else if (phase === "thinking") {
      t = setTimeout(() => setPhase("done"), 1100);
    } else {
      t = setTimeout(() => {
        setTyped(0);
        setPhase("typing");
      }, 4200);
    }
    return () => clearTimeout(t);
  }, [typed, phase, reduce]);

  return (
    <div className="space-y-3" aria-label="Example: a messy message becomes a clear request">
      <div className="rounded-2xl rounded-bl-md border border-line bg-surface-2 px-4 py-3 text-[14px] text-ink-2">
        {RAW.slice(0, typed)}
        {phase === "typing" ? <span className="ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 animate-pulse bg-accent" /> : null}
      </div>
      <div className="flex items-center gap-2 pl-1 text-[12.5px] font-medium text-secondary">
        <Sparkles className={`size-4 ${phase === "thinking" ? "animate-spin" : ""}`} />
        {phase === "thinking" ? "Tidying it up…" : phase === "done" ? "Ready to check and post" : "Help desk is listening"}
      </div>
      <AnimatePresence>
        {phase === "done" ? (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ type: "spring", stiffness: 260, damping: 22 }}
            className="rounded-2xl border border-line-strong bg-surface p-4 shadow-lift"
          >
            <p className="text-[15px] font-semibold">CV review before a Tuesday interview</p>
            <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11.5px] font-medium">
              {["Career", "Online", "CV writing", "Needed soon"].map((t, i) => (
                <motion.span
                  key={t}
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.15 + i * 0.08, type: "spring", stiffness: 400, damping: 20 }}
                  className={i === 0 ? "rounded-full bg-ink px-2 py-0.5 text-on-fg" : "rounded-full bg-surface-2 px-2 py-0.5 text-ink-2 ring-1 ring-line"}
                >
                  {t}
                </motion.span>
              ))}
            </div>
          </motion.div>
        ) : (
          <div className="h-[86px] rounded-2xl border border-dashed border-line" />
        )}
      </AnimatePresence>
    </div>
  );
}

const NODES = [
  { x: 60, y: 110, n: "S", h: 228 },
  { x: 190, y: 50, n: "A", h: 262 },
  { x: 200, y: 170, n: "N", h: 330 },
  { x: 330, y: 80, n: "D", h: 160 },
  { x: 340, y: 190, n: "P", h: 28 },
  { x: 460, y: 130, n: "T", h: 190 },
];
const LINKS: [number, number][] = [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 4],
  [3, 5],
  [4, 5],
];

export function RippleBeams() {
  const reduce = useReducedMotion();
  return (
    <svg viewBox="0 0 520 240" className="h-full w-full" role="img" aria-label="Illustration: help passing from person to person">
      <defs>
        <linearGradient id="beam" x1="0" x2="1">
          <stop offset="0" style={{ stopColor: "var(--fg)", stopOpacity: 0 }} />
          <stop offset="0.5" style={{ stopColor: "var(--fg)" }} />
          <stop offset="1" style={{ stopColor: "var(--fg)", stopOpacity: 0 }} />
        </linearGradient>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      {LINKS.map(([a, b], i) => {
        const d = `M${NODES[a].x} ${NODES[a].y} C${(NODES[a].x + NODES[b].x) / 2} ${NODES[a].y} ${(NODES[a].x + NODES[b].x) / 2} ${NODES[b].y} ${NODES[b].x} ${NODES[b].y}`;
        return (
          <g key={i}>
            <path d={d} fill="none" style={{ stroke: "var(--border-strong)" }} strokeWidth="1.5" />
            {!reduce ? (
              <path d={d} fill="none" stroke="url(#beam)" strokeWidth="2" strokeLinecap="round" strokeDasharray="40 260">
                <animate attributeName="stroke-dashoffset" from="300" to="0" dur={`${2.4 + (i % 3) * 0.4}s`} begin={`${i * 0.35}s`} repeatCount="indefinite" />
              </path>
            ) : null}
          </g>
        );
      })}
      {NODES.map((n, i) => (
        <g key={i}>
          <circle cx={n.x} cy={n.y} r="22" style={{ fill: "var(--fg)", fillOpacity: 0.05 }}>
            {!reduce ? <animate attributeName="r" values="20;26;20" dur="3s" begin={`${i * 0.4}s`} repeatCount="indefinite" /> : null}
          </circle>
          <circle cx={n.x} cy={n.y} r="16" style={{ fill: "var(--surface)", stroke: "var(--border-strong)" }} strokeWidth="1.5" />
          <text x={n.x} y={n.y + 5} textAnchor="middle" fontSize="13" fontWeight="600" style={{ fill: "var(--fg)" }}>
            {n.n}
          </text>
        </g>
      ))}
    </svg>
  );
}
