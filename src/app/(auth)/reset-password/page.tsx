import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/auth-forms";

export const metadata: Metadata = { title: "Choose a new password" };

export default function ResetPasswordPage() {
  return (
    <div>
      <h1 className="text-[28px] sm:text-[32px]">Choose a new password</h1>
      <p className="mt-3 text-[17px] text-secondary">You&apos;re signed in through your reset link. Pick something memorable.</p>
      <div className="mt-8">
        <ResetPasswordForm />
      </div>
    </div>
  );
}
