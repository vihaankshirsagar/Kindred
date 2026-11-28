import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { config } from "dotenv";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

config({ path: ".env.local", quiet: true });

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

async function reachable() {
  if (!URL || !ANON || !SERVICE) return false;
  try {
    const r = await fetch(`${URL}/auth/v1/health`, { headers: { apikey: ANON } });
    return r.ok;
  } catch {
    return false;
  }
}
const enabled = await reachable();

type Client = SupabaseClient<Database>;
const run = Date.now().toString(36);
const PASSWORD = "Kindred-test-1";
const admin = enabled ? createClient<Database>(URL, SERVICE, { auth: { persistSession: false } }) : (null as unknown as Client);
const created: string[] = [];

async function makeUser(name: string): Promise<{ id: string; sb: Client }> {
  const email = `${name.toLowerCase()}-${run}@kindred.test`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { display_name: name },
  });
  if (error) throw error;
  created.push(data.user.id);
  const sb = createClient<Database>(URL, ANON, { auth: { persistSession: false } });
  const { error: e2 } = await sb.auth.signInWithPassword({ email, password: PASSWORD });
  if (e2) throw e2;
  return { id: data.user.id, sb };
}

const baseRequest = {
  title: "Help me understand forces",
  description: "I have a physics test soon and I do not understand Newton's second law at all.",
  category: "education",
  skills_needed: ["physics"],
  formats: ["online"],
  availability: ["weekday_evenings"],
};

async function postRequest(u: { id: string; sb: Client }, overrides: Partial<typeof baseRequest> = {}) {
  const { data, error } = await u.sb
    .from("help_requests")
    .insert({ ...baseRequest, ...overrides, requester_id: u.id })
    .select("*")
    .single();
  if (error) throw error;
  return data;
}

async function runExchange(requester: { id: string; sb: Client }, helper: { id: string; sb: Client }, hours = 1) {
  const req = await postRequest(requester);
  const { data: matchId, error: e1 } = await helper.sb.rpc("offer_help", { p_request_id: req.id, p_message: "I can help" });
  expect(e1).toBeNull();
  const { data: interactionId, error: e2 } = await requester.sb.rpc("accept_match", { p_match_id: matchId! });
  expect(e2).toBeNull();
  const { error: e3 } = await helper.sb.rpc("mark_helper_complete", { p_interaction_id: interactionId!, p_hours: hours });
  expect(e3).toBeNull();
  const { data: connId, error: e4 } = await requester.sb.rpc("confirm_completion", { p_interaction_id: interactionId! });
  expect(e4).toBeNull();
  return { req, matchId: matchId!, interactionId: interactionId!, connId: connId! };
}

