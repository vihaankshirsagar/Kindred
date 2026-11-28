import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient, isSupabaseConfigured, type ServerClient } from "./supabase/server";
import type { Database } from "./database.types";
import type { Availability, Category, CommunityGroup, Format, Skill } from "./constants";
import { rankHelpers, rankRequestsForHelper, type HelperCandidate, type MatchableRequest } from "./matching";
import type { ConnectionRow, ProfileLite } from "./ripple";

export type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
export type RequestRow = Database["public"]["Tables"]["help_requests"]["Row"];
export type OfferRow = Database["public"]["Tables"]["help_offers"]["Row"];
export type MatchRow = Database["public"]["Tables"]["matches"]["Row"];
export type InteractionRow = Database["public"]["Tables"]["help_interactions"]["Row"];
export type NotificationRow = Database["public"]["Tables"]["notifications"]["Row"];
export type PersonLite = Pick<ProfileRow, "id" | "display_name" | "avatar_hue" | "is_demo" | "avatar_path">;

const PERSON = "id, display_name, avatar_hue, is_demo, avatar_path";

export type UserImpact = {
  people_helped: number;
  requests_completed: number;
  help_received: number;
  help_offered: number;
  active_offers: number;
  hours_contributed: number;
  skills_shared: number;
  chains_started: number;
  ripple_reach: number;
  paid_forward: boolean;
};

export type CommunityImpact = {
  members: number;
  demo_members: number;
  completed_exchanges: number;
  demo_exchanges: number;
  people_helped: number;
  active_helpers: number;
  hours_contributed: number;
  open_requests: number;
  active_offers: number;
  ripple_chains: number;
  longest_chain: number;
  by_category: Partial<Record<Category, number>>;
  weekly: { week: string; count: number }[];
};

export const getViewer = cache(async () => {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (!profile) return null;
  return { user: { id: user.id, email: user.email ?? "" }, profile, supabase };
});

export type Viewer = NonNullable<Awaited<ReturnType<typeof getViewer>>>;

export async function requireViewer(opts: { allowUnonboarded?: boolean } = {}): Promise<Viewer> {
  if (!isSupabaseConfigured()) redirect("/setup");
  const viewer = await getViewer();
  if (!viewer) redirect("/login");
  if (!opts.allowUnonboarded && !viewer.profile.onboarded) redirect("/onboarding");
  return viewer;
}

export const getCatalog = cache(async (supabase?: ServerClient) => {
  const sb = supabase ?? (await createClient());
  const [{ data: skills }, { data: groups }] = await Promise.all([
    sb.from("skills").select("id, slug, name, category").order("name"),
    sb.from("community_groups").select("id, slug, name, description").order("created_at"),
  ]);
  return { skills: (skills ?? []) as Skill[], groups: (groups ?? []) as CommunityGroup[] };
});

export async function getUserSkills(supabase: ServerClient, userId: string): Promise<Skill[]> {
  const { data } = await supabase.from("user_skills").select("skill:skills(id, slug, name, category)").eq("user_id", userId);
  return (data ?? []).map((r) => r.skill).filter(Boolean) as Skill[];
}

export type RequestWithPerson = RequestRow & { requester: PersonLite | null };

export async function listRequests(
  supabase: ServerClient,
  opts: { status?: "active" | "all"; category?: string; categories?: string[]; formats?: string[]; sort?: string; q?: string; requesterId?: string; limit?: number } = {},
): Promise<RequestWithPerson[]> {
  let query = supabase
    .from("help_requests")
    .select(`*, requester:profiles!help_requests_requester_id_fkey(${PERSON})`)
    .order("created_at", { ascending: opts.sort === "oldest" })
    .limit(opts.limit ?? 60);
  if (opts.categories?.length) query = query.in("category", opts.categories);
  if (opts.formats?.length) query = query.overlaps("formats", opts.formats);
  if (opts.requesterId) query = query.eq("requester_id", opts.requesterId);
  else query = query.eq("moderation_status", "visible");
  if (opts.status !== "all") query = query.in("status", ["open", "matched"]);
  if (opts.category && opts.category !== "all") query = query.eq("category", opts.category);
  if (opts.q) {
    const term = opts.q.replace(/[%_,()]/g, " ").trim().slice(0, 80);
    if (term) query = query.or(`title.ilike.%${term}%,description.ilike.%${term}%`);
  }
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as RequestWithPerson[];
  if (opts.sort === "soon") {
    const rank: Record<string, number> = { high: 0, normal: 1, low: 2 };
    rows.sort((x, y) => (rank[x.urgency] ?? 1) - (rank[y.urgency] ?? 1));
  }
  return rows;
}

