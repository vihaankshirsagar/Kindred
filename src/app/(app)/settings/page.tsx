import Link from "next/link";
import type { Metadata } from "next";
import { DeleteAccountForm } from "@/components/delete-account";
import { ProfileForm } from "@/components/profile-form";
import { Button, Card, CardHeader, NotEmergencyNotice, PageHeader } from "@/components/ui";
import { unblockUserAction } from "@/lib/actions";
import { getCatalog, getUserSkills, requireViewer } from "@/lib/data";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const viewer = await requireViewer();
  const sb = viewer.supabase;
  const p = viewer.profile;
  const [{ skills, groups }, mine, { data: blocks }] = await Promise.all([
    getCatalog(sb),
    getUserSkills(sb, p.id),
    sb.from("blocks").select("blocked_id, created_at").eq("blocker_id", p.id),
  ]);
  const blocked = blocks ?? [];

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Settings" title="Profile, privacy & safety" description="Control what the community sees about you." />

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <ProfileForm
            mode="settings"
            look={{
              userId: p.id,
              name: p.display_name,
              pronouns: p.pronouns,
              headline: p.headline,
              banner: p.banner,
              avatar_hue: p.avatar_hue,
              avatar_path: p.avatar_path,
            }}
            skills={skills}
            groups={groups}
            defaults={{
              display_name: p.display_name,
              bio: p.bio,
              intent: p.intent,
              interests: p.interests,
              availability: p.availability,
              formats: p.formats,
              community_group_id: p.community_group_id,
              visibility: p.visibility,
              show_history: p.show_history,
              skills: mine.map((s) => s.slug),
            }}
          />
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Account" />
            <div className="space-y-1 px-5 pb-5 text-sm">
              <p className="text-muted">Signed in as</p>
              <p className="font-medium break-all">{viewer.user.email}</p>
              <p className="pt-2 text-xs text-muted">Your email is private and never shown to other members.</p>
            </div>
          </Card>
          <Card>
            <CardHeader title="Blocked members" description="They can't see you, and you can't see them." />
            <ul className="space-y-2 px-5 pb-5">
              {blocked.length === 0 ? <li className="text-sm text-muted">You haven&apos;t blocked anyone.</li> : null}
              {blocked.map((b, i) => (
                <li key={b.blocked_id} className="flex items-center justify-between gap-3 text-sm">
                  <span>
                    Blocked member {i + 1}
                    <span className="block text-xs text-muted">since {new Date(b.created_at).toLocaleDateString()}</span>
                  </span>
                  <form action={unblockUserAction}>
                    <input type="hidden" name="user_id" value={b.blocked_id} />
                    <Button size="sm" variant="outline" type="submit">
                      Unblock
                    </Button>
                  </form>
                </li>
              ))}
            </ul>
          </Card>
          <Card className="p-5 text-sm">
            <p className="font-semibold">Staying safe on KINDRED</p>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-muted">
              <li>Keep conversations on KINDRED. Never share your address, phone number or passwords.</li>
              <li>Meet only in public places, and tell a parent, guardian or friend where you&apos;re going.</li>
              <li>Nobody should ask you for money. Report anyone who does.</li>
              <li>Use Report and Block from any request or profile.</li>
            </ul>
          </Card>
          <Card id="delete-account" className="scroll-mt-24">
            <CardHeader title="Delete account" />
            <DeleteAccountForm isDemo={viewer.profile.is_demo} />
          </Card>
          <p className="px-1 text-[13px] text-secondary">
            <Link href="/privacy" className="underline underline-offset-4 hover:text-ink">
              Privacy policy
            </Link>{" "}
            ·{" "}
            <Link href="/terms" className="underline underline-offset-4 hover:text-ink">
              Terms of service
            </Link>
          </p>
          <NotEmergencyNotice />
        </div>
      </div>
    </div>
  );
}
