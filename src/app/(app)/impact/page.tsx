import Link from "next/link";
import type { Metadata } from "next";
import { CircleCheck, Clock, HeartHandshake, Waves } from "lucide-react";
import { NumberTicker } from "@/components/number-ticker";
import { Alert, Bar, BtnArrow, LinkButton, PageHeader, SectionHeading, Stat, SummaryList } from "@/components/ui";
import { getCommunityImpact, getUserImpact, requireViewer } from "@/lib/data";
import { CATEGORY_LABELS, type Category } from "@/lib/constants";

export const metadata: Metadata = { title: "Impact" };

const hrs = (h: number) => <NumberTicker value={Number(h)} decimals={Number(h) % 1 ? 1 : 0} />;
const n = (v: number) => <NumberTicker value={v} />;
const panel = "rounded-[20px] border border-line bg-surface p-5 shadow-card sm:p-6";

export default async function ImpactPage() {
  const viewer = await requireViewer();
  const [mine, community] = await Promise.all([getUserImpact(viewer.supabase, viewer.profile.id), getCommunityImpact(viewer.supabase)]);
  const m = mine!;
  const cats = (Object.entries(community.by_category) as [Category, number][]).sort((a, b) => b[1] - a[1]);
  const maxCat = Math.max(1, ...cats.map(([, n]) => n));
  const maxWeek = Math.max(1, ...community.weekly.map((w) => w.count));

  return (
    <div className="space-y-16">
      <PageHeader
        eyebrow="Impact"
        title="What your help added up to"
        description="These numbers come from help that both people confirmed as done. Nothing is estimated."
      />

      <section>
        <SectionHeading>You</SectionHeading>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Stat label="People helped" value={n(m.people_helped)} icon={<HeartHandshake />} hint="Different people whose requests you finished." />
          <Stat label="Requests completed" value={n(m.requests_completed)} icon={<CircleCheck />} hint="Each one confirmed by the person you helped." />
          <Stat label="Hours given" value={hrs(m.hours_contributed)} icon={<Clock />} hint="The time you entered when you marked help as done." />
        </div>
        <SummaryList
          className="relative mt-4 max-w-2xl rounded-[20px] glass px-5 py-1"
          rows={[
            ["Times you offered to help", m.help_offered],
            ["Offers you have listed", m.active_offers],
            ["Different skills you used", m.skills_shared],
            ["Help you received", m.help_received],
            ["Chains of help you started", m.chains_started],
            ["Help that followed yours", m.ripple_reach],
          ]}
        />
        {m.help_received > 0 && !m.paid_forward ? (
          <div className="relative mt-6 overflow-hidden rounded-[24px] bg-gradient-accent p-6 text-white shadow-[0_20px_50px_-15px_rgb(var(--glow)/0.6)] sm:p-8">
            <span aria-hidden className="absolute -top-20 -right-20 size-64 rounded-full border-[30px] border-white/15" />
            <Waves aria-hidden className="size-6 text-white" />
            <h3 className="mt-4 text-[24px] font-semibold text-white">You&apos;ve been helped. Could you help someone now?</h3>
            <p className="mt-2 text-[15px] text-white/65">If you do, KINDRED links it to the help you got and your chain grows.</p>
            <LinkButton href="/requests" variant="secondary" className="mt-5 ring-0">
              Find someone to help <BtnArrow />
            </LinkButton>
          </div>
        ) : null}
      </section>

      <section>
        <SectionHeading>Everyone on KINDRED</SectionHeading>
        {community.demo_exchanges > 0 || community.demo_members > 0 ? (
          <div className="mb-8">
            <Alert tone="warning">
              Includes demo data: {community.demo_members} demo accounts and {community.demo_exchanges} finished exchanges created by the seed script. They
              aren&apos;t real people or real help.
            </Alert>
          </div>
        ) : null}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Stat label="Exchanges finished" value={n(community.completed_exchanges)} icon={<CircleCheck />} />
          <Stat label="People helped" value={n(community.people_helped)} icon={<HeartHandshake />} />
          <Stat label="Hours given" value={hrs(community.hours_contributed)} icon={<Clock />} />
        </div>
        <SummaryList
          className="relative mt-4 max-w-2xl rounded-[20px] glass px-5 py-1"
          rows={[
            ["People who have helped", community.active_helpers],
            ["Open requests", community.open_requests],
            ["Offers listed", community.active_offers],
            ["Chains of two or more", community.ripple_chains],
            ["Longest chain (people in a row)", community.longest_chain],
          ]}
        />
        <Link href="/ripple" className="group mt-4 inline-flex items-center gap-2 text-[14.5px] font-medium text-accent-ink">
          <Waves aria-hidden className="size-4" /> See the chains on the ripple map
          <span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span>
        </Link>

        <div className="mt-10 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className={panel}>
            <h3 className="mb-4 text-[17px] font-semibold">Finished exchanges by category</h3>
            {cats.length === 0 ? (
              <p>Nothing finished yet.</p>
            ) : (
              <table className="w-full text-[14px]">
                <tbody>
                  {cats.map(([c, n]) => (
                    <tr key={c}>
                      <th scope="row" className="w-[45%] py-2 pr-4 text-left font-normal text-secondary">
                        {CATEGORY_LABELS[c] ?? c}
                      </th>
                      <td className="py-2">
                        <Bar value={n} max={maxCat} label={CATEGORY_LABELS[c] ?? c} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <div className={panel}>
            <h3 className="mb-4 text-[17px] font-semibold">Finished exchanges per week</h3>
            {community.weekly.length === 0 ? (
              <p className="text-[14.5px] text-secondary">None in the last 12 weeks.</p>
            ) : (
              <ol className="flex h-52 items-end gap-2">
                {community.weekly.map((w, i) => {
                  const label = new Date(w.week).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
                  return (
                    <li key={w.week} className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2">
                      <span className="font-code text-[12px] text-secondary opacity-0 transition-opacity group-hover:opacity-100">{w.count}</span>
                      <span
                        className="w-full max-w-10 origin-bottom animate-[rise_700ms_var(--ease-out-quint)_both] rounded-t-lg rounded-b-sm bg-ink/80 transition-colors group-hover:bg-ink"
                        style={{ height: `${Math.max(4, (w.count / maxWeek) * 100)}%`, animationDelay: `${i * 50}ms` }}
                      />
                      <span className="truncate text-[11px] text-faint">{label}</span>
                      <span className="sr-only">
                        Week of {label}: {w.count}
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
