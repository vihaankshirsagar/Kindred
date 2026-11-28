import Link from "next/link";
import type { Metadata } from "next";
import { LoginForm } from "@/components/auth-forms";
import { DemoButton } from "@/components/demo-button";
import { Alert } from "@/components/ui";
import { isDemoLoginEnabled } from "@/lib/demo";
import { isSupabaseConfigured } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : undefined;
  const authError = sp.error === "auth";
  const demoError = sp.error === "demo";
  const deleted = sp.deleted === "1";
  const demo = isDemoLoginEnabled();
  return (
    <div>
      <h1 className="text-[28px] sm:text-[32px]">Sign in</h1>
      <p className="mt-3 text-[17px] text-secondary">Use the email address and password you signed up with.</p>

      {demo ? (
        <div className="mt-6 rounded-2xl border border-dashed border-line-strong p-4">
          <p className="text-[14px] font-medium">Judging KINDRED?</p>
          <p className="mt-0.5 mb-3 text-[13px] text-secondary">Skip sign-up and explore a demo account that already has requests, offers and a ripple.</p>
          <DemoButton />
        </div>
      ) : null}

      <div className="mt-6 space-y-4">
        {!isSupabaseConfigured() ? (
          <Alert tone="warning" title="Setup needed">
            Supabase isn&apos;t configured yet. See <Link href="/setup" className="underline">setup</Link>.
          </Alert>
        ) : null}
        {authError ? <Alert tone="error">That link has expired or was already used. Ask for a new one.</Alert> : null}
        {demoError ? <Alert tone="error">The demo account isn&apos;t available right now. You can still create an account.</Alert> : null}
        {deleted ? <Alert tone="success" title="Your account has been deleted">Your profile, posts and messages have been removed. Thanks for being part of KINDRED.</Alert> : null}
        <LoginForm next={next} />
      </div>
      <p className="mt-8 text-center text-[15px] text-secondary">
        New to KINDRED?{" "}
        <Link href="/signup" className="link">
          Create an account
        </Link>
      </p>
    </div>
  );
}
