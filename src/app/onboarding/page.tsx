import type { Metadata } from "next";
import { ProfileForm } from "@/components/profile-form";
import { ThemeToggle } from "@/components/theme";
import { Logo, NotEmergencyNotice } from "@/components/ui";
import { getCatalog, getUserSkills, requireViewer } from "@/lib/data";

export const metadata: Metadata = { title: "Welcome" };

export default async function OnboardingPage() {
  const viewer = await requireViewer({ allowUnonboarded: true });
  const [{ skills, groups }, mine] = await Promise.all([
    getCatalog(viewer.supabase),
    getUserSkills(viewer.supabase, viewer.profile.id),
  ]);
  const p = viewer.profile;
  return (
    <div className="wallpaper min-h-screen">
      <header className="mx-auto flex h-20 max-w-2xl items-center justify-between px-5">
        <Logo />
        <ThemeToggle />
      </header>
      <main className="reveal mx-auto max-w-2xl px-5 pt-4 pb-14">
        <span className="block text-[14px] font-medium text-accent-ink">Setting up your account</span>
        <h1 className="mt-1 text-[34px] sm:text-[44px]">Hi {p.display_name}. Four quick questions.</h1>
        <p className="mt-3 text-[16.5px] text-secondary">So we can show you the right requests. You can change any of it later in settings.</p>
        <div className="mt-10">
          <ProfileForm
            mode="onboarding"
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
        <div className="mt-10">
          <NotEmergencyNotice />
        </div>
      </main>
    </div>
  );
}
