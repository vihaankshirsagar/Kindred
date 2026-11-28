import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BackLink, CategoryBadge, StepList, SummaryList } from "@/components/ui";
import { refCode } from "@/components/cards";
import {
  Alert,
  Avatar,
  Badge,
  Card,
  CardHeader,
  DemoBadge,
  EmptyState,
  LinkButton,
  NotEmergencyNotice,
  PersonChip,
  StatusBadge,
  timeAgo,
} from "@/components/ui";
import { AvatarCircles } from "@/components/avatar-circles";
import { ActionButton } from "@/components/forms";
import { BlockDialog, CompleteForm, FeedbackForm, OfferHelpForm, ReportDialog } from "@/components/exchange";
import { MessageThread } from "@/components/messages";
import {
  acceptMatchAction,
  cancelRequestAction,
  confirmCompletionAction,
  declineMatchAction,
  inviteHelperAction,
  reopenInteractionAction,
  respondInvitationAction,
  startInteractionAction,
  withdrawMatchAction,
} from "@/lib/actions";
import { getCatalog, getRequestDetail, listOffers, recommendHelpers, requireViewer } from "@/lib/data";
import {
  AVAILABILITY_LABELS,
  FORMAT_LABELS,
  URGENCY_LABELS,
  type Availability,
  type Format,
  type Urgency,
} from "@/lib/constants";
import { MATCH_WEIGHTS, type MatchComponent } from "@/lib/matching";

export const metadata: Metadata = { title: "Request" };

const STEPS = [
  { key: "open", label: "Open" },
  { key: "matched", label: "Matched" },
  { key: "accepted", label: "Accepted" },
  { key: "in_progress", label: "In progress" },
  { key: "completed", label: "Completed" },
];

const COMPONENT_LABELS: Record<MatchComponent, string> = {
  skills: "Skills",
  category: "Category",
  availability: "Availability",
  format: "Format",
  community: "Community",
};

