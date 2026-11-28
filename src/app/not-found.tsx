import Link from "next/link";
import { PublicFooter, PublicHeader } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader />
      <main className="mx-auto w-full max-w-[1020px] flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <div className="max-w-[40rem]">
          <h1 className="text-[34px] sm:text-[44px]">Page not found</h1>
          <p className="mt-6">If you typed the web address, check it is correct.</p>
          <p className="mt-4">If you followed a link, the page may have been removed, or it may belong to a private profile.</p>
          <p className="mt-4">
            You can <Link href="/dashboard">go to your dashboard</Link> or <Link href="/requests">see open requests</Link>.
          </p>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
