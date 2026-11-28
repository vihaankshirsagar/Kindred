"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { Cookie } from "lucide-react";

const KEY = "cookie-notice";
const EVENT = "cookie-notice-change";

const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
};
const read = () => {
  try {
    return localStorage.getItem(KEY) === "ok";
  } catch {
    return true;
  }
};

export function CookieNotice() {
  const dismissed = useSyncExternalStore(subscribe, read, () => true);
  if (dismissed) return null;
  const close = () => {
    try {
      localStorage.setItem(KEY, "ok");
    } catch {}
    window.dispatchEvent(new Event(EVENT));
  };
  return (
    <div
      role="region"
      aria-label="Cookie notice"
      className="glass fixed right-4 bottom-[5.75rem] left-4 z-50 flex animate-pop items-start gap-3 rounded-2xl p-4 shadow-pop sm:right-auto sm:max-w-sm md:bottom-4"
    >
      <Cookie aria-hidden className="mt-0.5 size-5 shrink-0 text-secondary" />
      <p className="text-[13.5px] leading-snug text-ink-2">
        KINDRED only uses an essential cookie to keep you signed in. No tracking or ads.{" "}
        <Link href="/privacy#cookies" className="font-medium text-ink underline underline-offset-4">
          Details
        </Link>
      </p>
      <button type="button" onClick={close} className="btn-3d shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-medium">
        OK
      </button>
    </div>
  );
}
