"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from "react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

const cn = (...c: (string | undefined | false)[]) => twMerge(clsx(c));

export function LiquidGlass({
  as = "div",
  className,
  style,
  children,
  bevel = 16,
  scale = 34,
  aberration = 3,
  blur = 1.5,
}: {
  as?: "div" | "header" | "span" | "nav";
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  bevel?: number;
  scale?: number;
  aberration?: number;
  blur?: number;
}) {
  const Tag = as as ElementType;
  const ref = useRef<HTMLElement>(null);
  const id = `lg-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const [map, setMap] = useState<{ url: string; w: number; h: number } | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !canRefract()) return;
    let timer = 0;
    let last = "";
    const draw = () => {
      const w = Math.round(el.offsetWidth);
      const h = Math.round(el.offsetHeight);
      const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
      const key = `${w}x${h}x${radius}`;
      if (!w || !h || key === last) return;
      last = key;
      setMap({ url: displacementMap(w, h, radius, bevel), w, h });
    };
    const ro = new ResizeObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(draw, 60);
    });
    ro.observe(el);
    draw();
    return () => {
      ro.disconnect();
      window.clearTimeout(timer);
    };
  }, [bevel]);

  const refracting: CSSProperties | undefined = map
    ? {
        backdropFilter: `url(#${id})`,
        background: "color-mix(in oklab, var(--lg-bg) 50%, transparent)",
      }
    : undefined;

  return (
    <Tag ref={ref} className={cn("glass relative", className)} style={{ ...style, ...refracting }} data-liquid={map ? "on" : "off"}>
      {map ? (
        <svg aria-hidden className="pointer-events-none absolute size-0 overflow-hidden" focusable="false">
          <filter id={id} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feImage href={map.url} x="0" y="0" width={map.w} height={map.h} preserveAspectRatio="none" result="map" />
            <feGaussianBlur in="SourceGraphic" stdDeviation={blur} result="soft" />
            <feDisplacementMap in="soft" in2="map" scale={scale + aberration} xChannelSelector="R" yChannelSelector="G" result="dr" />
            <feColorMatrix in="dr" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
            <feDisplacementMap in="soft" in2="map" scale={scale} xChannelSelector="R" yChannelSelector="G" result="dg" />
            <feColorMatrix in="dg" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
            <feDisplacementMap in="soft" in2="map" scale={scale - aberration} xChannelSelector="R" yChannelSelector="G" result="db" />
            <feColorMatrix in="db" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
            <feBlend in="r" in2="g" mode="screen" result="rg" />
            <feBlend in="rg" in2="b" mode="screen" result="rgb" />
            <feColorMatrix in="rgb" type="saturate" values="1.5" />
          </filter>
        </svg>
      ) : null}
      {children}
    </Tag>
  );
}

function canRefract() {
  if (window.matchMedia("(prefers-reduced-transparency: reduce)").matches) return false;
  const brands = (navigator as Navigator & { userAgentData?: { brands?: { brand: string }[] } }).userAgentData?.brands;
  return !!brands?.some((b) => /Chromium|Google Chrome|Microsoft Edge|Opera|Brave/.test(b.brand));
}

function displacementMap(width: number, height: number, radius: number, bevel: number) {
  const s = Math.min(1, 640 / Math.max(width, height));
  const W = Math.max(2, Math.round(width * s));
  const H = Math.max(2, Math.round(height * s));
  const r = Math.min(radius * s, W / 2, H / 2);
  const b = Math.max(1, bevel * s);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  const img = ctx.createImageData(W, H);
  const hx = W / 2;
  const hy = H / 2;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const px = x + 0.5 - hx;
      const py = y + 0.5 - hy;
      const qx = Math.abs(px) - (hx - r);
      const qy = Math.abs(py) - (hy - r);
      let dist: number;
      let nx = 0;
      let ny = 0;
      if (qx > 0 && qy > 0) {
        const l = Math.hypot(qx, qy) || 1;
        dist = r - l;
        nx = (qx / l) * Math.sign(px);
        ny = (qy / l) * Math.sign(py);
      } else if (qx > qy) {
        dist = r - qx;
        nx = Math.sign(px);
      } else {
        dist = r - qy;
        ny = Math.sign(py);
      }
      const t = dist >= 0 && dist < b ? 1 - dist / b : 0;
      const mag = Math.pow(t, 2.2);
      const i = (y * W + x) * 4;
      img.data[i] = 128 - nx * mag * 127;
      img.data[i + 1] = 128 - ny * mag * 127;
      img.data[i + 2] = 128;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL("image/png");
}
