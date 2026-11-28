import Link from "next/link";
import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/legal";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What KINDRED collects, why, who can see it, the cookies it uses, and how to delete your account.",
};

const UPDATED = "28 November 2026";

const SECTIONS: LegalSection[] = [
  {
    id: "who",
    title: "Who runs KINDRED",
    body: (
      <>
        <p>
          KINDRED is a student project built for the CSC Winter Sparkathon 2026. It is run by its student creator, not by a company, and it is not
          a commercial service. We don&apos;t sell anything, show ads, or sell or share your data with advertisers.
        </p>
        <p>This policy explains, in plain language, what we collect, why, who can see it, and what you can do about it.</p>
      </>
    ),
  },
  {
    id: "age",
    title: "Who can use KINDRED",
    body: (
      <>
        <p>
          You must be <strong>13 or older</strong> to create an account. If you are under 18, please get a parent or guardian&apos;s permission
          first and show them this policy.
        </p>
        <p>
          We don&apos;t knowingly collect information from children under 13. If we learn that someone under 13 has an account, we will delete it.
        </p>
      </>
    ),
  },
  {
    id: "collect",
    title: "What we collect",
    body: (
      <>
        <p>
          <strong>Your account:</strong> your email address, a password and a display name. Passwords are stored as a secure hash by our sign-in
          provider (Supabase Auth); we never see or store your actual password.
        </p>
        <p>
          <strong>Your profile (you choose what to add):</strong> a short bio, skills, when and how you like to help, a community group, pronouns,
          a headline, a banner and avatar colour, an optional profile picture, and whether your profile is public or private. Profile pictures
          are resized on your device before upload, which also strips photo location data.
        </p>
        <p>
          <strong>What you do on KINDRED:</strong> requests and offers you post, offers and invitations, private messages, the hours you enter when
          help is done, feedback, reports, blocks and notifications.
        </p>
        <p>
          <strong>Technical information:</strong> a sign-in cookie (see <a href="#cookies">Cookies</a>), and the standard logs our hosting and
          database providers keep for security and reliability, such as IP address, browser type and the time of a request.
        </p>
        <p>
          <strong>What we don&apos;t collect:</strong> your location or GPS, your contacts, payment details, or analytics and advertising
          profiles. Phone numbers, email addresses and street addresses are blocked from posts and messages.
        </p>
      </>
    ),
  },
  {
    id: "use",
    title: "How we use it",
    body: (
      <ul>
        <li>To run your account and show your requests, offers and messages to the right people.</li>
        <li>
          To suggest helpers. Matching uses simple rules (skills, category, free time, format and group), not AI, and it never rates people.
        </li>
        <li>To build the Kindness Ripple and impact numbers, only from help that both people confirmed.</li>
        <li>To keep people safe: blocking contact details, handling reports and blocks, and moderation.</li>
        <li>To send you in-app notifications. We don&apos;t send marketing emails.</li>
      </ul>
    ),
  },
  {
    id: "ai",
    title: "The AI help desk",
    body: (
      <>
        <p>
          If you click &ldquo;Draft it for me&rdquo; when asking for help, the text you typed into that box (and nothing else) is sent to Groq, an
          AI provider, to draft a clearer request. Your name, email, profile and account ID are not sent. Nothing is posted until you check the
          draft and choose &ldquo;Post request&rdquo;.
        </p>
        <p>
          Groq processes the text under its own privacy policy. If the AI is switched off or unavailable, a built-in keyword helper does this on our
          own server and nothing is sent anywhere. Don&apos;t type personal details into the help desk.
        </p>
      </>
    ),
  },
  {
    id: "visible",
    title: "Who can see your information",
    body: (
      <ul>
        <li>
          <strong>Other members</strong> see your display name, avatar and public profile, and your requests and offers. A private profile is only
          visible to people you&apos;re matched with.
        </li>
        <li>
          <strong>Messages</strong> are only visible to the two people in that exchange (and to moderators if someone reports them).
        </li>
        <li>
          <strong>Moderators</strong> can see reported content so they can review it.
        </li>
        <li>
          <strong>People you block</strong> can&apos;t see your requests, offers or profile, and you can&apos;t see theirs.
        </li>
        <li>Your email address is never shown to other members.</li>
      </ul>
    ),
  },
  {
    id: "providers",
    title: "Where your data is stored",
    body: (
      <>
        <p>We use a small number of service providers to run KINDRED:</p>
        <ul>
          <li>
            <strong>Supabase</strong>: database, sign-in and profile-picture storage.
          </li>
          <li>
            <strong>Vercel</strong>: hosting the website.
          </li>
          <li>
            <strong>Groq</strong>: only the help desk text described above, when the AI help desk is on.
          </li>
        </ul>
        <p>
          These providers may store data in other countries, including the United States. Fonts and photos are served from our own site, so your
          browser doesn&apos;t contact font or photo services.
        </p>
      </>
    ),
  },
  {
    id: "cookies",
    title: "Cookies and local storage",
    body: (
      <>
        <p>KINDRED only uses what it needs to work. There are no advertising, analytics or tracking cookies, and no third-party cookies.</p>
        <div className="overflow-x-auto rounded-xl ring-1 ring-line">
          <table className="w-full text-left text-[14px]">
            <thead className="bg-ink/[0.03] text-[13px] text-secondary">
              <tr>
                <th className="px-4 py-2.5 font-medium">Name</th>
                <th className="px-4 py-2.5 font-medium">Type</th>
                <th className="px-4 py-2.5 font-medium">What it&apos;s for</th>
                <th className="px-4 py-2.5 font-medium">How long</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              <tr>
                <td className="px-4 py-2.5 font-code">sb-…-auth-token</td>
                <td className="px-4 py-2.5">Essential cookie</td>
                <td className="px-4 py-2.5">Keeps you signed in securely</td>
                <td className="px-4 py-2.5">Until you sign out or the session expires</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-code">theme</td>
                <td className="px-4 py-2.5">Local storage</td>
                <td className="px-4 py-2.5">Remembers light or dark mode, if you chose one</td>
                <td className="px-4 py-2.5">Until you clear site data</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-code">sidebar</td>
                <td className="px-4 py-2.5">Local storage</td>
                <td className="px-4 py-2.5">Remembers if you collapsed the sidebar</td>
                <td className="px-4 py-2.5">Until you clear site data</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-code">cookie-notice</td>
                <td className="px-4 py-2.5">Local storage</td>
                <td className="px-4 py-2.5">Remembers that you closed the cookie notice</td>
                <td className="px-4 py-2.5">Until you clear site data</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          Because these are strictly necessary or only remember your own settings on your device, we don&apos;t ask for cookie consent. You can
          clear them at any time in your browser settings; you&apos;ll just be signed out.
        </p>
      </>
    ),
  },
  {
    id: "keep",
    title: "How long we keep it",
    body: (
      <>
        <p>
          We keep your information while you have an account. When you delete your account, your profile, picture, requests, offers, messages and
          the exchanges you were part of are deleted straight away. This can change the ripple and impact numbers of people you helped or were
          helped by.
        </p>
        <p>
          Server logs kept by our providers are deleted on their own schedules. Demo accounts are created by a script, clearly labelled
          &ldquo;Demo data&rdquo;, and can be reset at any time.
        </p>
      </>
    ),
  },
  {
    id: "choices",
    title: "Your choices and rights",
    body: (
      <ul>
        <li>
          <strong>Edit or remove</strong> anything on your profile, including your picture, in <Link href="/settings">Settings</Link>.
        </li>
        <li>
          <strong>Make your profile private</strong> so only people you&apos;re matched with can see it.
        </li>
        <li>
          <strong>Block</strong> anyone, without them being told.
        </li>
        <li>
          <strong>Delete your account</strong> at any time in <Link href="/settings#delete-account">Settings → Delete account</Link>. This is
          permanent.
        </li>
        <li>
          <strong>Ask for a copy</strong> of your information or ask a question about it by contacting the project maintainer through the
          KINDRED code repository listed on our project page.
        </li>
      </ul>
    ),
  },
  {
    id: "security",
    title: "How we protect it",
    body: (
      <>
        <p>
          The site is served over HTTPS. Every database table uses row-level security so members can only read and change what they should,
          passwords are hashed, contact details are blocked in posts and messages, and the site sends browser security headers that block
          common attacks.
        </p>
        <p>No system is perfectly secure, so please use a password you don&apos;t use anywhere else, and report anything suspicious.</p>
      </>
    ),
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: <p>If we change this policy, we&apos;ll update the date at the top. If a change is important, we&apos;ll tell members in the app.</p>,
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated={UPDATED}
      intro={
        <p>
          The short version: we collect only what KINDRED needs to work, we never sell your data or show ads, we use no tracking cookies, and you
          can delete your account whenever you like.
        </p>
      }
      sections={SECTIONS}
      other={{ href: "/terms", label: "Terms of Service" }}
    />
  );
}