export type MatchWithHelper = MatchRow & { helper: PersonLite | null };

export async function getRequestDetail(supabase: ServerClient, id: string) {
  const { data: request } = await supabase
    .from("help_requests")
    .select(`*, requester:profiles!help_requests_requester_id_fkey(${PERSON}), group:community_groups(name)`)
    .eq("id", id)
    .maybeSingle();
  if (!request) return null;
  const [{ data: matches }, { data: interactions }] = await Promise.all([
    supabase
      .from("matches")
      .select(`*, helper:profiles!matches_helper_id_fkey(${PERSON})`)
      .eq("request_id", id)
      .order("created_at"),
    supabase.from("help_interactions").select("*").eq("request_id", id).order("created_at", { ascending: false }),
  ]);
  const interaction = (interactions ?? []).find((i) => i.status !== "cancelled") ?? null;
  const { data: feedback } = interaction
    ? await supabase.from("feedback").select("*").eq("interaction_id", interaction.id)
    : { data: [] };
  return {
    request: request as RequestWithPerson & { group: { name: string } | null },
    matches: (matches ?? []) as MatchWithHelper[],
    interaction,
    feedback: feedback ?? [],
  };
}

export function toMatchable(r: RequestRow): MatchableRequest {
  return {
    id: r.id,
    requesterId: r.requester_id,
    category: r.category as Category,
    skills: r.skills_needed,
    formats: r.formats as Format[],
    availability: r.availability as Availability[],
    communityGroupId: r.community_group_id,
  };
}

export async function loadHelperCandidates(supabase: ServerClient, groups: CommunityGroup[]): Promise<HelperCandidate[]> {
  const { data, error } = await supabase
    .from("profiles")
    .select(
      "id, display_name, availability, formats, community_group_id, intent, user_skills(skill:skills(slug, name, category)), help_offers(id, category, skills, active, moderation_status)",
    )
    .eq("visibility", "community")
    .eq("onboarded", true)
    .neq("intent", "request")
    .limit(300);
  if (error) throw new Error(error.message);
  const { skills: catalog } = await getCatalog(supabase);
  const bySlug = new Map(catalog.map((s) => [s.slug, s]));
  const groupName = new Map(groups.map((g) => [g.id, g.name]));

  return (data ?? []).map((p) => {
    const offers = (p.help_offers ?? []).filter((o) => o.active && o.moderation_status === "visible");
    const skillMap = new Map<string, { slug: string; name: string; category: Category }>();
    for (const us of p.user_skills ?? []) {
      if (us.skill) skillMap.set(us.skill.slug, us.skill as { slug: string; name: string; category: Category });
    }
    for (const o of offers) {
      for (const slug of o.skills) {
        const s = bySlug.get(slug);
        if (s) skillMap.set(slug, { slug, name: s.name, category: s.category });
      }
    }
    return {
      id: p.id,
      displayName: p.display_name,
      skills: [...skillMap.values()],
      offerCategories: offers.map((o) => o.category as Category),
      formats: p.formats as Format[],
      availability: p.availability as Availability[],
      communityGroupId: p.community_group_id,
      communityGroupName: p.community_group_id ? (groupName.get(p.community_group_id) ?? null) : null,
      activeOfferId: offers[0]?.id ?? null,
    };
  });
}

export async function recommendHelpers(supabase: ServerClient, request: RequestRow, excludeIds: string[] = [], limit = 6) {
  const { groups } = await getCatalog(supabase);
  const candidates = await loadHelperCandidates(supabase, groups);
  return rankHelpers(toMatchable(request), candidates, { exclude: excludeIds, limit });
}

export async function opportunitiesFor(supabase: ServerClient, viewer: Viewer, limit = 4) {
  const { groups } = await getCatalog(supabase);
  const [candidates, requests] = await Promise.all([
    loadHelperCandidates(supabase, groups),
    listRequests(supabase, { limit: 100 }),
  ]);
  let me = candidates.find((c) => c.id === viewer.profile.id);
  if (!me) {
    const skills = await getUserSkills(supabase, viewer.profile.id);
    me = {
      id: viewer.profile.id,
      displayName: viewer.profile.display_name,
      skills,
      offerCategories: [],
      formats: viewer.profile.formats as Format[],
      availability: viewer.profile.availability as Availability[],
      communityGroupId: viewer.profile.community_group_id,
    };
  }
  const open = requests.filter((r) => r.requester_id !== viewer.profile.id);
  const ranked = rankRequestsForHelper(me, open.map(toMatchable), { limit });
  const byId = new Map(open.map((r) => [r.id, r]));
  return ranked.map((x) => ({ ...x, request: byId.get(x.requestId)! }));
}

