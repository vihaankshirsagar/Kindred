"use client";

import { useActionState, useCallback, useEffect, useId, useMemo, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Alert, Button, cn } from "./ui";
import { showIsland } from "./dynamic-island";
import { HoldButton } from "./hold-button";
import type { ActionState } from "@/lib/actions";
import { CATEGORY_LABELS, type Category, type Skill } from "@/lib/constants";

export function Field({
  label,
  hint,
  error,
  htmlFor,
  children,
  optional,
}: {
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  htmlFor?: string;
  children: ReactNode;
  optional?: boolean;
}) {
  return (
    <div className="space-y-2">
      <div className="space-y-0.5">
        <label htmlFor={htmlFor} className="block text-[15px] font-medium text-ink">
          {label}
          {optional ? <span className="font-normal text-faint"> optional</span> : null}
        </label>
        {hint ? <p className="text-[14px] text-secondary">{hint}</p> : null}
      </div>
      {error ? (
        <p className="flex items-center gap-1.5 text-[14px] font-medium text-error" role="alert">
          <span aria-hidden className="flex size-4 items-center justify-center rounded-full bg-error text-[11px] font-bold text-white">!</span>
          <span className="sr-only">Error: </span>
          {error}
        </p>
      ) : null}
      {children}
    </div>
  );
}

export function TextInput({
  defaultValue = "",
  value,
  onValueChange,
  invalid,
  className,
  ...props
}: Omit<ComponentProps<"input">, "value" | "defaultValue"> & { defaultValue?: string; value?: string; onValueChange?: (v: string) => void; invalid?: boolean }) {
  const [inner, setInner] = useState(defaultValue);
  const v = value ?? inner;
  return (
    <input
      {...props}
      value={v}
      onChange={(e) => (onValueChange ? onValueChange(e.target.value) : setInner(e.target.value))}
      aria-invalid={invalid || undefined}
      className={cn("field-input", className)}
    />
  );
}

export function TextArea({
  defaultValue = "",
  value,
  onValueChange,
  invalid,
  className,
  maxLength,
  ...props
}: Omit<ComponentProps<"textarea">, "value" | "defaultValue"> & { defaultValue?: string; value?: string; onValueChange?: (v: string) => void; invalid?: boolean }) {
  const [inner, setInner] = useState(defaultValue);
  const v = value ?? inner;
  const left = maxLength ? maxLength - v.length : 0;
  return (
    <div>
      <textarea
        {...props}
        maxLength={maxLength}
        value={v}
        onChange={(e) => (onValueChange ? onValueChange(e.target.value) : setInner(e.target.value))}
        aria-invalid={invalid || undefined}
        className={cn("field-input min-h-28 resize-y", className)}
      />
      {maxLength ? (
        <p aria-live="polite" className={cn("mt-1.5 text-right text-[13px] tabular-nums", left < maxLength * 0.1 ? "font-medium text-error" : "text-faint")}>
          {left} character{left === 1 ? "" : "s"} left
        </p>
      ) : null}
    </div>
  );
}

