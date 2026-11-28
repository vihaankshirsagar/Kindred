import Link from "next/link";
import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/legal";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The rules for using KINDRED: who can join, staying safe, your content, moderation and limits.",
};

const UPDATED = "28 November 2026";

const SECTIONS: LegalSection[] = [
  {
    id: "agreement",
    title: "About these terms",
    body: (
      <p>
        KINDRED is a free student project built for the CSC Winter Sparkathon 2026 that helps people ask each other for help. By creating an
        account or using KINDRED, you agree to these Terms, our <Link href="/privacy">Privacy Policy</Link> and our{" "}
        <Link href="/guidelines">Community guidelines</Link>. If you don&apos;t agree, please don&apos;t use KINDRED.
      </p>
    ),
  },
  {
    id: "eligibility",
    title: "Who can join",
    body: (
      <ul>
        <li>
          You must be <strong>13 or older</strong>.
        </li>
        <li>If you are under 18, you need a parent or guardian&apos;s permission, and they should read these Terms with you.</li>
        <li>One account per person. Use your real first name or a name people know you by, and keep your sign-in details private.</li>
        <li>You&apos;re responsible for what happens on your account. Tell us through a report if you think someone else is using it.</li>
      </ul>
    ),
  },
  {
    id: "free",
    title: "Help is free",
    body: (
      <p>
        KINDRED is for free, voluntary help. Don&apos;t ask for, offer or accept money, gift cards, payment details or anything of value for help,
        and don&apos;t use KINDRED to sell or advertise. Report anyone who does.
      </p>
    ),
  },
  {
    id: "safety",
    title: "Staying safe",
    body: (
      <ul>
        <li>
          <strong>KINDRED is not an emergency or crisis service.</strong> If anyone is in danger, call 999 (UK), 911 (US) or 112 (EU). In the US you
          can also call or text 988.
        </li>
        <li>Helpers are volunteers, not doctors, lawyers, counsellors or other professionals. Their help is not professional advice.</li>
        <li>We don&apos;t check members&apos; identities or backgrounds. You decide who to help, who to accept help from, and whether to meet.</li>
        <li>
          Keep contact details in the private chat; don&apos;t share phone numbers, addresses or social media in posts. If you meet in person,
          meet in a public place, and if you&apos;re under 18 tell a parent or guardian first.
        </li>
        <li>You can say no, stop, block or report anyone at any time.</li>
      </ul>
    ),
  },
  {
    id: "content",
    title: "What you post",
    body: (
      <>
        <p>
          You own what you post. By posting it, you give KINDRED permission to store it and show it to other members so the service can work. You
          can delete your posts or your whole account at any time.
        </p>
        <p>You agree not to post anything that:</p>
        <ul>
          <li>is hateful, harassing, threatening, sexual, violent or bullying;</li>
          <li>shares someone else&apos;s personal information without permission;</li>
          <li>is illegal, encourages illegal or dangerous activity, or involves cheating (for example, doing someone&apos;s graded work for them);</li>
          <li>is spam, a scam, or copies someone else&apos;s work without permission;</li>
          <li>pretends to be someone else.</li>
        </ul>
      </>
    ),
  },
  {
    id: "ai",
    title: "The AI help desk",
    body: (
      <p>
        The help desk can use AI to draft your request. Drafts can be wrong or miss things, so check and edit every field before posting. You are
        responsible for what you post. Don&apos;t type personal details into the help desk.
      </p>
    ),
  },
  {
    id: "moderation",
    title: "Moderation",
    body: (
      <p>
        To keep KINDRED safe, we may hide or remove content, and limit, suspend or delete accounts that break these Terms or the Community
        guidelines. When several members report a post, it is hidden until a moderator reviews it.
      </p>
    ),
  },
  {
    id: "demo",
    title: "Demo data",
    body: (
      <p>
        Some accounts and activity are sample data created to show how KINDRED works. They are always labelled &ldquo;Demo data&rdquo; and are not
        real people or real help.
      </p>
    ),
  },
  {
    id: "as-is",
    title: "No guarantees",
    body: (
      <>
        <p>
          KINDRED is a student project provided &ldquo;as is&rdquo;. It may change, have bugs, be unavailable at times, or be shut down, and data
          could be lost. We don&apos;t promise that any request will get help.
        </p>
        <p>
          Help happens between members. As far as the law allows, KINDRED and its creator are not responsible for what members say or do, or for
          anything that happens when members help each other, online or in person.
        </p>
      </>
    ),
  },
  {
    id: "ending",
    title: "Leaving KINDRED",
    body: (
      <p>
        You can delete your account at any time in <Link href="/settings#delete-account">Settings → Delete account</Link>. We may close accounts
        that break these Terms.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes and contact",
    body: (
      <p>
        If we change these Terms, we&apos;ll update the date at the top, and tell members in the app if the change is important. For questions,
        contact the project maintainer through the KINDRED code repository listed on our project page.
      </p>
    ),
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      updated={UPDATED}
      intro={
        <p>
          The short version: you must be 13 or older, help on KINDRED is free, be kind and keep personal details private, KINDRED isn&apos;t an
          emergency service, and you can leave whenever you like.
        </p>
      }
      sections={SECTIONS}
      other={{ href: "/privacy", label: "Privacy Policy" }}
    />
  );
}
