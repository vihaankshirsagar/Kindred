"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient, isSupabaseConfigured, supabaseEnv } from "./supabase/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { demoEmail, demoPassword, isDemoLoginEnabled, serverSecretKey } from "./demo";
import { analyzeHelpRequest, type AnalysisResult } from "./ai";
import { getCatalog, getViewer, recommendHelpers } from "./data";
import {
  feedbackSchema,
  findContactInfo,
  looksLikeStreetAddress,
  formBool,
  formList,
  formString,
  loginSchema,
  offerSchema,
  profileSchema,
  reportSchema,
  requestSchema,
  signupSchema,
  toFieldErrors,
  type FieldErrors,
  isSafeRedirectPath,
} from "./validation";

export type ActionState = {
  ok?: boolean;
  error?: string;
  message?: string;
  fieldErrors?: FieldErrors;
};

const GENERIC_ERROR = "That didn't go through. Try again in a moment.";

function friendly(error: { message?: string; code?: string } | null): string {
  if (!error) return GENERIC_ERROR;
  if (error.code && ["P0001", "P0002", "22023"].includes(error.code) && error.message) return error.message;
  if (error.code === "23505") return "That has already been done.";
  if (error.code === "42501") return "You don't have permission to do that.";
  return GENERIC_ERROR;
}

async function appOrigin() {
  if (process.env.NEXT_PUBLIC_APP_URL) return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  const h = await headers();
  return h.get("origin") ?? "http://localhost:3000";
}

function safeNext(next: string | null | undefined, fallback = "/dashboard") {
  return isSafeRedirectPath(next) ? next : fallback;
}

async function signedIn() {
  const viewer = await getViewer();
  if (!viewer) throw new Error("Not signed in");
  return viewer;
}

export async function signUpAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured()) return { error: "Supabase is not configured yet." };
  const parsed = signupSchema.safeParse({
    display_name: formString(fd, "display_name"),
    email: formString(fd, "email"),
    password: formString(fd, "password"),
    agree: formBool(fd, "agree"),
  });
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { display_name: parsed.data.display_name },
      emailRedirectTo: `${await appOrigin()}/auth/callback?next=/onboarding`,
    },
  });
  if (error) return { error: error.message.includes("registered") ? "An account with this email already exists." : error.message };
  if (!data.session) return { ok: true, message: "Check your inbox to confirm your email, then sign in." };
  redirect("/onboarding");
}

export async function signInAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured()) return { error: "Supabase is not configured yet." };
  const parsed = loginSchema.safeParse({ email: formString(fd, "email"), password: formString(fd, "password") });
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: "Email or password is incorrect." };
  redirect(safeNext(formString(fd, "next")));
}

export async function demoSignInAction() {
  const env = supabaseEnv();
  if (!env || !isDemoLoginEnabled()) redirect("/login?error=demo");
  const email = demoEmail();
  const password = demoPassword();
  const supabase = await createClient();
  if (password) {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      console.error(`Demo sign-in failed for ${email}: ${error.message}`);
      redirect("/login?error=demo");
    }
    redirect("/dashboard?demo=1");
  }
  const admin = createAdminClient(env.url, serverSecretKey(), { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email });
  const tokenHash = data?.properties?.hashed_token;
  if (error || !tokenHash) {
    console.error(`Demo sign-in link failed for ${email}: ${error?.message ?? "no token"}`);
    redirect("/login?error=demo");
  }
  const { error: verifyError } = await supabase.auth.verifyOtp({ type: "email", token_hash: tokenHash });
  if (verifyError) {
    console.error(`Demo sign-in verify failed for ${email}: ${verifyError.message}`);
    redirect("/login?error=demo");
  }
  redirect("/dashboard?demo=1");
}

export async function signOutAction() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}

