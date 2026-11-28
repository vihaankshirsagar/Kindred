import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { OfferCard } from "@/components/cards";
import { BlockDialog, ReportDialog } from "@/components/exchange";
import { ProfileHeaderPreview } from "@/components/profile-look";
import { DemoBadge, EmptyState, LinkButton, SectionHeading, SummaryList } from "@/components/ui";
import { getCatalog, getUserImpact, getUserSkills, listOffers, requireViewer } from "@/lib/data";
import {
  AVAILABILITY_LABELS,
  CATEGORY_LABELS,
  FORMAT_LABELS,
  INTENT_LABELS,
  type Availability,
  type Category,
  type Format,
  type Intent,
} from "@/lib/constants";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage({ params }: PageProps<"/profile/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const viewer = await requireViewer();
  const sb = viewer.supabase;
  const { data: p } = await sb.from("profiles").select("*").eq("id", id).maybeSingle();
  if (!p) notFound();
  const isMe = p.id === viewer.profile.id;

  const [skills, offers, impact, { groups }] = await Promise.all([
    getUserSkills(sb, p.id),
    listOffers(sb, { helperId: p.id }),
    getUserImpact(sb, p.id),
    getCatalog(sb),
  ]);
  const group = groups.find((g) => g.id === p.community_group_id);
  const visibleOffers = offers.filter((o) => isMe || (o.active && o.moderation_status === "visible"));
  const since = new Date(p.created_at).toLocaleDateString("en-GB", { month: "long", year: "numeric" });

  return (
    <div>
      <h1 className="sr-only">{p.display_name}</h1>
      <ProfileHeaderPreview name={p.display_name} pronouns={p.pronouns} headline={p.headline} banner={p.banner} hue={p.avatar_hue} avatarPath={p.avatar_path}>
        <div className="flex flex-wrap items-center gap-2">
          {p.is_demo ? <DemoBadge /> : null}
          {isMe ? (
            <LinkButton href="/settings" variant="secondary" size="sm" className="rounded-full">
              Edit profile
            </LinkButton>
          ) : null}
        </div>
      </ProfileHeaderPreview>
      {p.bio ? <p className="mt-6 max-w-[42rem] text-[16.5px] leading-relaxed whitespace-pre-line text-ink-2">{p.bio}</p> : null}

      <div className="mt-10 grid grid-cols-1 gap-12 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="space-y-12">
          <SummaryList
            rows={[
              ["Here to", INTENT_LABELS[p.intent as Intent]],
              ["Group", group ? group.name : "None"],
              ["Usually free", p.availability.length ? (p.availability as Availability[]).map((a) => AVAILABILITY_LABELS[a]).join(", ") : "Not given"],
              ["Can help", p.formats.length ? (p.formats as Format[]).map((f) => FORMAT_LABELS[f]).join(", ") : "Not given"],
              ["Interested in", p.interests.length ? p.interests.map((i) => CATEGORY_LABELS[i as Category] ?? i).join(", ") : "Not given"],
              ["Member since", since],
              ["Profile", p.visibility === "private" ? "Private: only people they're matched with can see it" : "Visible to members"],
            ]}
          />

          <section>
            <SectionHeading>Skills</SectionHeading>
            {skills.length === 0 ? <p>No skills listed yet.</p> : <ul className="list-disc space-y-1 pl-6">{skills.map((s) => <li key={s.id}>{s.name}</li>)}</ul>}
          </section>

          <section>
            <SectionHeading>Offers</SectionHeading>
            {visibleOffers.length === 0 ? (
              <EmptyState
                title="No offers listed"
                description={isMe ? "List one and you'll be suggested when a request fits it." : undefined}
                action={isMe ? <Link href="/offers/new" className="link">Offer something</Link> : undefined}
              />
            ) : (
              <div>
                {visibleOffers.map((o) => (
                  <OfferCard key={o.id} offer={o} />
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-8">
          <section>
            <SectionHeading as="h3">Record</SectionHeading>
            {impact ? (
              <SummaryList
                rows={[
                  ["People helped", impact.people_helped],
                  ["Requests completed", impact.requests_completed],
                  ["Hours given", Number(impact.hours_contributed).toLocaleString(undefined, { maximumFractionDigits: 1 })],
                  ["Help that followed", impact.ripple_reach],
                ]}
              />
            ) : (
              <p className="text-[16px]">{p.display_name} keeps their record private.</p>
            )}
          </section>
          <p className="text-[16px] text-secondary">KINDRED never shows email addresses, phone numbers or where anyone lives.</p>
          {isMe ? (
            <LinkButton href="/settings" variant="secondary">
              Edit your profile
            </LinkButton>
          ) : (
            <div className="flex flex-col items-start gap-2 text-[16px]">
              <ReportDialog targetType="user" targetId={p.id} label="Report this person" />
              <BlockDialog userId={p.id} name={p.display_name} />
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
