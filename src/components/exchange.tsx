"use client";

import { useActionState, useState } from "react";
import { ChoiceChips, Dialog, Field, FormMessage, Select, SubmitButton, TextArea, TextInput, useCloseOnSuccess } from "./forms";
import { HoldButton } from "./hold-button";
import { Alert } from "./ui";
import {
  blockUserAction,
  leaveFeedbackAction,
  markCompleteAction,
  offerHelpAction,
  reportAction,
  resolveReportAction,
  sendMessageAction,
  type ActionState,
} from "@/lib/actions";
import { REPORT_REASONS, REPORT_REASON_LABELS } from "@/lib/constants";

export function OfferHelpForm({ requestId, offers }: { requestId: string; offers: { id: string; title: string }[] }) {
  const [state, action] = useActionState<ActionState, FormData>(offerHelpAction, {});
  if (state.ok) return <Alert tone="success">{state.message}</Alert>;
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="request_id" value={requestId} />
      <FormMessage state={state} />
      <Field label="A short note" htmlFor="message" optional hint="Say how you'd help. Leave contact details out: once they accept, you get a private thread.">
        <TextArea id="message" name="message" rows={3} maxLength={500} placeholder="Hi! I studied this last year and could explain it over a video call on Tuesday evening." />
      </Field>
      {offers.length ? (
        <Field label="Link one of your offers" htmlFor="offer_id" optional>
          <Select id="offer_id" name="offer_id" placeholder="None" options={offers.map((o) => ({ value: o.id, label: o.title }))} />
        </Field>
      ) : null}
      <SubmitButton className="w-full" pendingLabel="Sending…">
        Offer to help
      </SubmitButton>
    </form>
  );
}

export function CompleteForm({ requestId, interactionId }: { requestId: string; interactionId: string }) {
  const [state, action] = useActionState<ActionState, FormData>(markCompleteAction, {});
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="request_id" value={requestId} />
      <input type="hidden" name="interaction_id" value={interactionId} />
      <Field label="About how long did it take? (hours)" htmlFor="hours" error={state.fieldErrors?.hours} hint="Used for your personal impact. 0.5 = 30 minutes.">
        <TextInput id="hours" name="hours" type="number" min="0.25" max="100" step="0.25" defaultValue="1" className="max-w-32" />
      </Field>
      {state.error ? <Alert tone="error">{state.error}</Alert> : null}
      <SubmitButton pendingLabel="Saving…">Mark as done</SubmitButton>
    </form>
  );
}

export function FeedbackForm({ requestId, interactionId, otherName }: { requestId: string; interactionId: string; otherName: string }) {
  const [state, action] = useActionState<ActionState, FormData>(leaveFeedbackAction, {});
  const [rating, setRating] = useState(5);
  if (state.ok) return <Alert tone="success">{state.message}</Alert>;
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="request_id" value={requestId} />
      <input type="hidden" name="interaction_id" value={interactionId} />
      <input type="hidden" name="rating" value={rating} />
      <FormMessage state={state} />
      <div>
        <fieldset>
          <legend className="text-[17px] font-semibold">How helpful was {otherName}?</legend>
          <ChoiceChips
            name="rating_choice"
            single
            value={[String(rating)]}
            onValueChange={(v) => setRating(Number(v[0]))}
            options={[
              { value: "5", label: "Very helpful" },
              { value: "4", label: "Helpful" },
              { value: "3", label: "Okay" },
              { value: "2", label: "Not very helpful" },
              { value: "1", label: "Not helpful" },
            ]}
          />
        </fieldset>
      </div>
      <TextArea name="comment" rows={2} maxLength={500} placeholder="A short thank-you note (only they can see it)" aria-label="Comment" />
      <SubmitButton size="sm">Send feedback</SubmitButton>
    </form>
  );
}

export function ReportDialog({ targetType, targetId, label = "Report" }: { targetType: "user" | "request" | "offer"; targetId: string; label?: string }) {
  return (
    <Dialog
      title={`Report this ${targetType}`}
      triggerClassName="text-[13.5px] font-medium text-secondary underline-offset-4 hover:text-error hover:underline"
      trigger={<>{label}</>}
    >
      {(close) => <ReportForm targetType={targetType} targetId={targetId} close={close} />}
    </Dialog>
  );
}

