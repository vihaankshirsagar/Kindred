"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Field, FormMessage, SubmitButton, TextInput } from "./forms";
import {
  forgotPasswordAction,
  resetPasswordAction,
  signInAction,
  signUpAction,
  type ActionState,
} from "@/lib/actions";

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState<ActionState, FormData>(signInAction, {});
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="next" value={next ?? ""} />
      <FormMessage state={state} />
      <Field label="Email" htmlFor="email" error={fe.email}>
        <TextInput id="email" name="email" type="email" autoComplete="email" invalid={!!fe.email} required />
      </Field>
      <Field label="Password" htmlFor="password" error={fe.password}>
        <TextInput id="password" name="password" type="password" autoComplete="current-password" invalid={!!fe.password} required />
      </Field>
      <div className="flex justify-end text-sm">
        <Link href="/forgot-password" className="link text-[16px]">
          Forgot password?
        </Link>
      </div>
      <SubmitButton className="w-full" size="lg" pendingLabel="Signing in…">
        Sign in
      </SubmitButton>
    </form>
  );
}

export function SignupForm() {
  const [state, action] = useActionState<ActionState, FormData>(signUpAction, {});
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage state={state} />
      <Field label="Display name" htmlFor="display_name" error={fe.display_name} hint="First name or nickname. This is what others see.">
        <TextInput id="display_name" name="display_name" autoComplete="nickname" maxLength={40} invalid={!!fe.display_name} required />
      </Field>
      <Field label="Email" htmlFor="email" error={fe.email} hint="Never shown to other members.">
        <TextInput id="email" name="email" type="email" autoComplete="email" invalid={!!fe.email} required />
      </Field>
      <Field label="Password" htmlFor="password" error={fe.password} hint="At least 8 characters, with a letter and a number.">
        <TextInput id="password" name="password" type="password" autoComplete="new-password" invalid={!!fe.password} required />
      </Field>
      <label className="flex items-start gap-3 text-[15px] text-ink">
        <input type="checkbox" name="agree" className="mt-0.5 h-4 w-4 accent-[var(--accent)]" />
        <span>
          I&apos;m 13 or older (with a parent or guardian&apos;s permission if I&apos;m under 18). I agree to the{" "}
          <Link href="/terms" target="_blank" className="font-semibold text-accent-ink underline decoration-accent-mid decoration-2 underline-offset-4">
            Terms
          </Link>
          ,{" "}
          <Link href="/privacy" target="_blank" className="font-semibold text-accent-ink underline decoration-accent-mid decoration-2 underline-offset-4">
            Privacy Policy
          </Link>{" "}
          and{" "}
          <Link href="/guidelines" target="_blank" className="font-semibold text-accent-ink underline decoration-accent-mid decoration-2 underline-offset-4">
            community guidelines
          </Link>
          , and I understand KINDRED is not an emergency service.
        </span>
      </label>
      {fe.agree ? <p className="text-[16px] font-bold text-error">{fe.agree}</p> : null}
      <SubmitButton className="w-full" size="lg" pendingLabel="Creating account…">
        Create account
      </SubmitButton>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action] = useActionState<ActionState, FormData>(forgotPasswordAction, {});
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage state={state} />
      <Field label="Email" htmlFor="email" error={fe.email}>
        <TextInput id="email" name="email" type="email" autoComplete="email" invalid={!!fe.email} required />
      </Field>
      <SubmitButton className="w-full" size="lg" pendingLabel="Sending…">
        Send reset link
      </SubmitButton>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action] = useActionState<ActionState, FormData>(resetPasswordAction, {});
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage state={state} />
      <Field label="New password" htmlFor="password" error={fe.password} hint="At least 8 characters, with a letter and a number.">
        <TextInput id="password" name="password" type="password" autoComplete="new-password" invalid={!!fe.password} />
      </Field>
      <Field label="Confirm new password" htmlFor="confirm" error={fe.confirm}>
        <TextInput id="confirm" name="confirm" type="password" autoComplete="new-password" invalid={!!fe.confirm} />
      </Field>
      <SubmitButton className="w-full" size="lg">
        Update password
      </SubmitButton>
    </form>
  );
}