export async function forgotPasswordAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured()) return { error: "Supabase is not configured yet." };
  const email = formString(fd, "email").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { fieldErrors: { email: "Enter a valid email address." } };
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await appOrigin()}/auth/callback?next=/reset-password`,
  });
  return { ok: true, message: "If an account exists for that email, a reset link is on its way." };
}

export async function resetPasswordAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const password = formString(fd, "password");
  const parsed = signupSchema.shape.password.safeParse(password);
  if (!parsed.success) return { fieldErrors: { password: parsed.error.issues[0].message } };
  if (password !== formString(fd, "confirm")) return { fieldErrors: { confirm: "Passwords don't match." } };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: "Your reset link has expired. Please request a new one." };
  redirect("/dashboard?reset=1");
}

export async function saveProfileAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const viewer = await signedIn();
  const parsed = profileSchema.safeParse({
    display_name: formString(fd, "display_name"),
    bio: formString(fd, "bio"),
    intent: formString(fd, "intent"),
    interests: formList(fd, "interests"),
    availability: formList(fd, "availability"),
    formats: formList(fd, "formats"),
    community_group_id: formString(fd, "community_group_id"),
    visibility: formString(fd, "visibility") || "community",
    show_history: fd.has("show_history_present") ? formBool(fd, "show_history") : true,
    skills: formList(fd, "skills"),
    pronouns: fd.has("pronouns") ? formString(fd, "pronouns") : viewer.profile.pronouns,
    headline: fd.has("headline") ? formString(fd, "headline") : viewer.profile.headline,
    banner: fd.has("banner") ? formString(fd, "banner") : viewer.profile.banner,
    avatar_hue: fd.has("avatar_hue") ? formString(fd, "avatar_hue") : viewer.profile.avatar_hue,
    avatar_path: fd.has("avatar_path") ? formString(fd, "avatar_path") || null : viewer.profile.avatar_path,
  });
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };
  if (parsed.data.avatar_path && !parsed.data.avatar_path.startsWith(`${viewer.profile.id}/`)) {
    return { error: "That picture couldn't be saved. Try uploading it again." };
  }
  const { skills, ...profile } = parsed.data;
  const supabase = viewer.supabase;

  const { error } = await supabase
    .from("profiles")
    .update({ ...profile, onboarded: true })
    .eq("id", viewer.profile.id);
  if (error) return { error: friendly(error) };

  const { skills: catalog } = await getCatalog(supabase);
  const ids = catalog.filter((s) => skills.includes(s.slug)).map((s) => s.id);
  const { error: delErr } = await supabase.from("user_skills").delete().eq("user_id", viewer.profile.id);
  if (delErr) return { error: friendly(delErr) };
  if (ids.length) {
    const { error: insErr } = await supabase
      .from("user_skills")
      .insert(ids.map((skill_id) => ({ user_id: viewer.profile.id, skill_id })));
    if (insErr) return { error: friendly(insErr) };
  }

  revalidatePath("/", "layout");
  if (formString(fd, "mode") === "onboarding") redirect("/dashboard?welcome=1");
  return { ok: true, message: "Profile saved." };
}

const DRAFT_LIMIT = 8;
const DRAFT_WINDOW_MS = 10 * 60 * 1000;
const draftLog = new Map<string, number[]>();

function allowDraft(userId: string) {
  const now = Date.now();
  const recent = (draftLog.get(userId) ?? []).filter((t) => now - t < DRAFT_WINDOW_MS);
  if (recent.length >= DRAFT_LIMIT) {
    draftLog.set(userId, recent);
    return false;
  }
  recent.push(now);
  draftLog.set(userId, recent);
  if (draftLog.size > 5000) draftLog.clear();
  return true;
}

export async function analyzeRequestAction(
  text: string,
): Promise<{ ok: true; result: AnalysisResult } | { ok: false; error: string }> {
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: "Please sign in first." };
  const clean = (text ?? "").trim();
  if (clean.length < 15) return { ok: false, error: "Write at least a sentence so there's something to work with." };
  if (clean.length > 3000) return { ok: false, error: "Please keep it under 3000 characters." };
  if (!allowDraft(viewer.profile.id)) return { ok: false, error: "That's a lot of drafts in a short time. Wait a few minutes, or fill in the form yourself." };
  const { skills } = await getCatalog(viewer.supabase);
  return { ok: true, result: await analyzeHelpRequest(clean, skills) };
}

export async function createRequestAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const viewer = await signedIn();
  const parsed = requestSchema.safeParse({
    title: formString(fd, "title"),
    description: formString(fd, "description"),
    category: formString(fd, "category"),
    skills_needed: formList(fd, "skills_needed"),
    tags: formList(fd, "tags"),
    formats: formList(fd, "formats"),
    availability: formList(fd, "availability"),
    urgency: formString(fd, "urgency") || "normal",
    community_group_id: formString(fd, "community_group_id"),
    ai_assisted: formBool(fd, "ai_assisted"),
  });
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };

  const { data, error } = await viewer.supabase
    .from("help_requests")
    .insert({ ...parsed.data, requester_id: viewer.profile.id })
    .select("*")
    .single();
  if (error || !data) return { error: friendly(error) };

  try {
    const top = await recommendHelpers(viewer.supabase, data, [], 5);
    const ids = top.filter((m) => m.score >= 50).map((m) => m.helperId);
    if (ids.length) await viewer.supabase.rpc("notify_opportunities", { p_request_id: data.id, p_helper_ids: ids });
  } catch (e) {
    console.error("[requests] opportunity notifications failed:", (e as Error).message);
  }

  revalidatePath("/requests");
  revalidatePath("/dashboard");
  redirect(`/requests/${data.id}?created=1`);
}

export async function createOfferAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const viewer = await signedIn();
  const parsed = offerSchema.safeParse({
    title: formString(fd, "title"),
    description: formString(fd, "description"),
    category: formString(fd, "category"),
    skills: formList(fd, "skills"),
    formats: formList(fd, "formats"),
    availability: formList(fd, "availability"),
    max_hours_per_week: formString(fd, "max_hours_per_week") || "2",
    community_group_id: formString(fd, "community_group_id"),
  });
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };
  const { error } = await viewer.supabase.from("help_offers").insert({ ...parsed.data, helper_id: viewer.profile.id });
  if (error) return { error: friendly(error) };
  revalidatePath("/offers");
  redirect("/offers?mine=1&created=1");
}

export async function toggleOfferAction(fd: FormData): Promise<void> {
  const viewer = await signedIn();
  await viewer.supabase
    .from("help_offers")
    .update({ active: formString(fd, "active") === "true" })
    .eq("id", formString(fd, "offer_id"))
    .eq("helper_id", viewer.profile.id);
  revalidatePath("/offers");
}

export async function deleteOfferAction(fd: FormData): Promise<void> {
  const viewer = await signedIn();
  await viewer.supabase.from("help_offers").delete().eq("id", formString(fd, "offer_id")).eq("helper_id", viewer.profile.id);
  revalidatePath("/offers");
}

async function lifecycle(
  requestId: string,
  run: (supabase: Awaited<ReturnType<typeof createClient>>) => PromiseLike<{ error: { message?: string; code?: string } | null }>,
  success: string,
): Promise<ActionState> {
  const viewer = await signedIn();
  const { error } = await run(viewer.supabase);
  if (error) return { error: friendly(error) };
  revalidatePath(`/requests/${requestId}`);
  revalidatePath("/dashboard");
  revalidatePath("/requests");
  return { ok: true, message: success };
}

export async function offerHelpAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const requestId = formString(fd, "request_id");
  const message = formString(fd, "message").trim().slice(0, 500);
  return lifecycle(
    requestId,
    (sb) =>
      sb.rpc("offer_help", {
        p_request_id: requestId,
        p_message: message,
        ...(formString(fd, "offer_id") ? { p_offer_id: formString(fd, "offer_id") } : {}),
      }),
    "Offer sent. We'll tell you when they reply.",
  );
}

export async function inviteHelperAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const viewer = await signedIn();
  const requestId = formString(fd, "request_id");
  const helperId = formString(fd, "helper_id");
  const { data: request } = await viewer.supabase.from("help_requests").select("*").eq("id", requestId).maybeSingle();
  if (!request) return { error: "Request not found." };
  const ranked = await recommendHelpers(viewer.supabase, request, [], 50);
  const match = ranked.find((m) => m.helperId === helperId);
  return lifecycle(
    requestId,
    (sb) =>
      sb.rpc("invite_helper", {
        p_request_id: requestId,
        p_helper_id: helperId,
        ...(match ? { p_score: match.score, p_breakdown: match.breakdown } : {}),
      }),
    "Invitation sent.",
  );
}

const idAction =
  (rpc: "accept_match" | "decline_match" | "withdraw_match", param: "p_match_id", key: string, success: string) =>
  async (_prev: ActionState, fd: FormData) =>
    lifecycle(formString(fd, "request_id"), (sb) => sb.rpc(rpc, { [param]: formString(fd, key) } as { p_match_id: string }), success);

export const acceptMatchAction = async (prev: ActionState, fd: FormData) =>
  idAction("accept_match", "p_match_id", "match_id", "Helper accepted. Say hello and agree on a time.")(prev, fd);
export const declineMatchAction = async (prev: ActionState, fd: FormData) =>
  idAction("decline_match", "p_match_id", "match_id", "Offer declined.")(prev, fd);
export const withdrawMatchAction = async (prev: ActionState, fd: FormData) =>
  idAction("withdraw_match", "p_match_id", "match_id", "You've stepped back from this request.")(prev, fd);

export async function respondInvitationAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const accept = formString(fd, "accept") === "true";
  return lifecycle(
    formString(fd, "request_id"),
    (sb) => sb.rpc("respond_to_invitation", { p_match_id: formString(fd, "match_id"), p_accept: accept }),
    accept ? "You're helping. They've been told." : "Invitation declined.",
  );
}

export async function startInteractionAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return lifecycle(
    formString(fd, "request_id"),
    (sb) => sb.rpc("start_interaction", { p_interaction_id: formString(fd, "interaction_id") }),
    "Marked as in progress.",
  );
}

export async function markCompleteAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const hours = Number(formString(fd, "hours"));
  if (!Number.isFinite(hours) || hours < 0.25 || hours > 100) {
    return { fieldErrors: { hours: "Enter the time spent (0.25 to 100 hours)." } };
  }
  return lifecycle(
    formString(fd, "request_id"),
    (sb) => sb.rpc("mark_helper_complete", { p_interaction_id: formString(fd, "interaction_id"), p_hours: hours }),
    "Marked as done. Waiting for confirmation.",
  );
}

export async function confirmCompletionAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const res = await lifecycle(
    formString(fd, "request_id"),
    (sb) => sb.rpc("confirm_completion", { p_interaction_id: formString(fd, "interaction_id") }),
    "Done and confirmed. It's on the ripple now.",
  );
  if (res.ok) {
    revalidatePath("/ripple");
    revalidatePath("/impact");
  }
  return res;
}

export async function reopenInteractionAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return lifecycle(
    formString(fd, "request_id"),
    (sb) => sb.rpc("reopen_interaction", { p_interaction_id: formString(fd, "interaction_id") }),
    "Sent back to in progress.",
  );
}

export async function cancelRequestAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return lifecycle(
    formString(fd, "request_id"),
    (sb) => sb.rpc("cancel_request", { p_request_id: formString(fd, "request_id") }),
    "Request cancelled.",
  );
}

export async function leaveFeedbackAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = feedbackSchema.safeParse({
    interaction_id: formString(fd, "interaction_id"),
    rating: formString(fd, "rating"),
    comment: formString(fd, "comment"),
  });
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };
  return lifecycle(
    formString(fd, "request_id"),
    (sb) =>
      sb.rpc("leave_feedback", {
        p_interaction_id: parsed.data.interaction_id,
        p_rating: parsed.data.rating,
        p_comment: parsed.data.comment,
      }),
    "Thanks for your feedback.",
  );
}

export async function sendMessageAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const viewer = await signedIn();
  const body = formString(fd, "body").trim();
  if (!body) return { fieldErrors: { body: "Write a message first." } };
  if (body.length > 1000) return { fieldErrors: { body: "Messages can be up to 1000 characters." } };
  if (findContactInfo(body)) return { fieldErrors: { body: "For everyone's safety, please don't share emails or phone numbers. Coordinate here instead." } };
  if (looksLikeStreetAddress(body)) return { fieldErrors: { body: "Please don't share a street address. Suggest a public place instead." } };
  const { error } = await viewer.supabase
    .from("interaction_messages")
    .insert({ interaction_id: formString(fd, "interaction_id"), author_id: viewer.profile.id, body });
  if (error) return { error: friendly(error) };
  revalidatePath(`/requests/${formString(fd, "request_id")}`);
  return { ok: true };
}

export async function markAllReadAction(): Promise<void> {
  const viewer = await signedIn();
  await viewer.supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", viewer.profile.id)
    .is("read_at", null);
  revalidatePath("/", "layout");
}

export async function openNotificationAction(fd: FormData): Promise<void> {
  const viewer = await signedIn();
  const id = formString(fd, "id");
  await viewer.supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id).is("read_at", null);
  revalidatePath("/", "layout");
  redirect(safeNext(formString(fd, "link"), "/notifications"));
}

export async function reportAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const viewer = await signedIn();
  const parsed = reportSchema.safeParse({
    target_type: formString(fd, "target_type"),
    target_id: formString(fd, "target_id"),
    reason: formString(fd, "reason"),
    details: formString(fd, "details"),
  });
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };
  const { error } = await viewer.supabase.rpc("submit_report", {
    p_target_type: parsed.data.target_type,
    p_target_id: parsed.data.target_id,
    p_reason: parsed.data.reason,
    p_details: parsed.data.details,
  });
  if (error) return { error: friendly(error) };
  return { ok: true, message: "Thank you. A moderator will review this." };
}

export async function blockUserAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const viewer = await signedIn();
  const blocked = formString(fd, "user_id");
  if (blocked === viewer.profile.id) return { error: "You can't block yourself." };
  const { error } = await viewer.supabase.from("blocks").insert({ blocker_id: viewer.profile.id, blocked_id: blocked });
  if (error && error.code !== "23505") return { error: friendly(error) };
  revalidatePath("/", "layout");
  return { ok: true, message: "Blocked. You won't see each other's requests, offers or profiles." };
}

export async function unblockUserAction(fd: FormData): Promise<void> {
  const viewer = await signedIn();
  await viewer.supabase.from("blocks").delete().eq("blocker_id", viewer.profile.id).eq("blocked_id", formString(fd, "user_id"));
  revalidatePath("/settings");
}

export async function resolveReportAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const viewer = await signedIn();
  if (!viewer.profile.is_admin) return { error: "Admins only." };
  const { error } = await viewer.supabase.rpc("admin_resolve_report", {
    p_report_id: formString(fd, "report_id"),
    p_action: formString(fd, "action"),
    p_note: formString(fd, "note").slice(0, 500),
  });
  if (error) return { error: friendly(error) };
  revalidatePath("/admin");
  return { ok: true, message: "Report updated." };
}

export async function deleteAccountAction(): Promise<ActionState> {
  const viewer = await signedIn();
  if (viewer.profile.is_demo) return { error: "The shared demo account can't be deleted, so judges can keep using it." };
  const sb = viewer.supabase;
  const { data: files } = await sb.storage.from("avatars").list(viewer.profile.id);
  if (files?.length) await sb.storage.from("avatars").remove(files.map((f) => `${viewer.profile.id}/${f.name}`));
  const { error } = await sb.rpc("delete_my_account");
  if (error) return { error: "We couldn't delete your account just now. Please try again." };
  await sb.auth.signOut();
  redirect("/login?deleted=1");
}
