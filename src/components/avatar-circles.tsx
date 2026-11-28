import { Avatar, cn } from "./ui";

export type CirclePerson = { name: string; hue?: number; src?: string | null };

export function AvatarCircles({
  people,
  max = 4,
  size = 28,
  total,
  label,
  className,
}: {
  people: CirclePerson[];
  max?: number;
  size?: number;
  total?: number;
  label?: string;
  className?: string;
}) {
  const shown = people.slice(0, max);
  const extra = Math.max(0, (total ?? people.length) - shown.length);
  if (shown.length === 0) return null;
  return (
    <span className={cn("inline-flex items-center", className)} role={label ? "img" : undefined} aria-label={label}>
      {shown.map((p, i) => (
        <span
          key={`${p.name}-${i}`}
          className="relative transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:z-10 hover:-translate-y-0.5"
          style={{ zIndex: max - i, marginLeft: i === 0 ? 0 : -Math.round(size * 0.28) }}
          title={label ? undefined : p.name}
        >
          <Avatar name={p.name} hue={p.hue} size={size} src={p.src} />
        </span>
      ))}
      {extra > 0 ? (
        <span
          aria-hidden
          className="relative inline-flex items-center justify-center rounded-full bg-ink font-semibold text-on-fg ring-2 ring-surface"
          style={{ width: size, height: size, marginLeft: -Math.round(size * 0.28), fontSize: Math.max(9, Math.round(size * 0.38)) }}
        >
          +{extra > 99 ? 99 : extra}
        </span>
      ) : null}
    </span>
  );
}
