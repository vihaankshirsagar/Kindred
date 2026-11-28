import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { ArrowRight, ChevronLeft, CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import { ThemeToggle } from "./theme";
import { LiquidGlass } from "./liquid-glass";
import { avatarUrl } from "@/lib/avatar";
import { CATEGORY_LABELS, REQUEST_STATUS_LABELS, type Category, type RequestStatus } from "@/lib/constants";

export function cn(...inputs: Parameters<typeof clsx>) {
  return twMerge(clsx(inputs));
}

type Variant = "primary" | "secondary" | "ghost" | "danger" | "outline" | "accent";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary: "btn-3d",
  accent: "btn-3d",
  secondary: "bg-surface text-ink ring-1 ring-line-strong shadow-card hover:ring-accent/50 hover:-translate-y-px active:translate-y-px",
  outline: "bg-transparent text-ink ring-1 ring-line-strong hover:bg-surface hover:ring-accent/50",
  ghost: "text-ink hover:bg-ink/5",
  danger: "bg-error-soft text-error ring-1 ring-error/25 hover:bg-error hover:text-white",
};
const sizes: Record<Size, string> = {
  sm: "h-9 px-3.5 text-[13.5px] rounded-[10px]",
  md: "h-11 px-5 text-[14.5px] rounded-xl",
  lg: "h-13 px-7 text-[15.5px] rounded-[14px]",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(
    "group/btn inline-flex items-center justify-center gap-2 font-medium whitespace-nowrap no-underline select-none",
    "transition-all duration-200 ease-out",
    "disabled:pointer-events-none disabled:opacity-50",
    sizes[size],
    variants[variant],
    className,
  );
}

export function Button({ variant = "primary", size = "md", className, ...props }: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return <button className={buttonClass(variant, size, className)} {...props} />;
}

export function LinkButton({ variant = "primary", size = "md", className, ...props }: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}

export function BtnArrow() {
  return <ArrowRight aria-hidden className="size-4 transition-transform duration-200 group-hover/btn:translate-x-0.5" />;
}

export function BackLink({ href, children = "Back" }: { href: string; children?: ReactNode }) {
  return (
    <Link href={href} className="group mb-6 inline-flex items-center gap-1 rounded-lg py-1 pr-3 pl-1.5 text-[13.5px] font-medium text-secondary transition-colors hover:bg-ink/5 hover:text-ink">
      <ChevronLeft aria-hidden className="size-4 transition-transform group-hover:-translate-x-0.5" /> {children}
    </Link>
  );
}

export function Card({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("glass relative rounded-2xl", className)} {...props} />;
}

