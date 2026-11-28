import { Lock } from "lucide-react";
import { Avatar, Card, CardHeader, cn, timeAgo } from "./ui";
import { MessageComposer } from "./exchange";
import { createClient } from "@/lib/supabase/server";

export async function MessageThread({
  interactionId,
  requestId,
  viewerId,
  readOnly,
}: {
  interactionId: string;
  requestId: string;
  viewerId: string;
  readOnly: boolean;
}) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("interaction_messages")
    .select("id, body, created_at, author:profiles!interaction_messages_author_id_fkey(id, display_name, avatar_hue)")
    .eq("interaction_id", interactionId)
    .order("created_at", { ascending: true })
    .limit(200);
  const messages = (data ?? []) as unknown as {
    id: string;
    body: string;
    created_at: string;
    author: { id: string; display_name: string; avatar_hue: number } | null;
  }[];

  return (
    <Card>
      <CardHeader
        title="Coordinate"
        description={
          <span className="inline-flex items-center gap-1.5">
            <Lock aria-hidden className="size-3.5" /> Private to the two of you. Keep phone numbers and addresses out of it.
          </span>
        }
      />
      <div className="space-y-3 px-5">
        {messages.length === 0 ? <p className="py-4 text-center text-sm text-muted">Say hello and agree on a time and format.</p> : null}
        {messages.map((m) => {
          const mine = m.author?.id === viewerId;
          return (
            <div key={m.id} className={cn("flex items-end gap-2", mine && "flex-row-reverse")}>
              <Avatar name={m.author?.display_name ?? "?"} hue={m.author?.avatar_hue} size={26} />
              <div className={cn("max-w-[80%] animate-rise px-4 py-2.5 text-[15px]", mine ? "rounded-[20px] rounded-br-md bg-accent text-white" : "rounded-[20px] rounded-bl-md bg-canvas text-ink ring-1 ring-line")}>
                <p className="whitespace-pre-line">{m.body}</p>
                <p className={cn("mt-0.5 text-[12px]", mine ? "text-white/70" : "text-faint")}>{timeAgo(m.created_at)}</p>
              </div>
            </div>
          );
        })}
      </div>
      <div className="p-5">
        {readOnly ? (
          <p className="text-center text-xs text-muted">This exchange is complete, so the thread is closed.</p>
        ) : (
          <MessageComposer interactionId={interactionId} requestId={requestId} />
        )}
      </div>
    </Card>
  );
}
