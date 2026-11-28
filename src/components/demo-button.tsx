"use client";

import { useFormStatus } from "react-dom";
import { Sparkles } from "lucide-react";
import { demoSignInAction } from "@/lib/actions";
import { cn } from "./ui";

function Btn({ label, className }: { label: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className}>
      <Sparkles aria-hidden className="size-4" />
      {pending ? "Opening the demo…" : label}
    </button>
  );
}

export function DemoButton({ label = "Try the demo account", className }: { label?: string; className?: string }) {
  return (
    <form action={demoSignInAction}>
      <Btn
        label={label}
        className={cn(
          "glass relative inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl px-5 text-[14.5px] font-medium transition-transform hover:-translate-y-px active:scale-[0.98] disabled:opacity-60",
          className,
        )}
      />
    </form>
  );
}
