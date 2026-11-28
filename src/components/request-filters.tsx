"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useTransition } from "react";
import { Search } from "lucide-react";
import { categoryHue } from "./ui";
import { CATEGORIES, CATEGORY_LABELS, FORMATS, FORMAT_LABELS } from "@/lib/constants";

export function RequestFilters({ q, categories, formats, sort }: { q: string; categories: string[]; formats: string[]; sort: string }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const apply = () => {
    const fd = new FormData(formRef.current!);
    const params = new URLSearchParams();
    for (const [k, v] of fd.entries()) if (typeof v === "string" && v.trim()) params.append(k, v.trim());
    startTransition(() => router.replace(`/requests${params.size ? `?${params}` : ""}`, { scroll: false }));
  };
  const applySoon = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(apply, 350);
  };

  const pill =
    "flex cursor-pointer items-center gap-2 rounded-full bg-surface px-3 py-1.5 text-[13.5px] font-medium text-ink-2 ring-1 ring-line transition-all ring-inset select-none hover:ring-line-strong has-[:checked]:bg-accent-soft has-[:checked]:text-accent-ink has-[:checked]:ring-accent-mid has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent";

  return (
    <form
      ref={formRef}
      action="/requests"
      onSubmit={(e) => {
        e.preventDefault();
        apply();
      }}
      className="relative h-fit space-y-6 rounded-[20px] glass p-5 lg:sticky lg:top-24"
      aria-describedby="filter-status"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-[17px] font-semibold">Filter</h2>
        <Link href="/requests" className="text-[13.5px] font-medium text-secondary hover:text-ink">
          Clear all
        </Link>
      </div>

      <div className="relative">
        <label htmlFor="q" className="sr-only">
          Search requests
        </label>
        <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-faint" />
        <input id="q" name="q" type="search" defaultValue={q} onChange={applySoon} className="field-input pl-10!" placeholder="Search, e.g. CV" />
      </div>

      <fieldset>
        <legend className="mb-2.5 text-[13px] font-medium text-secondary">Category</legend>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => (
            <label key={c} className={pill}>
              <input type="checkbox" name="category" value={c} defaultChecked={categories.includes(c)} onChange={apply} className="sr-only" />
              <span aria-hidden className="size-2 rounded-[3px]" style={{ background: `hsl(${categoryHue(c)} 75% 55%)` }} />
              {CATEGORY_LABELS[c]}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2.5 text-[13px] font-medium text-secondary">How they want help</legend>
        <div className="flex flex-wrap gap-1.5">
          {FORMATS.map((f) => (
            <label key={f} className={pill}>
              <input type="checkbox" name="format" value={f} defaultChecked={formats.includes(f)} onChange={apply} className="sr-only" />
              {FORMAT_LABELS[f]}
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="sort" className="mb-2.5 block text-[13px] font-medium text-secondary">
          Sort by
        </label>
        <select id="sort" name="sort" defaultValue={sort} onChange={apply} className="field-input">
          <option value="newest">Newest first</option>
          <option value="soon">Needed soonest</option>
          <option value="oldest">Waiting longest</option>
        </select>
      </div>

      <noscript>
        <button type="submit" className="h-10 rounded-full bg-ink px-4 text-[14px] font-medium text-on-fg">
          Apply filters
        </button>
      </noscript>
      <p id="filter-status" aria-live="polite" className="flex h-4 items-center gap-2 text-[13px] text-secondary">
        {pending ? (
          <>
            <span aria-hidden className="size-3 animate-spin rounded-full border-2 border-line-strong border-t-accent" /> Updating results
          </>
        ) : null}
      </p>
    </form>
  );
}