export function CardHeader({ title, description, action }: { title: ReactNode; description?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 px-5 pt-5 pb-2">
      <div className="min-w-0">
        <h2 className="text-[16px] font-semibold tracking-[-0.01em]">{title}</h2>
        {description ? <p className="mt-1 text-[13.5px] text-secondary">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="reveal mb-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
      <div className="max-w-[44rem]">
        {eyebrow ? (
          <p className="glass relative mb-3 inline-flex items-center gap-2 rounded-full px-3 py-1 text-[12.5px] font-medium text-secondary">
            <span className="size-1.5 rounded-full bg-ink" />
            {eyebrow}
          </p>
        ) : null}
        <h1 className="text-[30px] sm:text-[38px]">{title}</h1>
        {description ? <p className="mt-2 text-[15.5px] text-secondary">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-3">{actions}</div> : null}
    </header>
  );
}

export function SectionHeading({ children, action, as: Tag = "h2" }: { children: ReactNode; action?: ReactNode; as?: "h2" | "h3" }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-4">
      <Tag className={cn("font-semibold", Tag === "h2" ? "text-[19px]" : "text-[16px]")}>{children}</Tag>
      {action ? <div className="shrink-0 text-[13.5px] font-medium">{action}</div> : null}
    </div>
  );
}

export function SummaryList({ rows, className }: { rows: [ReactNode, ReactNode][]; className?: string }) {
  return (
    <dl className={cn("text-[14.5px]", className)}>
      {rows.map(([k, v], i) => (
        <div key={i} className="grid grid-cols-1 gap-1 border-b border-line py-3 last:border-0 sm:grid-cols-[minmax(0,34%)_1fr] sm:gap-6">
          <dt className="text-secondary">{k}</dt>
          <dd className="min-w-0 font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function StepList({ steps, current, done = false }: { steps: string[]; current: number; done?: boolean }) {
  return (
    <ol className="grid grid-cols-1 gap-3 sm:grid-cols-5 sm:gap-0" aria-label="Progress">
      {steps.map((s, i) => {
        const state = done || i < current ? "done" : i === current ? "now" : "todo";
        return (
          <li key={s} aria-current={state === "now" ? "step" : undefined} className="relative flex items-center gap-3 sm:flex-col sm:items-start sm:gap-2">
            {i < steps.length - 1 ? (
              <span aria-hidden className={cn("absolute top-[13px] left-7 hidden h-0.5 w-[calc(100%-28px)] rounded-full sm:block", state === "done" ? "bg-gradient-accent" : "bg-line")} />
            ) : null}
            <span
              className={cn(
                "relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold",
                state === "done" && "bg-gradient-accent text-white",
                state === "now" && "bg-surface text-accent-strong ring-2 ring-accent",
                state === "todo" && "bg-surface text-faint ring-1 ring-line-strong",
              )}
            >
              {state === "done" ? "✓" : i + 1}
              {state === "now" ? <span aria-hidden className="absolute inset-0 animate-ping rounded-full ring-2 ring-accent/40" /> : null}
            </span>
            <span className={cn("text-[13.5px]", state === "now" ? "font-semibold text-ink" : state === "done" ? "text-ink" : "text-faint")}>
              {s}
              <span className="sr-only">{state === "done" ? " (done)" : state === "now" ? " (current step)" : ""}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function Bar({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max > 0 ? Math.max(3, Math.round((value / max) * 100)) : 0;
  return (
    <div className="flex items-center gap-3" role="img" aria-label={`${label}: ${value}`}>
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2">
        <div className="h-2 rounded-full bg-gradient-accent shadow-[0_0_12px_rgb(var(--glow)/0.5)] transition-[width] duration-1000" style={{ width: `${pct}%` }} />
      </div>
      <span className="w-10 text-right font-code text-[13px] font-medium tabular-nums">{value}</span>
    </div>
  );
}

type Tone = "neutral" | "green" | "sage" | "amber" | "rose" | "outline" | "accent";

const tones: Record<Tone, string> = {
  neutral: "bg-surface-2 text-secondary",
  green: "bg-success-soft text-success",
  sage: "bg-accent-soft text-accent-strong",
  accent: "bg-accent-soft text-accent-strong",
  amber: "bg-warning-soft text-warning",
  rose: "bg-error-soft text-error",
  outline: "bg-surface text-ink-2 ring-1 ring-line ring-inset",
};

export function Badge({ tone = "neutral", dot = false, className, children, ...props }: ComponentProps<"span"> & { tone?: Tone; dot?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-[3px] text-[12px] leading-[1.4] font-medium whitespace-nowrap", tones[tone], className)} {...props}>
      {dot ? <span aria-hidden className="size-1.5 rounded-full bg-current shadow-[0_0_6px_currentColor]" /> : null}
      {children}
    </span>
  );
}

const statusTone: Record<RequestStatus, Tone> = { open: "accent", matched: "amber", accepted: "outline", in_progress: "outline", completed: "green", cancelled: "neutral" };

export function StatusBadge({ status }: { status: string }) {
  const s = status as RequestStatus;
  return (
    <Badge tone={statusTone[s] ?? "neutral"} dot>
      {REQUEST_STATUS_LABELS[s] ?? status}
    </Badge>
  );
}

export const CATEGORY_HUE: Record<string, number> = {
  education: 228,
  technology: 262,
  emotional_support: 330,
  accessibility: 190,
  career: 160,
  everyday: 28,
  resources: 45,
  other: 210,
};
export const categoryHue = (c: string) => CATEGORY_HUE[c] ?? ([...c].reduce((a, ch) => a + ch.charCodeAt(0), 0) * 37) % 360;

export function CategoryBadge({ category }: { category: string }) {
  const h = categoryHue(category);
  return (
    <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-secondary">
      <span aria-hidden className="size-2 rounded-full" style={{ background: `hsl(${h} 45% 55%)` }} />
      {CATEGORY_LABELS[category as Category] ?? category}
    </span>
  );
}

export function DemoBadge() {
  return (
    <Badge tone="amber" title="Created by the demo seed script. Not real community activity.">
      Demo data
    </Badge>
  );
}

export function Avatar({ name, hue = 150, size = 36, className, src }: { name: string; hue?: number; size?: number; className?: string; src?: string | null }) {
  const url = src && !src.startsWith("http") ? avatarUrl(src) : src;
  if (url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- small user picture from Supabase Storage
      <img
        src={url}
        alt=""
        aria-hidden
        width={size}
        height={size}
        loading="lazy"
        className={cn("inline-block shrink-0 rounded-full object-cover ring-2 ring-surface", className)}
        style={{ width: size, height: size }}
      />
    );
  }
  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join("") || "?";
  return (
    <span
      aria-hidden
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-tight text-white ring-2 ring-surface select-none", className)}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(10, size * 0.38),
        background: `linear-gradient(140deg, hsl(${hue} 22% 62%), hsl(${(hue + 30) % 360} 20% 44%))`,
        textShadow: "0 1px 2px rgb(0 0 0 / 0.25)",
      }}
    >
      {initials}
    </span>
  );
}

export function PersonChip({
  person,
  href,
  suffix,
}: {
  person: { id: string; display_name: string; avatar_hue: number; is_demo?: boolean; avatar_path?: string | null } | null;
  href?: boolean;
  suffix?: ReactNode;
}) {
  const name = person?.display_name ?? "A community member";
  return (
    <span className="inline-flex flex-wrap items-center gap-2 text-[14px]">
      <Avatar name={name} hue={person?.avatar_hue ?? 150} size={26} src={person?.avatar_path} />
      {person && href ? (
        <Link href={`/profile/${person.id}`} className="font-medium hover:text-accent-strong">
          {name}
        </Link>
      ) : (
        <span className="font-medium">{name}</span>
      )}
      {person?.is_demo ? <DemoBadge /> : null}
      {suffix}
    </span>
  );
}

export function RippleMark({ className, still = false }: { className?: string; still?: boolean }) {
  return (
    <span aria-hidden className={cn("relative inline-flex size-12 items-center justify-center", className)}>
      {!still
        ? [0, 1, 2].map((i) => <span key={i} className="absolute inset-0 animate-ring rounded-full border border-accent" style={{ animationDelay: `${i * 1.6}s` }} />)
        : null}
      <span className="absolute inset-[30%] rounded-full bg-gradient-accent shadow-[0_0_18px_rgb(var(--glow)/0.8)]" />
    </span>
  );
}

export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  art?: string;
  artLabel?: string;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("relative flex flex-col items-start gap-4 overflow-hidden rounded-2xl border border-dashed border-line-strong bg-surface/60 px-6 py-8 sm:flex-row sm:items-center sm:px-8", className)}>
      <div aria-hidden className="bg-dots absolute inset-0 opacity-70" />
      <RippleMark className="relative size-11 shrink-0" />
      <div className="relative min-w-0 flex-1">
        <p className="text-[15.5px] font-semibold">{title}</p>
        {description ? <p className="mt-1 max-w-[36rem] text-[14px] text-secondary">{description}</p> : null}
        {action ? <div className="mt-3 text-[14px] font-medium">{action}</div> : null}
      </div>
    </div>
  );
}

export function Alert({ tone = "info", title, children, className }: { tone?: "info" | "success" | "warning" | "error"; title?: ReactNode; children?: ReactNode; className?: string }) {
  const styles = {
    info: { box: "bg-accent-soft ring-accent/20", Icon: Info, icon: "text-accent-strong" },
    success: { box: "bg-success-soft ring-success/20", Icon: CircleCheck, icon: "text-success" },
    warning: { box: "bg-warning-soft ring-warning/20", Icon: TriangleAlert, icon: "text-warning" },
    error: { box: "bg-error-soft ring-error/25", Icon: CircleAlert, icon: "text-error" },
  }[tone];
  const { Icon } = styles;
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("reveal flex gap-3 rounded-xl px-4 py-3 text-[14px] text-ink ring-1 ring-inset", styles.box, className)}>
      <Icon aria-hidden className={cn("mt-0.5 size-[17px] shrink-0", styles.icon)} />
      <div className="min-w-0">
        <span className="sr-only">{tone === "error" ? "Error: " : tone === "warning" ? "Warning: " : ""}</span>
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? <div className={cn(title && "mt-0.5 text-secondary")}>{children}</div> : null}
      </div>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-2xl bg-ink/[0.06]", className)} />;
}

export function Stat({ label, value, hint, icon, className }: { label: string; value: ReactNode; hint?: ReactNode; icon?: ReactNode; className?: string }) {
  return (
    <div className={cn("glass group relative overflow-hidden rounded-2xl p-5 transition-transform duration-300 hover:-translate-y-0.5", className)}>
      <div className="relative flex items-center justify-between gap-2">
        <p className="text-[13px] font-medium text-secondary">{label}</p>
        {icon ? <span className="flex size-8 items-center justify-center rounded-xl bg-ink text-on-fg [&_svg]:size-4">{icon}</span> : null}
      </div>
      <p className="relative mt-3 font-display text-[34px] leading-none font-semibold tracking-[-0.02em] tabular-nums">{value}</p>
      {hint ? <p className="relative mt-2 text-[13px] text-secondary">{hint}</p> : null}
    </div>
  );
}

export function NotEmergencyNotice({ compact = false }: { compact?: boolean }) {
  const text = (
    <>
      KINDRED is not an emergency service. If you or someone else is in danger, call 999 (UK), 911 (US) or 112 (EU). In the US you can also
      call or text 988.
    </>
  );
  return compact ? <p className="text-[13px]">{text}</p> : <Alert tone="warning">{text}</Alert>;
}

export function TabLink({ href, active, children }: { href: string; active: boolean; children: ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex h-8 items-center rounded-lg px-3.5 text-[13.5px] font-medium transition-all",
        active ? "bg-ink text-on-fg shadow-sm" : "text-secondary hover:text-ink",
      )}
    >
      {children}
    </Link>
  );
}

export function ChipLink({ href, active, children }: { href: string; active: boolean; children: ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium ring-1 transition-all ring-inset",
        active ? "bg-ink text-on-fg ring-ink" : "bg-surface/60 text-ink-2 ring-line backdrop-blur hover:ring-line-strong",
      )}
    >
      {children}
    </Link>
  );
}

