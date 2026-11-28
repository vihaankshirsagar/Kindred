import Image from "next/image";
import Link from "next/link";
import { CircleCheck } from "lucide-react";
import { ThemeToggle } from "@/components/theme";
import { Logo } from "@/components/ui";
import { PHOTOS } from "@/lib/photos";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  const photo = PHOTOS.friends;
  return (
    <div className="wallpaper grid min-h-screen grid-cols-1 lg:grid-cols-[1fr_1fr]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-on-fg">
        Skip to main content
      </a>
      <div className="flex min-h-screen flex-col px-4 sm:px-10">
        <header className="flex h-20 items-center justify-between">
          <Link href="/" aria-label="KINDRED home" className="rounded-lg">
            <Logo />
          </Link>
          <div className="flex items-center gap-1">
            <Link href="/guidelines" className="rounded-full px-3 py-2 text-[13.5px] font-medium text-secondary hover:bg-ink/5 hover:text-ink">
              Guidelines
            </Link>
            <ThemeToggle />
          </div>
        </header>
        <main id="main" className="flex flex-1 items-center py-8">
          <div className="glass reveal relative mx-auto w-full max-w-[440px] rounded-[28px] p-6 sm:p-9">{children}</div>
        </main>
        <p className="py-6 text-center text-[12px] text-faint">KINDRED is not an emergency service. In danger? Call 999, 911 or 112.</p>
      </div>

      <aside className="relative hidden p-3 lg:block">
        <div className="relative h-full overflow-hidden rounded-[32px]">
          <Image src={photo.src} alt={photo.alt} fill priority sizes="50vw" className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
          <div className="absolute inset-x-6 bottom-6 rounded-3xl border border-white/30 bg-white/15 p-7 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.5),0_20px_50px_-15px_rgb(0_0_0/0.5)] backdrop-blur-2xl backdrop-saturate-150">
            <p className="font-display text-[32px] leading-[1.08] font-semibold tracking-[-0.02em]">Ask for a hand. Lend one back.</p>
            <ul className="mt-5 space-y-2 text-[14px] text-white/85">
              {["Free to use", "Private chat until you agree a plan", "Contact details blocked automatically"].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <CircleCheck className="size-4 text-white/80" /> {t}
                </li>
              ))}
            </ul>
            <p className="mt-5 text-[11px] text-white/60">
              Photo:{" "}
              <a href={photo.page} target="_blank" rel="noreferrer" className="underline">
                {photo.by}
              </a>{" "}
              on Unsplash
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
