import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, ArrowUpRight, CircleCheck, Clock, HandHelping, HeartHandshake, Plus, Waves } from "lucide-react";
import { RequestCard } from "@/components/cards";
import { NumberTicker } from "@/components/number-ticker";
import { AnimatedList } from "@/components/animated-list";
import { Fragment } from "react";
import { Alert, Avatar, EmptyState, Stat, StatusBadge, cn, timeAgo } from "@/components/ui";
import {
  activeCommitments,
  getCommunityImpact,
  getUserImpact,
  listRequests,
  opportunitiesFor,
  pendingInvitations,
  recentConnections,
  recommendHelpers,
  requireViewer,
} from "@/lib/data";
import { CATEGORY_LABELS, type Category } from "@/lib/constants";

export const metadata: Metadata = { title: "Your dashboard" };

const d = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

function Panel({ title, action, children, className }: { title: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-[20px] border border-line bg-surface p-5 shadow-card", className)}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-[16px] font-semibold tracking-[-0.01em]">{title}</h2>
        {action ? <div className="text-[13.5px] font-medium">{action}</div> : null}
      </div>
      {children}
    </section>
  );
}

const more = (href: string, label: string) => (
  <Link href={href} className="group inline-flex items-center gap-1 text-secondary hover:text-ink">
    {label} <ArrowRight aria-hidden className="size-3.5 transition-transform group-hover:translate-x-0.5" />
  </Link>
);

