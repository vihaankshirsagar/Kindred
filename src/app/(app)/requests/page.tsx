import Link from "next/link";
import type { Metadata } from "next";
import { RequestCard } from "@/components/cards";
import { RequestFilters } from "@/components/request-filters";
import { EmptyState, LinkButton, PageHeader, TabLink } from "@/components/ui";
import { getCatalog, listRequests, requireViewer } from "@/lib/data";

export const metadata: Metadata = { title: "Requests" };

const list = (v: string | string[] | undefined) => (Array.isArray(v) ? v : v ? [v] : []);

export default async function RequestsPage({ searchParams }: PageProps<"/requests">) {
  const viewer = await requireViewer();
  const sp = await searchParams;
  const mine = sp.mine === "1";
  const q = typeof sp.q === "string" ? sp.q : "";
  const categories = list(sp.category).filter((c) => c !== "all");
  const formats = list(sp.format);
  const sort = typeof sp.sort === "string" ? sp.sort : "newest";

  const [requests, { skills }] = await Promise.all([
    listRequests(viewer.supabase, mine ? { requesterId: viewer.profile.id, status: "all" } : { q, categories, formats, sort }),
    getCatalog(viewer.supabase),
  ]);
  const skillNames = new Map(skills.map((s) => [s.slug, s.name]));
  const filtered = !!q || categories.length > 0 || formats.length > 0;

  return (
    <div>
      <PageHeader
        eyebrow="Requests"
        title={mine ? "Your requests" : "What people need help with"}
        description={mine ? "Everything you've asked for, including finished and cancelled requests." : "Open requests from people in your community. Offer on anything you know how to do and have time for."}
        actions={<LinkButton href="/requests/new" variant="accent">Ask for help</LinkButton>}
      />

      <nav aria-label="Which requests" className="relative mb-8 inline-flex gap-1 rounded-full glass p-1">
        <TabLink href="/requests" active={!mine}>
          Open requests
        </TabLink>
        <TabLink href="/requests?mine=1" active={mine}>
          Your requests
        </TabLink>
      </nav>

      <div className={mine ? "" : "grid grid-cols-1 gap-8 lg:grid-cols-[280px_minmax(0,1fr)]"}>
        {!mine ? <RequestFilters q={q} categories={categories} formats={formats} sort={sort} /> : null}
        <section aria-labelledby="results">
          <h2 id="results" className="mb-4 font-sans text-[14px] font-medium tracking-normal text-secondary" aria-live="polite">
            {requests.length} {requests.length === 1 ? "request" : "requests"}
            {filtered ? " match your filters" : ""}
          </h2>
          {requests.length === 0 ? (
            <EmptyState
              title={mine ? "You haven't asked for anything yet" : filtered ? "No requests match those filters" : "There are no open requests right now"}
              description={mine ? "When you need a hand, this is where to ask." : filtered ? "Try fewer filters or a different word." : "Check again soon, or list something you can offer so people can find you."}
              action={
                mine ? (
                  <Link href="/requests/new" className="link">
                    Ask for help
                  </Link>
                ) : filtered ? (
                  <Link href="/requests" className="link">
                    Clear filters
                  </Link>
                ) : (
                  <Link href="/offers/new" className="link">
                    Offer something
                  </Link>
                )
              }
            />
          ) : (
            <div className={mine ? "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" : "grid grid-cols-1 gap-4 md:grid-cols-2"}>
              {requests.map((r, i) => (
                <div key={r.id} className="reveal" style={{ "--d": `${Math.min(i, 8) * 40}ms` } as React.CSSProperties}>
                  <RequestCard request={r} skillNames={skillNames} />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