describe.skipIf(!enabled)("Supabase integration", () => {
  let alex: { id: string; sb: Client };
  let sarah: { id: string; sb: Client };
  let daniel: { id: string; sb: Client };
  let casey: { id: string; sb: Client };
  const anon = enabled ? createClient<Database>(URL, ANON, { auth: { persistSession: false } }) : (null as unknown as Client);

  beforeAll(async () => {
    [alex, sarah, daniel, casey] = await Promise.all([makeUser("Alex"), makeUser("Sarah"), makeUser("Daniel"), makeUser("Casey")]);
  });

  afterAll(async () => {
    for (const id of created) await admin.auth.admin.deleteUser(id);
  });

  describe("authentication & profiles", () => {
    it("creates a profile row for every new auth user", async () => {
      const { data } = await alex.sb.from("profiles").select("display_name, is_admin, onboarded").eq("id", alex.id).single();
      expect(data).toEqual({ display_name: "Alex", is_admin: false, onboarded: false });
    });

    it("lets a user update their own profile but not privileged columns", async () => {
      const ok = await alex.sb.from("profiles").update({ bio: "Learning physics" }).eq("id", alex.id);
      expect(ok.error).toBeNull();
      const escalate = await alex.sb.from("profiles").update({ is_admin: true }).eq("id", alex.id);
      expect(escalate.error?.code).toBe("42501");
      const other = await alex.sb.from("profiles").update({ bio: "hacked" }).eq("id", sarah.id).select();
      expect(other.data).toEqual([]);
    });

    it("rejects sign-in with a wrong password", async () => {
      const c = createClient<Database>(URL, ANON, { auth: { persistSession: false } });
      const { error } = await c.auth.signInWithPassword({ email: `alex-${run}@kindred.test`, password: "nope-1234" });
      expect(error).not.toBeNull();
    });
  });

  describe("unauthorized access", () => {
    it("blocks anonymous reads of member data but allows the public catalog", async () => {
      const skills = await anon.from("skills").select("slug").limit(1);
      expect(skills.data?.length).toBe(1);
      const profiles = await anon.from("profiles").select("id").limit(1);
      expect(profiles.error?.code).toBe("42501");
      const requests = await anon.from("help_requests").select("id").limit(1);
      expect(requests.error?.code).toBe("42501");
      const rpc = await anon.rpc("get_community_impact");
      expect(rpc.error).not.toBeNull();
    });

    it("prevents posting a request as someone else", async () => {
      const { error } = await alex.sb.from("help_requests").insert({ ...baseRequest, requester_id: sarah.id });
      expect(error).not.toBeNull();
    });

    it("prevents changing request status directly", async () => {
      const req = await postRequest(alex);
      const { error } = await alex.sb.from("help_requests").update({ status: "completed" }).eq("id", req.id);
      expect(error?.code).toBe("42501");
      await alex.sb.rpc("cancel_request", { p_request_id: req.id });
    });

    it("rejects unknown skills", async () => {
      await expect(postRequest(alex, { skills_needed: ["underwater-basket-weaving"] })).rejects.toMatchObject({ code: "22023" });
    });

    it("blocks non-admins from moderation", async () => {
      const { error } = await alex.sb.rpc("admin_resolve_report", { p_report_id: crypto.randomUUID(), p_action: "dismiss" });
      expect(error?.code).toBe("42501");
    });
  });

  describe("requests, offers & listing", () => {
    it("shows a new request to other members", async () => {
      const req = await postRequest(alex, { title: "Listing visibility check" });
      const { data } = await sarah.sb.from("help_requests").select("id, title, status").eq("id", req.id).single();
      expect(data).toMatchObject({ title: "Listing visibility check", status: "open" });
      await alex.sb.rpc("cancel_request", { p_request_id: req.id });
    });

    it("lets helpers publish offers", async () => {
      const { data, error } = await sarah.sb
        .from("help_offers")
        .insert({
          helper_id: sarah.id,
          title: "Physics tutoring",
          description: "Happy to explain mechanics and forces.",
          category: "education",
          skills: ["physics"],
          formats: ["online"],
          availability: ["weekday_evenings"],
          max_hours_per_week: 2,
        })
        .select("id, active")
        .single();
      expect(error).toBeNull();
      expect(data?.active).toBe(true);
      const { data: seen } = await alex.sb.from("help_offers").select("id").eq("id", data!.id);
      expect(seen).toHaveLength(1);
    });
  });

  describe("help exchange lifecycle", () => {
    it("moves open -> matched -> accepted -> in_progress -> completed", async () => {
      const req = await postRequest(alex);
      const { data: matchId } = await sarah.sb.rpc("offer_help", { p_request_id: req.id });
      expect((await alex.sb.from("help_requests").select("status").eq("id", req.id).single()).data?.status).toBe("matched");

      const own = await alex.sb.rpc("offer_help", { p_request_id: req.id });
      expect(own.error?.message).toMatch(/own request/);
      const again = await sarah.sb.rpc("offer_help", { p_request_id: req.id });
      expect(again.error?.message).toMatch(/already responded/);

      const { data: interactionId } = await alex.sb.rpc("accept_match", { p_match_id: matchId! });
      expect((await alex.sb.from("help_requests").select("status").eq("id", req.id).single()).data?.status).toBe("accepted");

      expect((await alex.sb.rpc("mark_helper_complete", { p_interaction_id: interactionId!, p_hours: 1 })).error).not.toBeNull();

      await sarah.sb.rpc("start_interaction", { p_interaction_id: interactionId! });
      expect((await alex.sb.from("help_requests").select("status").eq("id", req.id).single()).data?.status).toBe("in_progress");

      expect((await alex.sb.rpc("confirm_completion", { p_interaction_id: interactionId! })).error?.message).toMatch(/mark this as done first/);

      await sarah.sb.rpc("mark_helper_complete", { p_interaction_id: interactionId!, p_hours: 1.5 });
      expect((await sarah.sb.rpc("confirm_completion", { p_interaction_id: interactionId! })).error).not.toBeNull();
      const { error } = await alex.sb.rpc("confirm_completion", { p_interaction_id: interactionId! });
      expect(error).toBeNull();

      const final = await alex.sb.from("help_requests").select("status, completed_at").eq("id", req.id).single();
      expect(final.data?.status).toBe("completed");
      expect(final.data?.completed_at).not.toBeNull();
      expect((await alex.sb.rpc("confirm_completion", { p_interaction_id: interactionId! })).error).not.toBeNull();
    });

    it("prevents duplicate acceptance, including concurrent attempts", async () => {
      const req = await postRequest(alex);
      const { data: m1 } = await sarah.sb.rpc("offer_help", { p_request_id: req.id });
      const { data: m2 } = await daniel.sb.rpc("offer_help", { p_request_id: req.id });
      const results = await Promise.all([
        alex.sb.rpc("accept_match", { p_match_id: m1! }),
        alex.sb.rpc("accept_match", { p_match_id: m2! }),
      ]);
      expect(results.filter((r) => r.error === null)).toHaveLength(1);
      const { data: matches } = await alex.sb.from("matches").select("status").eq("request_id", req.id);
      expect(matches?.filter((m) => m.status === "accepted")).toHaveLength(1);
      expect(matches?.filter((m) => m.status === "closed")).toHaveLength(1);
      const { count } = await admin.from("help_interactions").select("id", { count: "exact", head: true }).eq("request_id", req.id);
      expect(count).toBe(1);
      await alex.sb.rpc("cancel_request", { p_request_id: req.id });
    });

    it("supports invitations, declines and withdrawals", async () => {
      const req = await postRequest(alex);
      const { error: inv } = await alex.sb.rpc("invite_helper", { p_request_id: req.id, p_helper_id: casey.id, p_score: 80 });
      expect(inv).toBeNull();
      const { data: m } = await casey.sb.from("matches").select("id, status").eq("request_id", req.id).single();
      expect(m?.status).toBe("invited");
      await casey.sb.rpc("respond_to_invitation", { p_match_id: m!.id, p_accept: false });
      expect((await alex.sb.from("help_requests").select("status").eq("id", req.id).single()).data?.status).toBe("open");

      const { data: offerId } = await sarah.sb.rpc("offer_help", { p_request_id: req.id });
      await alex.sb.rpc("decline_match", { p_match_id: offerId! });
      expect((await sarah.sb.from("matches").select("status").eq("id", offerId!).single()).data?.status).toBe("declined");

      const { data: dId } = await daniel.sb.rpc("offer_help", { p_request_id: req.id });
      await alex.sb.rpc("accept_match", { p_match_id: dId! });
      const { error: w } = await daniel.sb.rpc("withdraw_match", { p_match_id: dId! });
      expect(w).toBeNull();
      expect((await alex.sb.from("help_requests").select("status").eq("id", req.id).single()).data?.status).toBe("open");
      await alex.sb.rpc("cancel_request", { p_request_id: req.id });
    });

    it("allows one piece of feedback per person per exchange", async () => {
      const { interactionId } = await runExchange(casey, daniel);
      expect((await casey.sb.rpc("leave_feedback", { p_interaction_id: interactionId, p_rating: 5, p_comment: "Thank you!" })).error).toBeNull();
      expect((await casey.sb.rpc("leave_feedback", { p_interaction_id: interactionId, p_rating: 4 })).error?.message).toMatch(/already/);
      expect((await alex.sb.rpc("leave_feedback", { p_interaction_id: interactionId, p_rating: 1 })).error).not.toBeNull();
    });
  });

  describe("kindness ripple & impact", () => {
    let p1: { id: string; sb: Client }, p2: { id: string; sb: Client }, p3: { id: string; sb: Client }, p4: { id: string; sb: Client };
    beforeAll(async () => {
      [p1, p2, p3, p4] = await Promise.all([makeUser("Rin"), makeUser("Sol"), makeUser("Tay"), makeUser("Uma")]);
    });

    it("links a recipient's later help to the help they received", async () => {
      const first = await runExchange(p2, p1, 2);
      const second = await runExchange(p3, p2, 1);
      const third = await runExchange(p4, p3, 0.5);

      const { data: rows } = await p1.sb
        .from("kindness_connections")
        .select("id, helper_id, recipient_id, parent_id, root_id, depth")
        .in("id", [first.connId, second.connId, third.connId]);
      const byId = new Map(rows!.map((r) => [r.id, r]));
      expect(byId.get(first.connId)).toMatchObject({ parent_id: null, root_id: first.connId, depth: 0 });
      expect(byId.get(second.connId)).toMatchObject({ parent_id: first.connId, root_id: first.connId, depth: 1 });
      expect(byId.get(third.connId)).toMatchObject({ parent_id: second.connId, root_id: first.connId, depth: 2 });

      const { data: notes } = await p1.sb.from("notifications").select("type").eq("type", "ripple_extended");
      expect(notes!.length).toBeGreaterThanOrEqual(2);
    });

    it("calculates personal impact from real records", async () => {
      const { data: i1 } = await p1.sb.rpc("get_user_impact", { p_user: p1.id });
      expect(i1).toMatchObject({
        people_helped: 1,
        requests_completed: 1,
        hours_contributed: 2,
        skills_shared: 1,
        chains_started: 1,
        ripple_reach: 2,
        paid_forward: false,
      });
      const { data: i2 } = await p2.sb.rpc("get_user_impact", { p_user: p2.id });
      expect(i2).toMatchObject({ people_helped: 1, help_received: 1, chains_started: 0, ripple_reach: 1, paid_forward: true });
    });

    it("reports community totals that include the new chain", async () => {
      const { data } = await p1.sb.rpc("get_community_impact");
      const c = data as { completed_exchanges: number; longest_chain: number; ripple_chains: number };
      expect(c.completed_exchanges).toBeGreaterThanOrEqual(3);
      expect(c.longest_chain).toBeGreaterThanOrEqual(3);
      expect(c.ripple_chains).toBeGreaterThanOrEqual(1);
    });
  });

  describe("privacy boundaries", () => {
    it("keeps notifications private to their owner", async () => {
      const { data } = await alex.sb.from("notifications").select("user_id");
      expect(data!.every((n) => n.user_id === alex.id)).toBe(true);
      const { data: theirs } = await alex.sb.from("notifications").select("id").eq("user_id", sarah.id);
      expect(theirs).toEqual([]);
    });

    it("hides interactions and message threads from non-participants", async () => {
      const req = await postRequest(alex);
      const { data: m } = await sarah.sb.rpc("offer_help", { p_request_id: req.id });
      const { data: interactionId } = await alex.sb.rpc("accept_match", { p_match_id: m! });
      const sent = await sarah.sb.from("interaction_messages").insert({ interaction_id: interactionId!, author_id: sarah.id, body: "Tuesday 6pm?" });
      expect(sent.error).toBeNull();
      expect((await alex.sb.from("interaction_messages").select("body").eq("interaction_id", interactionId!)).data).toHaveLength(1);
      expect((await casey.sb.from("interaction_messages").select("body").eq("interaction_id", interactionId!)).data).toEqual([]);
      expect((await casey.sb.from("help_interactions").select("id").eq("id", interactionId!)).data).toEqual([]);
      const intrude = await casey.sb.from("interaction_messages").insert({ interaction_id: interactionId!, author_id: casey.id, body: "hi" });
      expect(intrude.error).not.toBeNull();
      await alex.sb.rpc("cancel_request", { p_request_id: req.id });
    });

    it("hides private profiles except from people they are matched with", async () => {
      await daniel.sb.from("profiles").update({ visibility: "private" }).eq("id", daniel.id);
      expect((await casey.sb.from("profiles").select("id").eq("id", daniel.id)).data).toHaveLength(1);
      const stranger = await makeUser("Stranger");
      expect((await stranger.sb.from("profiles").select("id").eq("id", daniel.id)).data).toEqual([]);
      const invite = await (await postRequest(stranger)).id;
      const { error } = await stranger.sb.rpc("invite_helper", { p_request_id: invite, p_helper_id: daniel.id });
      expect(error?.message).toMatch(/not available/);
      await daniel.sb.from("profiles").update({ visibility: "community" }).eq("id", daniel.id);
    });

    it("hides a blocker's requests from the blocked user and stops offers", async () => {
      const req = await postRequest(casey, { title: "Blocked visibility check" });
      await casey.sb.from("blocks").insert({ blocker_id: casey.id, blocked_id: alex.id });
      expect((await alex.sb.from("help_requests").select("id").eq("id", req.id)).data).toEqual([]);
      expect((await alex.sb.rpc("offer_help", { p_request_id: req.id })).error).not.toBeNull();
      expect((await alex.sb.from("blocks").select("*")).data).toEqual([]);
      await casey.sb.from("blocks").delete().eq("blocked_id", alex.id);
      await casey.sb.rpc("cancel_request", { p_request_id: req.id });
    });
  });

  describe("moderation", () => {
    it("auto-hides content after three distinct reports", async () => {
      const req = await postRequest(alex, { title: "Moderation check request" });
      for (const u of [sarah, daniel, casey]) {
        const { error } = await u.sb.rpc("submit_report", { p_target_type: "request", p_target_id: req.id, p_reason: "spam" });
        expect(error).toBeNull();
      }
      expect((await admin.from("help_requests").select("moderation_status").eq("id", req.id).single()).data?.moderation_status).toBe("flagged");
      const reporter2 = await makeUser("Viewer");
      expect((await reporter2.sb.from("help_requests").select("id").eq("id", req.id)).data).toEqual([]);
      expect((await alex.sb.from("help_requests").select("id").eq("id", req.id)).data).toHaveLength(1);
      expect((await alex.sb.rpc("submit_report", { p_target_type: "request", p_target_id: req.id, p_reason: "spam" })).error?.message).toMatch(/yourself/);
    });
  });
});

describe.skipIf(enabled)("Supabase integration (skipped)", () => {
  it("needs a running Supabase stack and .env.local", () => {
    expect(enabled).toBe(false);
  });
});
