import { AppShell } from "@/components/app-shell";
import { requireViewer, unreadCount } from "@/lib/data";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const viewer = await requireViewer({ allowUnonboarded: true });
  const unread = await unreadCount(viewer.supabase);
  return (
    <AppShell
      user={{
        id: viewer.profile.id,
        name: viewer.profile.display_name,
        hue: viewer.profile.avatar_hue,
        isAdmin: viewer.profile.is_admin,
        isDemo: viewer.profile.is_demo,
        avatarPath: viewer.profile.avatar_path,
      }}
      unread={unread}
    >
      {children}
    </AppShell>
  );
}