export default async function DashboardPage() {
  const viewer = await requireViewer();
  const sb = viewer.supabase;
  const me = viewer.profile;

  const [impact, commitments, invitations, myRequests, opportunities, activity, community] = await Promise.all([
    getUserImpact(sb, me.id),
    activeCommitments(sb, me.id),
    pendingInvitations(sb, me.id),
    listRequests(sb, { requesterId: me.id, status: "all", limit: 20 }),
    opportunitiesFor(sb, viewer, 4),
    recentConnections(sb, 6),
    getCommunityImpact(sb),
  ]);

  const latestOpen = myRequests.find((r) => ["open", "matched"].includes(r.status));
  const recommended = latestOpen ? await recommendHelpers(sb, latestOpen, [], 3) : [];
  const invites = invitations.filter((m) => m.status === "invited");
  const needsYou = invites.length + commitments.length;
  const hours = Number(impact?.hours_contributed ?? 0);

  return (
    <div className="space-y-8">
      {me.is_demo ? (
        <Alert tone="info" title="You're exploring a demo account">
          Everything here is demo data, so try anything: post a request with the help desk, offer help on a request, open the ripple map or edit
          the profile in Settings. Other demo members are labelled &ldquo;Demo data&rdquo;.
        </Alert>
      ) : null}

      <header className="grid grid-cols-1 items-end gap-6 lg:grid-cols-[1fr_auto]">
        <div className="reveal">
          <p className="text-[14px] font-medium text-secondary">Welcome back, {me.display_name}</p>
          <h1 className="mt-2 text-[36px] sm:text-[48px]">
            {needsYou > 0 ? (
              <>
                {needsYou} thing{needsYou === 1 ? "" : "s"} need{needsYou === 1 ? "s" : ""} you
              </>
            ) : (
              "All caught up"
            )}
          </h1>
        </div>
        <div className="reveal grid grid-cols-2 gap-3 sm:w-[440px]" style={d(80)}>
          <Link href="/requests/new" className="group relative overflow-hidden rounded-[20px] bg-ink p-4 text-on-fg shadow-lift transition-transform hover:-translate-y-0.5">
            <span aria-hidden className="absolute -right-6 -bottom-6 size-24 rounded-full border-[14px] border-on-fg/10 transition-transform duration-500 group-hover:scale-125" />
            <Plus aria-hidden className="size-5" />
            <p className="mt-6 text-[15.5px] font-semibold">Ask for help</p>
            <p className="text-[13px] opacity-70">Post what you need</p>
          </Link>
          <Link href="/offers/new" className="group relative overflow-hidden rounded-[20px] glass p-4 transition-all hover:-translate-y-0.5">
            <HandHelping aria-hidden className="size-5 text-accent-ink" />
            <p className="mt-6 text-[15.5px] font-semibold">Offer help</p>
            <p className="text-[13px] text-secondary">Share what you know</p>
            <ArrowUpRight aria-hidden className="absolute top-4 right-4 size-4 text-faint transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink" />
          </Link>
        </div>
      </header>

      <section aria-label="Your numbers" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "People helped", v: impact?.people_helped ?? 0, icon: <HeartHandshake /> },
          { label: "Requests completed", v: impact?.requests_completed ?? 0, icon: <CircleCheck /> },
          { label: "Hours given", v: hours, dec: hours % 1 ? 1 : 0, icon: <Clock /> },
          { label: "Help that followed yours", v: impact?.ripple_reach ?? 0, icon: <Waves /> },
        ].map((s, i) => (
          <div key={s.label} className="reveal" style={d(120 + i * 50)}>
            <Stat label={s.label} value={<NumberTicker value={s.v} decimals={s.dec ?? 0} />} icon={s.icon} />
          </div>
        ))}
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-6">
          <Panel title="Things that need you">
            {needsYou === 0 ? (
              <p className="rounded-2xl bg-canvas px-4 py-5 text-[14.5px] text-secondary">
                Nothing right now. Requests you&apos;ve agreed to help with, and invitations, will show up here.
              </p>
            ) : (
              <ul className="-mx-2">
                {invites.map((m) => (
                  <TodoRow key={m.id} href={`/requests/${m.request?.id}`} title={m.request?.title ?? "A request"} note="You've been invited to help. Say yes or no." tone="accent" tag="Invitation" />
                ))}
                {commitments.map((c) => {
                  const helping = c.helper_id === me.id;
                  const other = (helping ? c.requester : c.helper)?.display_name ?? "a member";
                  const state =
                    c.status === "awaiting_confirmation"
                      ? helping
                        ? `Waiting for ${other} to confirm it's done.`
                        : `${other} says it's done. Please confirm.`
                      : c.status === "in_progress"
                        ? helping
                          ? `You're helping ${other}.`
                          : `${other} is helping you.`
                        : helping
                          ? `${other} accepted your offer. Agree a time.`
                          : `You accepted ${other}. Agree a time.`;
                  return (
                    <TodoRow
                      key={c.id}
                      href={`/requests/${c.request?.id}`}
                      title={c.request?.title ?? "A request"}
                      note={state}
                      tone={c.status === "awaiting_confirmation" && !helping ? "spark" : "neutral"}
                      tag={helping ? "You're helping" : "Helping you"}
                    />
                  );
                })}
              </ul>
            )}
          </Panel>

          <section>
            <div className="mb-4 flex items-end justify-between gap-3">
              <div>
                <h2 className="text-[22px] font-semibold">Requests you could help with</h2>
                <p className="mt-1 text-[14px] text-secondary">Picked using your skills, free time and group.</p>
              </div>
              <div className="text-[13.5px] font-medium">{more("/requests", "All requests")}</div>
            </div>
            {opportunities.length === 0 ? (
              <EmptyState
                title="Nothing matches your skills yet"
                description="Add skills to your profile and we'll show requests that fit them."
                action={
                  <Link href="/settings" className="link">
                    Add skills
                  </Link>
                }
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {opportunities.map((o, i) => (
                  <div key={o.requestId} className="reveal" style={d(200 + i * 60)}>
                    <RequestCard request={o.request} score={o.score} reasons={o.reasons} compact />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <Panel title="Your requests" action={more("/requests?mine=1", "All")}>
            {myRequests.length === 0 ? (
              <p className="text-[14.5px] text-secondary">
                You haven&apos;t asked for anything yet.{" "}
                <Link href="/requests/new" className="link">
                  Ask now
                </Link>
              </p>
            ) : (
              <ul className="-mx-2">
                {myRequests.slice(0, 5).map((r) => (
                  <li key={r.id}>
                    <Link href={`/requests/${r.id}`} className="flex items-center justify-between gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-canvas">
                      <span className="min-w-0 truncate text-[14.5px] font-medium">{r.title}</span>
                      <StatusBadge status={r.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          {latestOpen && recommended.length ? (
            <Panel title="People who could help" action={more(`/requests/${latestOpen.id}`, "Invite")}>
              <p className="-mt-1 mb-3 truncate text-[13px] text-secondary">With &ldquo;{latestOpen.title}&rdquo;</p>
              <ul className="space-y-1">
                {recommended.map((m) => (
                  <li key={m.helperId}>
                    <Link href={`/profile/${m.helperId}`} className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-canvas">
                      <Avatar name={m.displayName} hue={[...m.helperId].reduce((a, c) => a + c.charCodeAt(0), 0) % 360} size={34} />
                      <span className="min-w-0">
                        <span className="block text-[14.5px] font-medium">{m.displayName}</span>
                        <span className="block truncate text-[12.5px] text-secondary">{m.reasons[0] ?? "Related experience"}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}

          <Panel title="Recent help on KINDRED">
            {activity.length === 0 ? (
              <p className="text-[14.5px] text-secondary">No finished help yet.</p>
            ) : (
              <AnimatedList className="relative space-y-4 before:absolute before:top-2 before:bottom-2 before:left-[13px] before:w-px before:bg-line" itemClassName="relative flex gap-3" stagger={0.08}>
                {activity.map((a) => (
                  <Fragment key={a.id}>
                    <span className={cn("relative z-10 mt-0.5 flex size-[27px] shrink-0 items-center justify-center rounded-full ring-4 ring-bg", a.parent_id ? "bg-ink text-on-fg" : "bg-ink/[0.06] text-ink-2")}>
                      {a.parent_id ? <Waves aria-hidden className="size-3.5" /> : <HeartHandshake aria-hidden className="size-3.5" />}
                    </span>
                    <div className="min-w-0 text-[14px]">
                      <p>
                        <span className="font-medium">{a.helper?.id === me.id ? "You" : (a.helper?.display_name ?? "A member")}</span> helped{" "}
                        <span className="font-medium">{a.recipient?.id === me.id ? "you" : (a.recipient?.display_name ?? "a member")}</span>
                        {a.category ? ` with ${CATEGORY_LABELS[a.category as Category].toLowerCase()}` : ""}
                      </p>
                      <p className="text-[12.5px] text-secondary">
                        {timeAgo(a.created_at)}
                        {a.parent_id ? " · passed on" : ""}
                        {a.helper?.is_demo || a.recipient?.is_demo ? " · demo data" : ""}
                      </p>
                    </div>
                  </Fragment>
                ))}
              </AnimatedList>
            )}
            <p className="mt-5 rounded-xl bg-canvas px-3 py-2.5 text-[13px] text-secondary">
              {community.open_requests} open requests and {community.people_helped} people helped so far
              {community.demo_exchanges > 0 ? `, including ${community.demo_exchanges} demo exchanges` : ""}.
            </p>
          </Panel>
        </aside>
      </div>
    </div>
  );
}

function TodoRow({ href, title, note, tag, tone }: { href: string; title: string; note: string; tag: string; tone: "accent" | "spark" | "neutral" }) {
  return (
    <li>
      <Link href={href} className="group flex items-center gap-3 rounded-2xl px-2 py-3 transition-colors hover:bg-canvas">
        <span className={cn("size-2.5 shrink-0 rounded-full", tone === "accent" ? "bg-accent" : tone === "spark" ? "animate-pulse bg-spark" : "bg-line-strong")} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-medium group-hover:text-accent-ink">{title}</span>
          <span className="block text-[13.5px] text-secondary">{note}</span>
        </span>
        <span className="hidden shrink-0 rounded-full bg-canvas px-2.5 py-1 text-[12px] font-medium text-secondary ring-1 ring-line sm:inline">{tag}</span>
        <ArrowRight aria-hidden className="size-4 shrink-0 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-ink" />
      </Link>
    </li>
  );
}