function ReportForm({ targetType, targetId, close }: { targetType: string; targetId: string; close: () => void }) {
  const [state, action] = useActionState<ActionState, FormData>(reportAction, {});
  useCloseOnSuccess(state, close);
  if (state.ok) return <Alert tone="success">{state.message}</Alert>;
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="target_type" value={targetType} />
      <input type="hidden" name="target_id" value={targetId} />
      <FormMessage state={state} />
      <Field label="What's wrong?" htmlFor="reason">
        <Select id="reason" name="reason" defaultValue="inappropriate" options={REPORT_REASONS.map((r) => ({ value: r, label: REPORT_REASON_LABELS[r] }))} />
      </Field>
      <Field label="Anything else we should know?" htmlFor="details" optional>
        <TextArea id="details" name="details" rows={3} maxLength={1000} />
      </Field>
      <p className="text-xs text-muted">
        Reports are confidential. Content reported by several people is hidden until a moderator reviews it. If someone is in
        immediate danger, contact emergency services.
      </p>
      <SubmitButton variant="danger" className="w-full">
        Submit report
      </SubmitButton>
    </form>
  );
}

export function BlockDialog({ userId, name }: { userId: string; name: string }) {
  return (
    <Dialog
      title={`Block ${name}?`}
      triggerClassName="text-[13.5px] font-medium text-secondary underline-offset-4 hover:text-error hover:underline"
      trigger={<>Block {name}</>}
    >
      {(close) => <BlockForm userId={userId} close={close} />}
    </Dialog>
  );
}

function BlockForm({ userId, close }: { userId: string; close: () => void }) {
  const [state, action] = useActionState<ActionState, FormData>(blockUserAction, {});
  useCloseOnSuccess(state, close);
  if (state.ok) return <Alert tone="success">{state.message}</Alert>;
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="user_id" value={userId} />
      <FormMessage state={state} />
      <p className="text-sm text-muted">
        You won&apos;t see each other&apos;s requests, offers or profiles, and they can&apos;t offer to help you or invite you. They
        won&apos;t be told. You can unblock them in Settings.
      </p>
      <HoldButton variant="danger" className="w-full" pendingLabel="Blocking…">
        Hold to block
      </HoldButton>
    </form>
  );
}

export function MessageComposer({ interactionId, requestId }: { interactionId: string; requestId: string }) {
  const [state, action] = useActionState<ActionState, FormData>(sendMessageAction, {});
  const [body, setBody] = useState("");
  const [lastOk, setLastOk] = useState<ActionState | null>(null);
  if (state.ok && state !== lastOk) {
    setLastOk(state);
    setBody("");
  }
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="interaction_id" value={interactionId} />
      <input type="hidden" name="request_id" value={requestId} />
      <div className="flex items-end gap-2">
        <div className="flex-1">
          <TextArea name="body" rows={2} maxLength={1000} value={body} onValueChange={setBody} placeholder="Write a message…" aria-label="Message" />
        </div>
        <SubmitButton size="md" pendingLabel="…" disabled={!body.trim()}>
          Send
        </SubmitButton>
      </div>
      {state.error || state.fieldErrors?.body ? <p className="text-[14px] font-medium text-error">{state.error ?? state.fieldErrors?.body}</p> : null}
    </form>
  );
}

export function ResolveReportForm({ reportId, canRestore }: { reportId: string; canRestore: boolean }) {
  const [state, action] = useActionState<ActionState, FormData>(resolveReportAction, {});
  if (state.ok) return <Alert tone="success">{state.message}</Alert>;
  return (
    <form action={action} className="flex flex-col gap-2 sm:flex-row sm:items-end">
      <input type="hidden" name="report_id" value={reportId} />
      <div className="min-w-0 flex-1">
        <TextInput name="note" placeholder="Resolution note (internal)" aria-label="Resolution note" />
      </div>
      <div className="sm:w-48">
        <Select
          name="action"
          defaultValue="dismiss"
          aria-label="Action"
          options={[
            { value: "dismiss", label: "Dismiss" },
            { value: "remove", label: "Remove content" },
            ...(canRestore ? [{ value: "restore", label: "Restore content" }] : []),
          ]}
        />
      </div>
      <SubmitButton size="md">Apply</SubmitButton>
      {state.error ? <p className="text-[14px] font-medium text-error">{state.error}</p> : null}
    </form>
  );
}
