import type { Metadata } from "next";
import { Bell, CircleCheck, CircleX, Flag, HandHelping, HeartHandshake, Mail, MessageCircle, RefreshCw, Sparkles, Star, Undo2, Waves, type LucideIcon } from "lucide-react";
import { Button, EmptyState, PageHeader, cn, timeAgo } from "@/components/ui";
import { markAllReadAction, openNotificationAction } from "@/lib/actions";
import { getNotifications, requireViewer } from "@/lib/data";
import { AnimatedList } from "@/components/animated-list";

export const metadata: Metadata = { title: "Notifications" };

const ICON: Record<string, LucideIcon> = {
  opportunity: Sparkles,
  match_offered: HandHelping,
  match_invited: Mail,
  match_accepted: CircleCheck,
  match_declined: CircleX,
  match_withdrawn: Undo2,
  request_update: RefreshCw,
  completion_requested: Flag,
  completion_confirmed: HeartHandshake,
  feedback_received: Star,
  ripple_extended: Waves,
  moderation: Flag,
  message: MessageCircle,
};

const MARK: Record<string, string> = {
  opportunity: "A request for you",
  match_offered: "Offer",
  match_invited: "Invitation",
  match_accepted: "Accepted",
  match_declined: "Declined",
  match_withdrawn: "Withdrawn",
  request_update: "Update",
  completion_requested: "Please confirm",
  completion_confirmed: "Done",
  feedback_received: "Feedback",
  ripple_extended: "Help passed on",
  moderation: "Moderation",
  message: "Message",
};

export default async function NotificationsPage() {
  const viewer = await requireViewer();
  const items = await getNotifications(viewer.supabase, 80);
  const unread = items.filter((n) => !n.read_at).length;

  return (
    <div>
      <PageHeader
        eyebrow="Notifications"
        title={unread > 0 ? `${unread} new` : "All read"}
        description="Offers, invitations, updates on your requests, and news about your ripple. New ones arrive while you're on the page."
        actions={
          unread > 0 ? (
            <form action={markAllReadAction}>
              <Button variant="outline" type="submit">
                Mark all as read
              </Button>
            </form>
          ) : null
        }
      />
      {items.length === 0 ? (
        <EmptyState
          art="mailbox"
          artLabel="An empty mailbox"
          title="Nothing here yet"
          description="You'll hear from us when someone offers help, takes up your offer, or passes on help that started with you."
        />
      ) : (
        <AnimatedList className="relative overflow-hidden rounded-[20px] glass divide-y divide-line">
          {items.map((n) => (
            <form key={n.id} action={openNotificationAction}>
              <input type="hidden" name="id" value={n.id} />
              <input type="hidden" name="link" value={n.link ?? "/notifications"} />
              <button
                type="submit"
                className={cn(
                  "group relative grid w-full grid-cols-[auto_1fr] items-start gap-x-4 gap-y-1 px-5 py-4 text-left transition-colors hover:bg-canvas sm:grid-cols-[auto_1fr_auto]",
                  !n.read_at && "bg-ink/[0.03]",
                )}
              >
                <span className={cn("mt-1 flex size-9 items-center justify-center rounded-full text-[11px] font-semibold", !n.read_at ? "bg-ink text-on-fg" : "bg-canvas text-secondary ring-1 ring-line")}>
                  {(() => {
                    const Icon = ICON[n.type] ?? Bell;
                    return <Icon aria-hidden className="size-4" />;
                  })()}
                </span>
                <span className="min-w-0">
                  <span className="text-[12.5px] font-medium text-secondary">{MARK[n.type] ?? "Notice"}</span>
                  <span className={cn("flex items-center gap-2 text-[15px]", !n.read_at ? "font-semibold text-ink" : "font-medium text-ink-2")}>
                    {n.title}
                    {!n.read_at ? (
                      <span className="size-2 shrink-0 rounded-full bg-accent">
                        <span className="sr-only">New</span>
                      </span>
                    ) : null}
                  </span>
                  {n.body ? <span className="mt-0.5 line-clamp-2 block text-[14px] text-secondary">{n.body}</span> : null}
                </span>
                <span className="col-start-2 text-[13px] whitespace-nowrap text-faint sm:col-start-3 sm:mt-1">{timeAgo(n.created_at)}</span>
              </button>
            </form>
          ))}
        </AnimatedList>
      )}
    </div>
  );
}
