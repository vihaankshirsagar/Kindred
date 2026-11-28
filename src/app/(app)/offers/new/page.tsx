import type { Metadata } from "next";
import { OfferForm } from "@/components/offer-form";
import { PageHeader } from "@/components/ui";
import { getCatalog, getUserSkills, requireViewer } from "@/lib/data";

export const metadata: Metadata = { title: "Offer help" };

export default async function NewOfferPage() {
  const viewer = await requireViewer();
  const [{ skills, groups }, mine] = await Promise.all([getCatalog(viewer.supabase), getUserSkills(viewer.supabase, viewer.profile.id)]);
  return (
    <div>
      <PageHeader eyebrow="Offer help" title="What can you help with?" description="Tell people what you can do, how and when. You'll be suggested for requests that fit." />
      <OfferForm
        skills={skills}
        groups={groups}
        defaults={{
          formats: viewer.profile.formats,
          availability: viewer.profile.availability,
          community_group_id: viewer.profile.community_group_id,
          skills: mine.map((s) => s.slug),
        }}
      />
    </div>
  );
}
