import Link from "next/link";
import type { Metadata } from "next";
import { Alert, Logo } from "@/components/ui";
import { isSupabaseConfigured } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Setup" };

export default function SetupPage() {
  const ok = isSupabaseConfigured();
  return (
    <div className="mx-auto max-w-2xl px-5 py-10">
      <Link href="/">
        <Logo />
      </Link>
      <h1 className="mt-10 text-[30px] sm:text-[36px]">Finish setting up KINDRED</h1>
      {ok ? (
        <Alert tone="success" className="mt-6" title="Supabase is configured.">
          <Link href="/login" className="underline">
            Continue to sign in
          </Link>
        </Alert>
      ) : (
        <div className="mt-6 space-y-4 text-sm leading-relaxed">
          <Alert tone="warning" title="Database not connected">
            The environment variables <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> are not set.
          </Alert>
          <ol className="list-decimal space-y-2 pl-5">
            <li>
              Local: run <code>npx supabase start</code>, then copy the API URL and anon key into <code>.env.local</code>.
            </li>
            <li>Hosted: create a project at supabase.com, run the migrations, and add the two variables in your hosting provider.</li>
            <li>Restart the server.</li>
          </ol>
          <p className="text-muted">Full instructions are in the README in the repository.</p>
        </div>
      )}
    </div>
  );
}
