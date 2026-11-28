import type { Metadata } from "next";
import { NotEmergencyNotice, PublicFooter, PublicHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Community guidelines" };

const RULES: [string, string][] = [
  ["Be kind, and assume the same of others", "Everyone here is either asking for a hand or giving one. Most misunderstandings are just that."],
  ["Keep personal details out", "Don't share phone numbers, emails, home addresses, school timetables or social media names in posts, profiles or messages. Use the private thread instead."],
  ["Meet in a public place", "If you help in person, meet somewhere public, like a library or a cafe. If you're under 18, tell a parent or guardian before you go."],
  ["Don't ask for or send money", "KINDRED is for free help. Report anyone who asks for money, gift cards or bank details."],
  ["Only help with what you know", "Volunteers aren't doctors, lawyers or counsellors. Share what you know, and point people to a professional when it's more than that."],
  ["Respect a no", "Anyone can say no, step back or block someone at any time, without giving a reason."],
  ["Report anything that worries you", "Use the report link on any request, offer or profile. Reports are private. If three people report a post, it is hidden until a moderator has looked at it."],
];

export default function GuidelinesPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader />
      <main className="mx-auto w-full max-w-[1020px] flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <div className="max-w-[40rem]">
          <span className="block text-[14px] font-medium text-accent-ink">KINDRED</span>
          <h1 className="mt-1 text-[34px] sm:text-[44px]">Community guidelines</h1>
          <p className="mt-3 text-[17px] text-secondary">Some people on KINDRED are under 18, so these rules are strict. Breaking them can get your posts or account removed.</p>
          <ol className="mt-10 list-decimal space-y-6 pl-6">
            {RULES.map(([t, d]) => (
              <li key={t}>
                <h2 className="text-[18px] font-semibold">{t}</h2>
                <p className="mt-2">{d}</p>
              </li>
            ))}
          </ol>
          <div className="mt-12">
            <NotEmergencyNotice />
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