export function Logo({ className, light = false, compact = false }: { className?: string; light?: boolean; compact?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", light ? "text-white" : "text-ink", className)}>
      <span className="relative flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-ink text-on-fg shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_2px_6px_rgb(0_0_0/0.15)]">
        <svg width="20" height="20" viewBox="0 0 26 26" aria-hidden>
          <circle cx="13" cy="13" r="11" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.8" />
          <circle cx="13" cy="13" r="6.8" fill="none" stroke="currentColor" strokeOpacity="0.7" strokeWidth="2" />
          <circle cx="13" cy="13" r="3.2" fill="currentColor" />
        </svg>
      </span>
      {!compact ? <span className="font-display text-[19px] leading-none font-semibold tracking-[-0.02em]">kindred</span> : null}
    </span>
  );
}

export function PublicHeader({ signedIn = false }: { signedIn?: boolean }) {
  return (
    <div className="sticky top-3 z-50 px-3 sm:top-4 sm:px-6">
      <LiquidGlass as="header" bevel={14} scale={28} blur={5} className="mx-auto flex h-14 max-w-[1080px] items-center justify-between gap-3 rounded-full pr-2 pl-3">
        <Link href="/" aria-label="KINDRED home" className="rounded-lg">
          <Logo />
        </Link>
        <nav aria-label="Site" className="hidden items-center gap-0.5 text-[13.5px] font-medium text-secondary md:flex">
          {[
            ["/#features", "Features"],
            ["/#how", "How it works"],
            ["/guidelines", "Safety"],
            ["/#faq", "FAQ"],
          ].map(([href, label]) => (
            <Link key={href} href={href} className="rounded-full px-3.5 py-2 transition-colors hover:bg-ink/5 hover:text-ink">
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          {signedIn ? (
            <LinkButton href="/dashboard" size="sm" className="rounded-full">
              Dashboard <BtnArrow />
            </LinkButton>
          ) : (
            <>
              <LinkButton href="/login" variant="ghost" size="sm" className="hidden rounded-full sm:inline-flex">
                Sign in
              </LinkButton>
              <LinkButton href="/signup" size="sm" className="rounded-full">
                Get started
              </LinkButton>
            </>
          )}
        </div>
      </LiquidGlass>
    </div>
  );
}

export function PublicFooter() {
  return (
    <footer className="relative overflow-hidden border-t border-line">
      <div className="mx-auto max-w-[1080px] px-5 pt-14 pb-10 sm:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-sm text-[14px] text-secondary">Ask the people around you for a hand. Offer what you know. See where it goes next.</p>
          </div>
          <FooterCol
            title="KINDRED"
            links={[
              ["/signup", "Create an account"],
              ["/login", "Sign in"],
              ["/#how", "How it works"],
            ]}
          />
          <FooterCol
            title="Staying safe"
            links={[
              ["/guidelines", "Community guidelines"],
              ["/#features", "Safety features"],
            ]}
          />
          <FooterCol
            title="Legal"
            links={[
              ["/privacy", "Privacy policy"],
              ["/terms", "Terms of service"],
              ["/privacy#cookies", "Cookies"],
            ]}
          />
        </div>
        <div className="mt-12 border-t border-line pt-6 text-faint">
          <NotEmergencyNotice compact />
        </div>
      </div>
      <p aria-hidden className="pointer-events-none -mb-[0.22em] text-center text-[22vw] leading-none font-semibold tracking-[-0.07em] text-ink/[0.04] select-none md:text-[180px]">
        kindred
      </p>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <p className="text-[12.5px] font-medium text-faint">{title}</p>
      <ul className="mt-3 space-y-2 text-[14px] text-secondary">
        {links.map(([href, label]) => (
          <li key={href}>
            <Link href={href} className="transition-colors hover:text-ink">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function timeAgo(iso: string): string {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  const m = s / 60;
  if (m < 60) return `${Math.floor(m)} minute${Math.floor(m) === 1 ? "" : "s"} ago`;
  const h = m / 60;
  if (h < 24) return `${Math.floor(h)} hour${Math.floor(h) === 1 ? "" : "s"} ago`;
  const d = h / 24;
  if (d < 30) return `${Math.floor(d)} day${Math.floor(d) === 1 ? "" : "s"} ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long" });
}