export type OfferWithPerson = OfferRow & { helper: PersonLite | null };

export async function listOffers(supabase: ServerClient, opts: { helperId?: string; category?: string } = {}) {
  let query = supabase
    .from("help_offers")
    .select(`*, helper:profiles!help_offers_helper_id_fkey(${PERSON})`)
    .order("created_at", { ascending: false })
    .limit(60);
  if (opts.helperId) query = query.eq("helper_id", opts.helperId);
  else query = query.eq("active", true).eq("moderation_status", "visible");
  if (opts.category && opts.category !== "all") query = query.eq("category", opts.category);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as OfferWithPerson[];
}

export async function activeCommitments(supabase: ServerClient, userId: string) {
  const { data } = await supabase
    .from("help_interactions")
    .select(
      `*, request:help_requests(id, title, category), requester:profiles!help_interactions_requester_id_fkey(${PERSON}), helper:profiles!help_interactions_helper_id_fkey(${PERSON})`,
    )
    .or(`helper_id.eq.${userId},requester_id.eq.${userId}`)
    .in("status", ["accepted", "in_progress", "awaiting_confirmation"])
    .order("created_at", { ascending: false });
  return (data ?? []) as (InteractionRow & {
    request: { id: string; title: string; category: string } | null;
    requester: PersonLite | null;
    helper: PersonLite | null;
  })[];
}

export async function pendingInvitations(supabase: ServerClient, userId: string) {
  const { data } = await supabase
    .from("matches")
    .select("*, request:help_requests(id, title, category, status)")
    .eq("helper_id", userId)
    .in("status", ["invited", "offered"])
    .order("created_at", { ascending: false });
  return (data ?? []) as (MatchRow & { request: { id: string; title: string; category: string; status: string } | null })[];
}

export async function recentConnections(supabase: ServerClient, limit = 6) {
  const { data } = await supabase
    .from("kindness_connections")
    .select(
      `id, category, created_at, depth, parent_id, helper:profiles!kindness_connections_helper_id_fkey(${PERSON}), recipient:profiles!kindness_connections_recipient_id_fkey(${PERSON})`,
    )
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []) as unknown as {
    id: string;
    category: Category | null;
    created_at: string;
    depth: number;
    parent_id: string | null;
    helper: PersonLite | null;
    recipient: PersonLite | null;
  }[];
}

export async function getNotifications(supabase: ServerClient, limit = 50) {
  const { data } = await supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(limit);
  return (data ?? []) as NotificationRow[];
}

export async function unreadCount(supabase: ServerClient) {
  const { count } = await supabase.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null);
  return count ?? 0;
}

export async function getUserImpact(supabase: ServerClient, userId: string): Promise<UserImpact | null> {
  const { data, error } = await supabase.rpc("get_user_impact", { p_user: userId });
  if (error) throw new Error(error.message);
  return (data as UserImpact | null) ?? null;
}

export async function getCommunityImpact(supabase: ServerClient): Promise<CommunityImpact> {
  const { data, error } = await supabase.rpc("get_community_impact");
  if (error) throw new Error(error.message);
  return data as unknown as CommunityImpact;
}

export async function getRippleData(supabase: ServerClient) {
  const { data: rows, error } = await supabase
    .from("kindness_connections")
    .select("id, helper_id, recipient_id, parent_id, root_id, depth, category, created_at")
    .order("created_at", { ascending: true })
    .limit(1500);
  if (error) throw new Error(error.message);
  const ids = [...new Set((rows ?? []).flatMap((r) => [r.helper_id, r.recipient_id]))];
  const profiles = new Map<string, ProfileLite>();
  for (let i = 0; i < ids.length; i += 200) {
    const { data } = await supabase.from("profiles").select(PERSON).in("id", ids.slice(i, i + 200));
    for (const p of data ?? []) profiles.set(p.id, p);
  }
  return { rows: (rows ?? []) as ConnectionRow[], profiles };
}
