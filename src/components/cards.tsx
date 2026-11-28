import Link from "next/link";
import type { ReactNode } from "react";
import { Clock, MapPin } from "lucide-react";
import { Avatar, Badge, CategoryBadge, DemoBadge, StatusBadge, cn, timeAgo } from "./ui";
import { AVAILABILITY_LABELS, FORMAT_LABELS, type Availability, type Format } from "@/lib/constants";
import type { OfferWithPerson, RequestWithPerson } from "@/lib/data";

export const refCode = (prefix: string, id: string) => `${prefix}-${id.replace(/-/g, "").slice(0, 4).toUpperCase()}`;

const fmt = (f: string) => FORMAT_LABELS[f as Format]?.replace(" (public place)", "") ?? f;
const avail = (a: string) => AVAILABILITY_LABELS[a as Availability]?.toLowerCase() ?? a;
const fitWord = (score: number) => (score >= 80 ? "Strong fit" : score >= 55 ? "Good fit" : "Some fit");

const cardBase =
  "glass group relative flex h-full flex-col rounded-2xl p-5 transition-transform duration-300 ease-out hover:-translate-y-1";

export function RequestCard({
  request,
  score,
  reasons,
  compact = false,
  skillNames,
}: {
  request: RequestWithPerson;
  score?: number;
  reasons?: string[];
  compact?: boolean;
  skillNames?: Map<string, string>;
}) {
  const skills = request.skills_needed.slice(0, 3).map((s) => skillNames?.get(s) ?? s.replace(/-/g, " "));
  const name = request.requester?.display_name ?? "A community member";
  return (
    <article className={cardBase}>
      <div className="flex items-center justify-between gap-2">
        <CategoryBadge category={request.category} />
        <div className="flex items-center gap-1.5">
          {request.urgency === "high" ? <Badge className="bg-spark-soft text-spark">Needed soon</Badge> : null}
          <StatusBadge status={request.status} />
        </div>
      </div>

      <h3 className="mt-3 text-[17px] leading-snug font-semibold tracking-[-0.02em]">
        <Link href={`/requests/${request.id}`} className="outline-none after:absolute after:inset-0 after:rounded-2xl after:content-[''] group-hover:underline group-hover:underline-offset-4 focus-visible:after:outline-2 focus-visible:after:outline-accent">
          {request.title}
        </Link>
      </h3>
      {!compact ? <p className="mt-1.5 line-clamp-2 text-[14.5px] text-secondary">{request.description}</p> : null}

      {skills.length ? (
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Skills needed">
          {skills.map((s) => (
            <li key={s} className="rounded-full bg-ink/[0.04] px-2.5 py-1 text-[12.5px] font-medium text-ink-2 capitalize ring-1 ring-line ring-inset">
              {s}
            </li>
          ))}
        </ul>
      ) : null}

      {typeof score === "number" ? (
        <div className="mt-4 rounded-xl bg-ink/[0.04] p-3" title={`Fit score ${score} out of 100, based on skills, time, format and group. Not a rating of anyone.`}>
          <div className="flex items-center justify-between text-[13px] font-medium text-ink-2">
            <span>{fitWord(score)} for you</span>
            <span className="font-code tabular-nums">{score}</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface">
            <div className="h-full rounded-full bg-ink" style={{ width: `${Math.max(6, score)}%` }} />
          </div>
          {reasons && reasons.length ? <p className="mt-2 text-[13px] text-ink-2">{reasons.slice(0, 2).join(" · ")}</p> : null}
        </div>
      ) : null}

      <div aria-hidden className="min-h-4 flex-1" />
      <div className="flex items-center justify-between gap-3 border-t border-line pt-3.5 text-[13px] text-secondary">
        <span className="flex min-w-0 items-center gap-2">
          <Avatar name={name} hue={request.requester?.avatar_hue ?? 150} size={24} src={request.requester?.avatar_path} />
          <span className="truncate">
            <span className="font-medium text-ink-2">{name}</span> · {timeAgo(request.created_at)}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1">
          <MapPin aria-hidden className="size-3.5" />
          {request.formats.map(fmt).join(" / ")}
        </span>
      </div>
      {request.requester?.is_demo ? (
        <span className="absolute -top-2 right-5">
          <DemoBadge />
        </span>
      ) : null}
    </article>
  );
}

export function OfferCard({ offer, actions }: { offer: OfferWithPerson; actions?: ReactNode }) {
  const name = offer.helper?.display_name ?? "A community member";
  return (
    <article className={cn(cardBase, "hover:translate-y-0")}>
      <div className="flex items-center justify-between gap-2">
        <CategoryBadge category={offer.category} />
        <div className="flex items-center gap-1.5">
          {!offer.active ? <Badge>Paused</Badge> : null}
          {offer.moderation_status !== "visible" ? <Badge tone="rose">Under review</Badge> : null}
          {offer.helper?.is_demo ? <DemoBadge /> : null}
        </div>
      </div>
      <h3 className="mt-3 text-[17px] leading-snug font-semibold tracking-[-0.02em]">{offer.title}</h3>
      <p className="mt-1.5 line-clamp-3 text-[14.5px] text-secondary">{offer.description}</p>
      <ul className="mt-3 flex flex-wrap gap-1.5 text-[12.5px] font-medium text-ink-2">
        {(offer.formats as string[]).map((f) => (
          <li key={f} className="rounded-full bg-ink/[0.04] px-2.5 py-1 ring-1 ring-line ring-inset">
            {fmt(f)}
          </li>
        ))}
        <li className="flex items-center gap-1 rounded-full bg-ink/[0.04] px-2.5 py-1 ring-1 ring-line ring-inset">
          <Clock aria-hidden className="size-3" /> up to {Number(offer.max_hours_per_week)}h a week
        </li>
      </ul>
      <p className="mt-2 text-[13px] text-secondary">Usually free {(offer.availability as string[]).map(avail).join(", ")}.</p>
      <div aria-hidden className="min-h-4 flex-1" />
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3.5 text-[13px] text-secondary">
        <span className="flex min-w-0 items-center gap-2">
          <Avatar name={name} hue={offer.helper?.avatar_hue ?? 150} size={24} src={offer.helper?.avatar_path} />
          {offer.helper ? (
            <Link href={`/profile/${offer.helper.id}`} className="truncate font-medium text-ink-2 hover:underline">
              {name}
            </Link>
          ) : (
            <span className="truncate font-medium text-ink-2">{name}</span>
          )}
        </span>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </article>
  );
}