export function Select({
  options,
  defaultValue = "",
  value,
  onValueChange,
  placeholder,
  invalid,
  ...props
}: Omit<ComponentProps<"select">, "value" | "defaultValue"> & {
  options: { value: string; label: string }[];
  defaultValue?: string;
  value?: string;
  onValueChange?: (v: string) => void;
  placeholder?: string;
  invalid?: boolean;
}) {
  const [inner, setInner] = useState(defaultValue);
  const v = value ?? inner;
  return (
    <select
      {...props}
      value={v}
      onChange={(e) => (onValueChange ? onValueChange(e.target.value) : setInner(e.target.value))}
      aria-invalid={invalid || undefined}
      className="field-input max-w-md"
    >
      {placeholder !== undefined ? <option value="">{placeholder}</option> : null}
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

function Choice({
  type,
  name,
  value,
  checked,
  onChange,
  label,
  hint,
  compact = false,
}: {
  type: "checkbox" | "radio";
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  label: string;
  hint?: string;
  compact?: boolean;
}) {
  return (
    <label className="relative block cursor-pointer select-none">
      <input type={type} name={name} value={value} checked={checked} onChange={onChange} className="peer absolute inset-0 cursor-pointer opacity-0" />
      <span
        className={cn(
          "flex items-start gap-2.5 bg-surface ring-inset transition-all duration-150 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent",
          compact ? "rounded-full px-3 py-1.5 text-[14px]" : "rounded-2xl px-4 py-3 text-[15px]",
          checked ? "bg-accent-soft text-accent-ink ring-2 ring-accent" : "ring-1 ring-line hover:bg-canvas hover:ring-line-strong",
        )}
      >
        <span
          aria-hidden
          className={cn(
            "mt-[3px] flex shrink-0 items-center justify-center transition-all",
            compact ? "size-3.5" : "size-[18px]",
            type === "radio" ? "rounded-full" : "rounded-[5px]",
            checked ? "bg-accent text-white" : "bg-surface ring-1 ring-line-strong",
          )}
        >
          {checked ? (
            type === "radio" ? (
              <span className="size-1.5 rounded-full bg-surface" />
            ) : (
              <svg viewBox="0 0 12 12" className="size-[70%]" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M2.5 6.5l2.2 2.2L9.5 3.8" />
              </svg>
            )
          ) : null}
        </span>
        <span className="min-w-0">
          <span className={cn("font-medium", !checked && "text-ink")}>{label}</span>
          {hint ? <span className={cn("block text-[13.5px]", checked ? "text-accent-ink/80" : "text-secondary")}>{hint}</span> : null}
        </span>
      </span>
    </label>
  );
}

export function ChoiceChips({
  name,
  options,
  defaultValue = [],
  value,
  onValueChange,
  single = false,
  describedBy,
}: {
  name: string;
  options: { value: string; label: string; description?: string }[];
  defaultValue?: string[];
  value?: string[];
  onValueChange?: (v: string[]) => void;
  single?: boolean;
  describedBy?: string;
}) {
  const [inner, setInner] = useState<string[]>(defaultValue);
  const selected = value ?? inner;
  const set = (next: string[]) => (onValueChange ? onValueChange(next) : setInner(next));
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-describedby={describedBy}>
      {options.map((o) => (
        <Choice
          key={o.value}
          type={single ? "radio" : "checkbox"}
          name={name}
          value={o.value}
          checked={selected.includes(o.value)}
          onChange={() => set(single ? [o.value] : selected.includes(o.value) ? selected.filter((x) => x !== o.value) : [...selected, o.value])}
          label={o.label}
          hint={o.description}
        />
      ))}
    </div>
  );
}

export function SkillPicker({
  name,
  skills,
  defaultValue = [],
  value,
  onValueChange,
  max = 10,
  focusCategory,
}: {
  name: string;
  skills: Skill[];
  defaultValue?: string[];
  value?: string[];
  onValueChange?: (v: string[]) => void;
  max?: number;
  focusCategory?: Category | "";
}) {
  const [inner, setInner] = useState<string[]>(defaultValue);
  const [q, setQ] = useState("");
  const searchId = useId();
  const selected = value ?? inner;
  const set = (next: string[]) => (onValueChange ? onValueChange(next) : setInner(next));
  const bySlug = useMemo(() => new Map(skills.map((s) => [s.slug, s])), [skills]);
  const groups = useMemo(() => {
    const term = q.trim().toLowerCase();
    const filtered = skills.filter((s) => !term || s.name.toLowerCase().includes(term));
    const map = new Map<Category, Skill[]>();
    for (const s of filtered) map.set(s.category, [...(map.get(s.category) ?? []), s]);
    return [...map.entries()].sort((a, b) => (a[0] === focusCategory ? -1 : b[0] === focusCategory ? 1 : CATEGORY_LABELS[a[0]].localeCompare(CATEGORY_LABELS[b[0]])));
  }, [skills, q, focusCategory]);
  const toggle = (slug: string) => set(selected.includes(slug) ? selected.filter((s) => s !== slug) : selected.length >= max ? selected : [...selected, slug]);

  return (
    <div className="relative overflow-hidden rounded-2xl glass">
      {selected.map((s) => (
        <input key={s} type="hidden" name={name} value={s} />
      ))}
      <div className="border-b border-line bg-canvas/70 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label htmlFor={searchId} className="sr-only">
            Filter skills
          </label>
          <input id={searchId} value={q} onChange={(e) => setQ(e.target.value)} className="field-input min-h-10! max-w-xs py-2!" placeholder="Filter skills, e.g. maths" />
          <p className="text-[13.5px] font-medium text-secondary tabular-nums">
            {selected.length} / {max} chosen
          </p>
        </div>
        {selected.length ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {selected.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => toggle(s)}
                className="reveal inline-flex items-center gap-1 rounded-full bg-ink px-2.5 py-1 text-[13px] font-medium text-on-fg transition-colors hover:bg-error"
                aria-label={`Remove ${bySlug.get(s)?.name ?? s}`}
              >
                {bySlug.get(s)?.name ?? s} <span aria-hidden>×</span>
              </button>
            ))}
          </div>
        ) : null}
      </div>
      <div className="max-h-72 space-y-4 overflow-y-auto p-3.5">
        {groups.length === 0 ? <p className="text-[15px] text-secondary">No skill matches &ldquo;{q}&rdquo;.</p> : null}
        {groups.map(([cat, list]) => (
          <fieldset key={cat}>
            <legend className="mb-2 text-[13px] font-medium text-secondary">{CATEGORY_LABELS[cat]}</legend>
            <div className="flex flex-wrap gap-1.5">
              {list.map((s) => (
                <Choice key={s.slug} compact type="checkbox" name={`${name}__ui`} value={s.slug} checked={selected.includes(s.slug)} onChange={() => toggle(s.slug)} label={s.name} />
              ))}
            </div>
          </fieldset>
        ))}
      </div>
    </div>
  );
}

