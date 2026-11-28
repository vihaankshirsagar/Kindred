import type { Metadata } from "next";
import { OfferCard } from "@/components/cards";
import { ChipLink, EmptyState, LinkButton, PageHeader, TabLink, buttonClass } from "@/components/ui";
import { deleteOfferAction, toggleOfferAction } from "@/lib/actions";
import { listOffers, requireViewer } from "@/lib/data";
import { CATEGORIES, CATEGORY_LABELS } from "@/lib/constants";

export const metadata: Metadata = { title: "Offers" };

export default async function OffersPage({ searchParams }: PageProps<"/offers">) {
  const viewer = await requireViewer();
  const sp = await searchParams;
  const mine = sp.mine === "1";
  const category = typeof sp.category === "string" ? sp.category : "all";
  const offers = await listOffers(viewer.supabase, mine ? { helperId: viewer.profile.id } : { category });

  return (
    <div>
      <PageHeader
        eyebrow="Offers"
        title={mine ? "What you've offered" : "What people can help with"}
        description="An offer says what you're happy to do, how and when. People asking for help see your name as a suggestion when it fits."
        actions={<LinkButton href="/offers/new">+ Offer something</LinkButton>}
      />

      <div className="mb-8 space-y-4">
        <nav className="flex flex-wrap items-center gap-3" aria-label="Which offers">
          <div className="relative inline-flex gap-1 rounded-full glass p-1">
          <TabLink href="/offers" active={!mine}>
            Everyone&apos;s offers
          </TabLink>
          <TabLink href="/offers?mine=1" active={mine}>
            Your offers
          </TabLink>
          </div>
          <span className="ml-auto text-[14px] text-secondary">{offers.length} listed</span>
        </nav>
        {!mine ? (
          <div className="flex flex-wrap gap-2" aria-label="Filter by category">
            {["all", ...CATEGORIES].map((c) => (
              <ChipLink key={c} href={c === "all" ? "/offers" : `/offers?category=${c}`} active={category === c}>
                {c === "all" ? "All categories" : CATEGORY_LABELS[c as keyof typeof CATEGORY_LABELS]}
              </ChipLink>
            ))}
          </div>
        ) : null}
      </div>

      {offers.length === 0 ? (
        <EmptyState
          art="hands"
          artLabel="Two hands"
          title={mine ? "You haven't offered anything yet" : "No offers here yet"}
          description="An hour of maths, a spare bike pump, a CV read-through. Small offers get taken up most."
          action={<LinkButton href="/offers/new">Offer something</LinkButton>}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {offers.map((o) => (
            <OfferCard
              key={o.id}
              offer={o}
              actions={
                o.helper_id === viewer.profile.id ? (
                  <div className="flex gap-1.5">
                    <form action={toggleOfferAction}>
                      <input type="hidden" name="offer_id" value={o.id} />
                      <input type="hidden" name="active" value={o.active ? "false" : "true"} />
                      <button type="submit" className={buttonClass("secondary", "sm", "h-8 px-3 text-[13px]")}>
                        {o.active ? "Pause" : "Turn on"}
                      </button>
                    </form>
                    <form action={deleteOfferAction}>
                      <input type="hidden" name="offer_id" value={o.id} />
                      <button type="submit" className={buttonClass("danger", "sm", "h-8 px-3 text-[13px]")} aria-label={`Delete offer: ${o.title}`}>
                        Delete
                      </button>
                    </form>
                  </div>
                ) : null
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
