import type { Metadata } from "next";
import { RequestForm } from "@/components/request-form";
import { PageHeader } from "@/components/ui";
import { getCatalog, requireViewer } from "@/lib/data";
import { aiEngineName } from "@/lib/ai";

export const metadata: Metadata = { title: "Ask for help" };

export default async function NewRequestPage() {
  const viewer = await requireViewer();
  const { skills, groups } = await getCatalog(viewer.supabase);
  return (
    <div>
      <PageHeader
        eyebrow="Ask for help"
        title="What could you use a hand with?"
        description="Say what you need and when. Specific requests get answered faster."
      />
      <RequestForm
        skills={skills}
        groups={groups}
        aiEngine={aiEngineName()}
        defaults={{
          formats: viewer.profile.formats,
          availability: viewer.profile.availability,
          community_group_id: viewer.profile.community_group_id,
        }}
      />
    </div>
  );
}
