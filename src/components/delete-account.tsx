"use client";

import Link from "next/link";
import { useActionState } from "react";
import { HoldButton } from "./hold-button";
import { Alert } from "./ui";
import { deleteAccountAction, type ActionState } from "@/lib/actions";

export function DeleteAccountForm({ isDemo }: { isDemo: boolean }) {
  const [state, action] = useActionState<ActionState, FormData>(deleteAccountAction, {});
  return (
    <form action={action} className="space-y-3 px-5 pb-5 text-sm">
      <p className="text-muted">
        This permanently deletes your profile, picture, requests, offers, messages and the exchanges you were part of. It can&apos;t be undone.
        See the{" "}
        <Link href="/privacy#keep" className="font-medium text-accent-ink underline underline-offset-4">
          Privacy Policy
        </Link>
        .
      </p>
      {state.error ? <Alert tone="error">{state.error}</Alert> : null}
      {isDemo ? (
        <p className="rounded-xl bg-canvas px-3 py-2.5 text-[13px] text-secondary ring-1 ring-line">
          This is the shared demo account, so it can&apos;t be deleted.
        </p>
      ) : (
        <HoldButton variant="danger" size="sm" holdMs={1600} pendingLabel="Deleting…" hint="This can't be undone.">
          Hold to delete my account
        </HoldButton>
      )}
    </form>
  );
}
