"use client";

import { useEffect, useRef } from "react";
import createGlobe from "cobe";
import { useTheme } from "./theme";

const MARKERS: [number, number][] = [
  [51.5072, -0.1276],
  [40.7128, -74.006],
  [19.076, 72.8777],
  [35.6762, 139.6503],
  [-33.8688, 151.2093],
  [6.5244, 3.3792],
  [-23.5505, -46.6333],
  [52.52, 13.405],
  [1.3521, 103.8198],
  [37.7749, -122.4194],
  [-1.2921, 36.8219],
  [43.6532, -79.3832],
];

export function Globe({ className = "" }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointer = useRef<number | null>(null);
  const drag = useRef(0);
  const { theme } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dark = theme === "dark";
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let phi = 0.9;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let width = canvas.offsetWidth;
    const onResize = () => (width = canvas.offsetWidth);
    window.addEventListener("resize", onResize);

    const globe = createGlobe(canvas, {
      devicePixelRatio: dpr,
      width: width * dpr,
      height: width * dpr,
      phi,
      theta: 0.28,
      dark: dark ? 1 : 0,
      diffuse: dark ? 2.2 : 1.2,
      mapSamples: 20000,
      mapBrightness: dark ? 9 : 1.8,
      mapBaseBrightness: dark ? 0.04 : 0.02,
      baseColor: dark ? [0.45, 0.45, 0.5] : [1, 1, 1],
      markerColor: dark ? [0.75, 0.66, 1] : [0.15, 0.39, 0.92],
      glowColor: dark ? [0.22, 0.22, 0.27] : [0.92, 0.92, 0.94],
      markers: MARKERS.map((location, i) => ({ location, size: i % 3 === 0 ? 0.06 : 0.035 })),
      opacity: dark ? 0.9 : 0.95,
      onRender: (state) => {
        if (pointer.current === null && !reduce) phi += 0.0028;
        state.phi = phi + drag.current;
        state.width = width * dpr;
        state.height = width * dpr;
      },
    });
    requestAnimationFrame(() => (canvas.style.opacity = "1"));
    return () => {
      globe.destroy();
      window.removeEventListener("resize", onResize);
    };
  }, [theme]);

  return (
    <div className={`relative aspect-square w-full ${className}`}>
      <canvas
        ref={canvasRef}
        aria-hidden
        className="size-full cursor-grab opacity-0 transition-opacity duration-1000 [contain:layout_paint_size] active:cursor-grabbing"
        onPointerDown={(e) => {
          pointer.current = e.clientX - drag.current * 200;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerUp={() => (pointer.current = null)}
        onPointerOut={() => (pointer.current = null)}
        onPointerMove={(e) => {
          if (pointer.current !== null) drag.current = (e.clientX - pointer.current) / 200;
        }}
      />
    </div>
  );
}
