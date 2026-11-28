import Link from "next/link";
import type { Metadata } from "next";
import { SignupForm } from "@/components/auth-forms";

export const metadata: Metadata = { title: "Create an account" };

export default function SignupPage() {
  return (
    <div>
      <h1 className="text-[28px] sm:text-[32px]">Create an account</h1>
      <p className="mt-3 text-[17px] text-secondary">It takes about two minutes. You need an email address.</p>
      <div className="mt-8">
        <SignupForm />
      </div>
      <p className="mt-8 text-center text-[15px] text-secondary">
        Already have an account?{" "}
        <Link href="/login" className="link">
          Sign in
        </Link>
      </p>
    </div>
  );
}