export function SubmitButton({ children, pendingLabel, ...props }: ComponentProps<typeof Button> & { pendingLabel?: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending || props.disabled} aria-busy={pending || undefined} {...props}>
      {pending ? (pendingLabel ?? "Saving") : children}
    </Button>
  );
}

export function FormMessage({ state }: { state: ActionState }) {
  const ref = useRef<HTMLDivElement>(null);
  const errors = Object.entries(state.fieldErrors ?? {});
  useEffect(() => {
    if (errors.length || state.error) ref.current?.focus();
  }, [state, errors.length]);
  if (errors.length) {
    return (
      <div ref={ref} tabIndex={-1} role="alert" className="reveal rounded-2xl bg-error-soft p-4 ring-1 ring-error/20 outline-none ring-inset">
        <h2 className="text-[16px] font-semibold">Please fix {errors.length === 1 ? "this" : "these"} first</h2>
        <ul className="mt-2 space-y-1 text-[14.5px]">
          {errors.map(([k, msg]) => (
            <li key={k}>
              <a href={`#${k}`} className="font-medium text-error underline underline-offset-2">
                {msg}
              </a>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  if (state.error) return <Alert tone="error">{state.error}</Alert>;
  if (state.message) return <Alert tone={state.ok ? "success" : "info"}>{state.message}</Alert>;
  return null;
}

type FormAction = (prev: ActionState, fd: FormData) => Promise<ActionState>;

export function ActionButton({
  action,
  fields,
  children,
  variant = "primary",
  size = "md",
  confirm,
  hold = false,
  pendingLabel = "Working",
  className,
}: {
  action: FormAction;
  fields: Record<string, string>;
  children: ReactNode;
  variant?: ComponentProps<typeof Button>["variant"];
  size?: ComponentProps<typeof Button>["size"];
  confirm?: string;
  hold?: boolean;
  pendingLabel?: string;
  className?: string;
}) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form
      action={formAction}
      className={cn("inline-flex flex-col gap-2", className)}
      onSubmit={(e) => {
        if (confirm && !hold && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {Object.entries(fields).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      {hold ? (
        <HoldButton variant={variant} size={size} pendingLabel={pendingLabel} hint={confirm}>
          {children}
        </HoldButton>
      ) : (
        <SubmitButton variant={variant} size={size} pendingLabel={pendingLabel}>
          {children}
        </SubmitButton>
      )}
      {state.error ? (
        <p className="max-w-xs text-[14px] font-medium text-error" role="alert">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}

export function Dialog({ trigger, title, children, triggerClassName }: { trigger: ReactNode; title: string; children: (close: () => void) => ReactNode; triggerClassName?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={triggerClassName}>
        {trigger}
      </button>
      <dialog
        ref={ref}
        onClose={close}
        aria-labelledby={titleId}
        className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-3xl glass p-0 text-text shadow-pop backdrop:bg-ink/40 backdrop:backdrop-blur-sm open:animate-pop"
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        <div className="flex items-center justify-between gap-4 border-b border-line px-6 py-4">
          <h2 id={titleId} className="text-[20px] font-semibold">
            {title}
          </h2>
          <button type="button" onClick={close} aria-label="Close" className="flex size-9 items-center justify-center rounded-full text-[20px] text-secondary transition-colors hover:bg-ink/5 hover:text-ink">
            ×
          </button>
        </div>
        <div className="p-6">{open ? children(close) : null}</div>
      </dialog>
    </>
  );
}

export function useCloseOnSuccess(state: ActionState, close: () => void) {
  useEffect(() => {
    if (state.ok) {
      if (state.message) showIsland({ kind: "success", title: state.message });
      const t = setTimeout(close, 1400);
      return () => clearTimeout(t);
    }
  }, [state, close]);
}
