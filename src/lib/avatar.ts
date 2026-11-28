export function avatarUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return null;
  return `${base.replace(/\/$/, "")}/storage/v1/object/public/avatars/${path}`;
}

export const BANNER_STYLES: Record<string, string> = {
  mist: "linear-gradient(135deg, #cbd5e1 0%, #e5e7eb 45%, #94a3b8 100%)",
  mono: "linear-gradient(135deg, #09090b 0%, #3f3f46 55%, #18181b 100%)",
  ocean: "linear-gradient(135deg, #1e3a8a 0%, #2563eb 50%, #67e8f9 100%)",
  dusk: "linear-gradient(135deg, #1e1b4b 0%, #6d28d9 55%, #f0abfc 100%)",
  meadow: "linear-gradient(135deg, #14532d 0%, #16a34a 55%, #d9f99d 100%)",
  ember: "linear-gradient(135deg, #431407 0%, #ea580c 55%, #fde68a 100%)",
};
