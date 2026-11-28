import Link from "next/link";
import type { ReactNode } from "react";
import { PublicFooter, PublicHeader } from "./ui";

export type LegalSection = { id: string; title: string; body: ReactNode };

export function LegalPage({ title, intro, updated, sections, other }: { title: string; intro: ReactNode; updated: string; sections: LegalSection[]; other: { href: string; label: string } }) {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader />
      <main id="main" className="mx-auto w-full max-w-[1020px] flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <div className="grid gap-10 lg:grid-cols-[220px_minmax(0,1fr)]">
          <nav aria-label="On this page" className="hidden lg:block">
            <div className="sticky top-28">
              <p className="text-[13px] font-medium text-faint">On this page</p>
              <ol className="mt-3 space-y-2 text-[14px]">
                {sections.map((s, i) => (
                  <li key={s.id}>
                    <a href={`#${s.id}`} className="text-secondary transition-colors hover:text-ink">
                      {i + 1}. {s.title}
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          </nav>
          <article className="max-w-[44rem]">
            <span className="block text-[14px] font-medium text-accent-ink">KINDRED</span>
            <h1 className="mt-1 text-[34px] sm:text-[44px]">{title}</h1>
            <p className="mt-2 text-[14px] text-faint">Last updated {updated}</p>
            <div className="mt-5 text-[17px] text-secondary">{intro}</div>
            <div className="mt-10 space-y-10">
              {sections.map((s, i) => (
                <section key={s.id} id={s.id} className="scroll-mt-28">
                  <h2 className="text-[21px] font-semibold">
                    {i + 1}. {s.title}
                  </h2>
                  <div className="mt-3 space-y-3 text-[15.5px] leading-relaxed text-ink-2 [&_a]:font-medium [&_a]:text-accent-ink [&_a]:underline [&_a]:underline-offset-4 [&_li]:mt-1.5 [&_ul]:list-disc [&_ul]:pl-5">
                    {s.body}
                  </div>
                </section>
              ))}
            </div>
            <p className="mt-14 border-t border-line pt-6 text-[14px] text-secondary">
              See also:{" "}
              <Link href={other.href} className="font-medium text-accent-ink underline underline-offset-4">
                {other.label}
              </Link>{" "}
              ·{" "}
              <Link href="/guidelines" className="font-medium text-accent-ink underline underline-offset-4">
                Community guidelines
              </Link>
            </p>
          </article>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
