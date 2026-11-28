import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ResolveReportForm } from "@/components/exchange";
import { Badge, Card, EmptyState, PageHeader, TabLink, timeAgo } from "@/components/ui";
import { requireViewer } from "@/lib/data";
import { REPORT_REASON_LABELS, type ReportReason } from "@/lib/constants";

export const metadata: Metadata = { title: "Moderation" };

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  const viewer = await requireViewer();
  if (!viewer.profile.is_admin) notFound();
  const sp = await searchParams;
  const status = sp.status === "closed" ? "closed" : "open";
  const sb = viewer.supabase;

  let query = sb
    .from("reports")
    .select(
      "*, reporter:profiles!reports_reporter_id_fkey(id, display_name), target_user:profiles!reports_target_user_id_fkey(id, display_name), target_request:help_requests(id, title, moderation_status), target_offer:help_offers(id, title, moderation_status)",
    )
    .order("created_at", { ascending: false })
    .limit(100);
  query = status === "open" ? query.eq("status", "open") : query.neq("status", "open");
  const { data } = await query;
  const reports = (data ?? []) as unknown as {
    id: string;
    target_type: string;
    reason: ReportReason;
    details: string;
    status: string;
    resolution_note: string;
    created_at: string;
    reporter: { id: string; display_name: string } | null;
    target_user: { id: string; display_name: string } | null;
    target_request: { id: string; title: string; moderation_status: string } | null;
    target_offer: { id: string; title: string; moderation_status: string } | null;
  }[];

  const [{ count: flaggedRequests }, { count: flaggedOffers }] = await Promise.all([
    sb.from("help_requests").select("id", { count: "exact", head: true }).eq("moderation_status", "flagged"),
    sb.from("help_offers").select("id", { count: "exact", head: true }).eq("moderation_status", "flagged"),
  ]);

  return (
    <div>
      <PageHeader
        eyebrow="Admin"
        title="Moderation queue"
        description="Review reports from members. Content reported by three or more people is hidden automatically until you review it."
      />
      <div className="mb-6 flex flex-wrap items-center gap-2">
        {(["open", "closed"] as const).map((s) => (
          <TabLink key={s} href={s === "open" ? "/admin" : "/admin?status=closed"} active={status === s}>{s === "open" ? "open reports" : "resolved"}</TabLink>
        ))}
        <span className="ml-auto text-[16px] text-secondary">
          Auto-hidden: {flaggedRequests ?? 0} requests · {flaggedOffers ?? 0} offers
        </span>
      </div>
      {reports.length === 0 ? (
        <EmptyState art="lock" artLabel="A padlock" title={status === "open" ? "No open reports" : "No resolved reports yet"} description="Nice and quiet." />
      ) : (
        <div className="space-y-3">
          {reports.map((r) => {
            const target =
              r.target_type === "request" && r.target_request ? (
                <Link className="font-medium hover:underline" href={`/requests/${r.target_request.id}`}>
                  {r.target_request.title}
                </Link>
              ) : r.target_type === "offer" && r.target_offer ? (
                <span className="font-medium">{r.target_offer.title}</span>
              ) : r.target_user ? (
                <Link className="font-medium hover:underline" href={`/profile/${r.target_user.id}`}>
                  {r.target_user.display_name}
                </Link>
              ) : (
                <span className="text-muted">Deleted</span>
              );
            const modStatus = r.target_request?.moderation_status ?? r.target_offer?.moderation_status;
            return (
              <Card key={r.id} className="p-5">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <Badge tone="outline">{r.target_type}</Badge>
                  {target}
                  <Badge tone="rose">{REPORT_REASON_LABELS[r.reason]}</Badge>
                  {modStatus && modStatus !== "visible" ? <Badge tone="amber">{modStatus}</Badge> : null}
                  <span className="ml-auto text-xs text-muted">
                    by {r.reporter?.display_name ?? "a member"} · {timeAgo(r.created_at)}
                  </span>
                </div>
                {r.details ? <p className="mt-3 border-l-2 border-brick bg-paper px-3 py-2 text-[15px]">{r.details}</p> : null}
                <div className="mt-4">
                  {r.status === "open" ? (
                    <ResolveReportForm reportId={r.id} canRestore={!!modStatus && modStatus !== "visible"} />
                  ) : (
                    <p className="text-xs text-muted">
                      {r.status} {r.resolution_note ? `: ${r.resolution_note}` : ""}
                    </p>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
      <p className="mt-8 text-xs text-muted">
        To suspend an account entirely, use Supabase Dashboard → Authentication → Users → Ban user.
      </p>
    </div>
  );
}