export default async function RequestDetailPage({ params }: PageProps<"/requests/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const viewer = await requireViewer();
  const sb = viewer.supabase;
  const detail = await getRequestDetail(sb, id);
  if (!detail) notFound();
  const { request: r, matches, interaction, feedback } = detail;
  const me = viewer.profile.id;
  const isOwner = r.requester_id === me;
  const myMatch = matches.find((m) => m.helper_id === me) ?? null;
  const isHelper = interaction?.helper_id === me;
  const isParticipant = isOwner || isHelper;
  const open = r.status === "open" || r.status === "matched";
  const fields = { request_id: r.id };

  const [{ skills }, recommended, myOffers] = await Promise.all([
    getCatalog(sb),
    isOwner && open && r.moderation_status === "visible" ? recommendHelpers(sb, r, matches.map((m) => m.helper_id), 6) : Promise.resolve([]),
    !isOwner && open ? listOffers(sb, { helperId: me }) : Promise.resolve([]),
  ]);
  const skillName = new Map(skills.map((s) => [s.slug, s.name]));
  const offered = matches.filter((m) => m.status === "offered");
  const invited = matches.filter((m) => m.status === "invited");
  const acceptedMatch = matches.find((m) => m.status === "accepted");
  const helperPerson = acceptedMatch?.helper ?? null;
  const myFeedback = feedback.find((f) => f.author_id === me);
  const theirFeedback = feedback.find((f) => f.recipient_id === me);
  const stepIndex = STEPS.findIndex((s) => s.key === r.status);

  return (
    <div>
      <BackLink href={isOwner ? "/requests?mine=1" : "/requests"}>Back to requests</BackLink>

      {r.moderation_status !== "visible" ? (
        <Alert tone="warning" className="mb-8" title={r.moderation_status === "flagged" ? "Hidden while a moderator reviews it" : "Removed by a moderator"}>
          {r.moderation_status === "flagged"
            ? "Several people reported this request, so other members can't see it until a moderator has looked at it."
            : "This request broke the community guidelines, so other members can no longer see it."}
        </Alert>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-6">
          <article className="relative reveal rounded-[24px] glass p-6 sm:p-8">
            <CategoryBadge category={r.category} />
            <h1 className="mt-3 text-[30px] sm:text-[40px]">{r.title}</h1>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <StatusBadge status={r.status} />
              {r.urgency === "high" ? <Badge tone="rose">Needed soon</Badge> : null}
              <PersonChip person={r.requester} href suffix={<span className="text-secondary">asked {timeAgo(r.created_at)}</span>} />
            </div>
            <p className="mt-5 max-w-[42rem] text-[17px] leading-relaxed whitespace-pre-line text-ink-2">{r.description}</p>

            <SummaryList
              className="mt-6 rounded-2xl bg-canvas px-4 py-1"
              rows={[
                ["Skills needed", r.skills_needed.length ? r.skills_needed.map((s) => skillName.get(s) ?? s).join(", ") : "Not given"],
                ["How", (r.formats as Format[]).map((f) => FORMAT_LABELS[f]).join(", ")],
                ["When", (r.availability as Availability[]).map((a) => AVAILABILITY_LABELS[a]).join(", ")],
                ["How soon", URGENCY_LABELS[r.urgency as Urgency]],
                ...(r.group ? [["Group", r.group.name] as [string, string]] : []),
                ...(r.tags.length ? [["Tags", r.tags.join(", ")] as [string, string]] : []),
                ["Reference", <span key="ref" className="font-code">{refCode("REQ", r.id)}</span>],
              ]}
            />
            {r.ai_assisted ? <p className="mt-3 text-[13.5px] text-secondary">Drafted with the help desk, then checked and posted by {r.requester?.display_name ?? "the person"}.</p> : null}

            {!isOwner ? (
              <div className="mt-6 flex flex-wrap gap-4 border-t border-line pt-5 text-[14px]">
                <ReportDialog targetType="request" targetId={r.id} label="Report this request" />
                {r.requester ? <BlockDialog userId={r.requester_id} name={r.requester.display_name} /> : null}
              </div>
            ) : null}
          </article>

          <section aria-labelledby="progress-h" className="relative rounded-[24px] glass p-6">
            <h2 id="progress-h" className="mb-5 text-[17px] font-semibold">Progress</h2>
            {r.status === "cancelled" ? (
              <p>This request was cancelled.</p>
            ) : (
              <StepList steps={STEPS.map((s) => s.label)} current={Math.max(0, stepIndex)} done={r.status === "completed"} />
            )}
          </section>

          {isOwner && open ? (
            <>
              <Card>
                <CardHeader
                  title={`Offers of help (${offered.length})`}
                  description="Accept one person. Others will be thanked automatically."
                  action={
                    <AvatarCircles
                      size={30}
                      label={`${offered.length} ${offered.length === 1 ? "person has" : "people have"} offered`}
                      people={offered.map((m) => ({ name: m.helper?.display_name ?? "Member", hue: m.helper?.avatar_hue, src: m.helper?.avatar_path }))}
                    />
                  }
                />
                <div className="space-y-3 px-5 pb-5">
                  {offered.length === 0 ? (
                    <EmptyState className="py-8" title="No offers yet" description="Invite a recommended helper below to get things moving." />
                  ) : (
                    offered.map((m) => (
                      <div key={m.id} className="rounded-2xl border border-line bg-canvas/60 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <PersonChip person={m.helper} href suffix={<span className="text-xs text-muted">· {timeAgo(m.created_at)}</span>} />
                          <div className="flex gap-2">
                            <ActionButton action={acceptMatchAction} fields={{ ...fields, match_id: m.id }} size="sm">
                              Accept
                            </ActionButton>
                            <ActionButton action={declineMatchAction} fields={{ ...fields, match_id: m.id }} size="sm" variant="outline">
                              Decline
                            </ActionButton>
                          </div>
                        </div>
                        {m.message ? <p className="mt-3 rounded-xl bg-surface px-3.5 py-2.5 text-[14.5px] text-ink-2 ring-1 ring-line">“{m.message}”</p> : null}
                      </div>
                    ))
                  )}
                  {invited.length ? (
                    <p className="flex items-center gap-2.5 text-[13px] text-secondary">
                      <AvatarCircles size={24} people={invited.map((m) => ({ name: m.helper?.display_name ?? "Member", hue: m.helper?.avatar_hue, src: m.helper?.avatar_path }))} />
                      <span>Invited and waiting to hear back: {invited.map((m) => m.helper?.display_name ?? "a member").join(", ")}</span>
                    </p>
                  ) : null}
                </div>
              </Card>

              <Card>
                <CardHeader
                  title="Recommended helpers"
                  description="Ordered by how well their skills, time and way of helping fit this request. It's a fit score, not a rating of anyone."
                  action={
                    <AvatarCircles
                      size={30}
                      label={`${recommended.length} suggested helpers`}
                      people={recommended.map((m) => ({ name: m.displayName, hue: [...m.helperId].reduce((a, c) => a + c.charCodeAt(0), 0) % 360 }))}
                    />
                  }
                />
                <div className="space-y-3 px-5 pb-5">
                  {recommended.length === 0 ? (
                    <EmptyState className="py-8" title="No strong matches yet" description="Your request is still visible to everyone in the community feed." />
                  ) : (
                    recommended.map((m) => (
                      <div key={m.helperId} className="rounded-2xl border border-line bg-canvas/60 p-4 transition-colors hover:border-line-strong">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <Avatar name={m.displayName} hue={[...m.helperId].reduce((a, c) => a + c.charCodeAt(0), 0) % 360} size={38} />
                            <div>
                              <Link href={`/profile/${m.helperId}`} className="text-[15px] font-semibold hover:text-accent-ink">
                                {m.displayName}
                              </Link>
                              <p className="text-xs text-muted">{m.reasons[0] ?? "Related experience"}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="flex items-center gap-2 rounded-full bg-accent-soft px-3 py-1 text-[12.5px] font-medium text-accent-ink" title="Fit score out of 100">
                              <span className="h-1.5 w-12 overflow-hidden rounded-full bg-surface"><span className="block h-full rounded-full bg-accent" style={{ width: `${m.score}%` }} /></span>
                              <span className="font-code tabular-nums">{m.score}</span> fit
                            </span>
                            <ActionButton action={inviteHelperAction} fields={{ ...fields, helper_id: m.helperId }} size="sm" variant="secondary" pendingLabel="Inviting…">
                              Invite
                            </ActionButton>
                          </div>
                        </div>
                        <details className="group mt-3">
                          <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-[13.5px] font-medium text-accent-ink [&::-webkit-details-marker]:hidden">
                            Why we suggested {m.displayName} <span aria-hidden className="transition-transform group-open:rotate-90">›</span>
                          </summary>
                          <div className="mt-3 animate-rise rounded-xl bg-surface p-4 ring-1 ring-line">
                            <ul className="list-disc space-y-1 pl-5 text-[14px]">
                              {m.reasons.map((reason) => (
                                <li key={reason}>{reason}</li>
                              ))}
                            </ul>
                            <table className="mt-3 w-full max-w-md text-[14px]">
                              <caption className="mb-1 text-left font-semibold">How the fit score adds up</caption>
                              <tbody>
                                {(Object.keys(MATCH_WEIGHTS) as MatchComponent[]).map((k) => (
                                  <tr key={k} className="border-b border-line last:border-0">
                                    <th scope="row" className="py-1 pr-4 text-left font-normal">{COMPONENT_LABELS[k]}</th>
                                    <td className="py-1 text-right tabular-nums">{m.breakdown[k]} of {MATCH_WEIGHTS[k]}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                            <p className="mt-2 text-[13px] text-secondary">The score is about this request only. It isn&apos;t a rating of the person.</p>
                          </div>
                        </details>
                      </div>
                    ))
                  )}
                </div>
              </Card>
            </>
          ) : null}

          {interaction && isParticipant && interaction.status !== "cancelled" ? (
            <MessageThread interactionId={interaction.id} requestId={r.id} viewerId={me} readOnly={interaction.status === "completed"} />
          ) : null}
        </div>

        <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <Card className="p-5">
            {isOwner ? (
              <OwnerPanel />
            ) : myMatch ? (
              <HelperPanel />
            ) : open && r.moderation_status === "visible" ? (
              <>
                <p className="font-display text-[19px] font-semibold tracking-[-0.02em]">Can you help?</p>
                <p className="mt-1 mb-4 text-sm text-muted">Offer if you have the skills and the time. {r.requester?.display_name ?? "They"} will choose who to accept.</p>
                <OfferHelpForm requestId={r.id} offers={myOffers.filter((o) => o.active).map((o) => ({ id: o.id, title: o.title }))} />
              </>
            ) : (
              <p className="text-sm text-muted">
                {r.status === "completed" ? "This request has been completed. Thank you, community." : r.status === "cancelled" ? "This request was cancelled." : "This request already has a helper."}
              </p>
            )}
          </Card>
          {r.formats.includes("in_person") ? (
            <Alert tone="warning" title="Meeting in person?">
              Only meet in public places. Never share your home address. If you&apos;re under 18, tell a parent or guardian first.
            </Alert>
          ) : null}
          <NotEmergencyNotice />
        </div>
      </div>
    </div>
  );

  function OwnerPanel() {
    if (open) {
      return (
        <>
          <p className="font-display text-[19px] font-semibold tracking-[-0.02em]">Your request is open</p>
          <p className="mt-1 text-sm text-muted">
            {offered.length ? `${offered.length} ${offered.length === 1 ? "person has" : "people have"} offered to help.` : "Waiting for offers. Inviting someone often helps."}
          </p>
          <div className="mt-4">
            <ActionButton action={cancelRequestAction} fields={fields} variant="danger" size="sm" hold confirm="Anyone who offered will be notified.">
              Cancel request
            </ActionButton>
          </div>
        </>
      );
    }
    if (interaction && helperPerson && ["accepted", "in_progress", "awaiting_confirmation"].includes(interaction.status)) {
      return (
        <div className="space-y-4">
          <p className="font-display text-[19px] font-semibold tracking-[-0.02em]">Helping you</p>
          <PersonChip person={helperPerson} href />
          {interaction.status === "accepted" ? (
            <>
              <p className="text-sm text-muted">Agree on a time in the thread, then mark it as started.</p>
              <ActionButton action={startInteractionAction} fields={{ ...fields, interaction_id: interaction.id }} size="sm">
                Mark as started
              </ActionButton>
            </>
          ) : interaction.status === "in_progress" ? (
            <p className="text-sm text-muted">In progress. {helperPerson.display_name} will mark it as done when finished.</p>
          ) : (
            <>
              <Alert tone="info" title={`${helperPerson.display_name} marked this as done`}>
                Did you get the help you needed? Confirming adds this to the Kindness Ripple.
              </Alert>
              <div className="flex flex-wrap gap-2">
                <ActionButton action={confirmCompletionAction} fields={{ ...fields, interaction_id: interaction.id }} pendingLabel="Confirming…" hold>
                  Confirm completion
                </ActionButton>
                <ActionButton action={reopenInteractionAction} fields={{ ...fields, interaction_id: interaction.id }} variant="outline">
                  Not finished yet
                </ActionButton>
              </div>
            </>
          )}
          {interaction.status !== "awaiting_confirmation" ? (
            <ActionButton action={cancelRequestAction} fields={fields} variant="danger" size="sm" hold confirm="Your helper will be notified.">
              Cancel request
            </ActionButton>
          ) : null}
        </div>
      );
    }
    if (r.status === "completed" && interaction) {
      return (
        <div className="space-y-4">
          <p className="font-display text-[19px] font-semibold tracking-[-0.02em]">Done. Thanks for asking.</p>
          {theirFeedback ? <p className="text-sm text-muted">{helperPerson?.display_name} left you a note: “{theirFeedback.comment || "Thank you!"}”</p> : null}
          {!myFeedback ? <FeedbackForm requestId={r.id} interactionId={interaction.id} otherName={helperPerson?.display_name ?? "your helper"} /> : <Badge tone="sage">Feedback sent</Badge>}
          <div className="relative overflow-hidden rounded-2xl bg-gradient-accent p-5 text-white shadow-[0_16px_40px_-12px_rgb(var(--glow)/0.6)]">
            <span aria-hidden className="absolute -top-12 -right-12 size-36 rounded-full border-[18px] border-white/15" />
            <h2 className="text-[19px] font-semibold text-white">Could you help someone now?</h2>
            <p className="mt-2 text-[14px] text-white/65">If you help someone next, KINDRED links it to the help you just got.</p>
            <LinkButton href="/requests" variant="secondary" size="sm" className="mt-4 ring-0">
              Find someone to help
            </LinkButton>
          </div>
        </div>
      );
    }
    return <p className="text-sm text-muted">This request was cancelled.</p>;
  }

  function HelperPanel() {
    const m = myMatch!;
    if (m.status === "invited") {
      return (
        <div className="space-y-3">
          <p className="font-display text-[19px] font-semibold tracking-[-0.02em]">You&apos;ve been invited to help</p>
          <p className="text-sm text-muted">{r.requester?.display_name ?? "A member"} thinks you&apos;d be a good fit. Accepting means you&apos;ll help with this request.</p>
          <div className="flex gap-2">
            <ActionButton action={respondInvitationAction} fields={{ ...fields, match_id: m.id, accept: "true" }}>
              I can help
            </ActionButton>
            <ActionButton action={respondInvitationAction} fields={{ ...fields, match_id: m.id, accept: "false" }} variant="outline">
              Not this time
            </ActionButton>
          </div>
        </div>
      );
    }
    if (m.status === "offered") {
      return (
        <div className="space-y-3">
          <p className="font-display text-[19px] font-semibold tracking-[-0.02em]">Your offer is waiting</p>
          <p className="text-sm text-muted">{r.requester?.display_name ?? "They"} will be notified. We&apos;ll let you know when they respond.</p>
          <ActionButton action={withdrawMatchAction} fields={{ ...fields, match_id: m.id }} variant="outline" size="sm">
            Withdraw offer
          </ActionButton>
        </div>
      );
    }
    if (m.status === "accepted" && interaction) {
      if (interaction.status === "completed") {
        return (
          <div className="space-y-4">
            <p className="font-display text-[19px] font-semibold tracking-[-0.02em]">Done, and confirmed.</p>
            <p className="text-sm text-muted">{r.requester?.display_name ?? "They"} confirmed your help. It&apos;s now part of the Kindness Ripple.</p>
            {theirFeedback ? <p className="rounded-xl bg-canvas px-3.5 py-2.5 text-[14.5px] text-ink-2 ring-1 ring-line">“{theirFeedback.comment || "Thank you!"}”</p> : null}
            {!myFeedback ? <FeedbackForm requestId={r.id} interactionId={interaction.id} otherName={r.requester?.display_name ?? "them"} /> : <Badge tone="sage">Feedback sent</Badge>}
            <LinkButton href="/ripple" variant="outline" size="sm">
              See your ripple
            </LinkButton>
          </div>
        );
      }
      return (
        <div className="space-y-4">
          <p className="font-display text-[19px] font-semibold tracking-[-0.02em]">You&apos;re helping {r.requester?.display_name ?? "this member"}</p>
          {r.requester?.is_demo ? <DemoBadge /> : null}
          {interaction.status === "awaiting_confirmation" ? (
            <p className="text-sm text-muted">You marked this as done. Waiting for them to confirm.</p>
          ) : (
            <>
              {interaction.status === "accepted" ? (
                <ActionButton action={startInteractionAction} fields={{ ...fields, interaction_id: interaction.id }} size="sm" variant="secondary">
                  Mark as started
                </ActionButton>
              ) : null}
              <CompleteForm requestId={r.id} interactionId={interaction.id} />
              <ActionButton action={withdrawMatchAction} fields={{ ...fields, match_id: m.id }} variant="ghost" size="sm" confirm="Step back from this request? It will reopen for others.">
                I can no longer help
              </ActionButton>
            </>
          )}
        </div>
      );
    }
    const text: Record<string, string> = {
      declined: "Thanks for offering. They went with someone else this time.",
      withdrawn: "You withdrew from this request.",
      closed: "This request was filled or closed. Thank you for offering.",
    };
    return <p className="text-sm text-muted">{text[m.status] ?? "No action needed."}</p>;
  }
}
