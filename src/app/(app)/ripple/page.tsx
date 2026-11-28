import type { Metadata } from "next";
import { RippleGraph } from "@/components/ripple-graph";
import { PageHeader } from "@/components/ui";
import { getRippleData, requireViewer } from "@/lib/data";

export const metadata: Metadata = { title: "Kindness Ripple" };

export default async function RipplePage() {
  const viewer = await requireViewer();
  const { rows, profiles } = await getRippleData(viewer.supabase);
  return (
    <div>
      <PageHeader
        eyebrow="Ripple map"
        title="Where the help went next"
        description="Who helped whom, drawn from finished exchanges that both people confirmed. Solid lines show help that was passed on."
      />
      <RippleGraph rows={rows} profiles={[...profiles.values()]} viewerId={viewer.profile.id} />
      <p className="mt-6 text-[13.5px] text-secondary">
        You only see names of people whose profiles are public. Everyone else shows as &ldquo;Community member&rdquo;. What
        people asked for is never shown here.
      </p>
    </div>
  );
}
