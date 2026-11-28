import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import { randomBytes } from "node:crypto";

config({ path: ".env.local", quiet: true });

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
const args = new Set(process.argv.slice(2));

const LOCAL_DEMO_PASSWORD = "kindred-demo-2026";
const isLocal = !!URL && /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?/.test(URL);
export const DEMO_PASSWORD = process.env.DEMO_PASSWORD || (isLocal ? LOCAL_DEMO_PASSWORD : `Kd-${randomBytes(18).toString("base64url")}`);
const DOMAIN = "demo.kindred.test";

if (!URL || !ANON || !SERVICE) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}
if (!isLocal && !args.has("--allow-remote")) {
  console.error("Refusing to seed demo data into a non-local database. Pass --allow-remote if you really mean it.");
  process.exit(1);
}

const admin = createClient(URL, SERVICE, { auth: { persistSession: false } });

type Person = {
  key: string;
  name: string;
  bio: string;
  intent: "request" | "offer" | "both";
  group: string;
  skills: string[];
  availability: string[];
  formats: string[];
  interests: string[];
  admin?: boolean;
};

const PEOPLE: Person[] = [
  { key: "judge", name: "Demo Judge", bio: "Demo account for judges. Look around, post a request, offer help. Everything here is demo data.", intent: "both", group: "students", skills: ["spreadsheets", "scholarship-search", "graphic-design", "physics"], availability: ["weekday_evenings", "weekends"], formats: ["online", "async"], interests: ["technology", "career", "education"] },
  { key: "sarah", name: "Sarah", bio: "Final-year student who loves explaining physics with everyday examples.", intent: "both", group: "students", skills: ["physics", "math", "exam-prep"], availability: ["weekday_evenings", "weekends"], formats: ["online", "async"], interests: ["education", "technology"] },
  { key: "alex", name: "Alex", bio: "Into coding and design. Still figuring out physics.", intent: "both", group: "students", skills: ["web-development", "graphic-design"], availability: ["weekday_evenings"], formats: ["online"], interests: ["technology", "education"] },
  { key: "daniel", name: "Daniel", bio: "Starting a small club website and learning as I go.", intent: "request", group: "students", skills: ["sports-coaching"], availability: ["weekends"], formats: ["online", "in_person"], interests: ["other", "technology"] },
  { key: "priya", name: "Priya", bio: "Retired librarian. Happy to help with reading, essays and finding resources.", intent: "offer", group: "neighbours", skills: ["reading-support", "essay-writing", "book-lending"], availability: ["weekday_daytime", "flexible"], formats: ["in_person", "async"], interests: ["education", "resources"] },
  { key: "mateo", name: "Mateo", bio: "Moved here last year. Speaks Spanish, learning everything else.", intent: "both", group: "newcomers", skills: ["spanish", "cooking"], availability: ["weekends", "weekday_evenings"], formats: ["online", "in_person"], interests: ["emotional_support", "everyday"] },
  { key: "jun", name: "Jun", bio: "Accessibility tester. I use a screen reader every day.", intent: "offer", group: "open-community", skills: ["screen-reader-help", "accessible-documents", "plain-language"], availability: ["flexible"], formats: ["online", "async"], interests: ["accessibility", "technology"] },
  { key: "amara", name: "Amara", bio: "HR coordinator who enjoys mock interviews and CV clinics.", intent: "offer", group: "open-community", skills: ["resume-review", "interview-practice", "career-exploration"], availability: ["weekday_evenings"], formats: ["online"], interests: ["career"] },
  { key: "leo", name: "Leo", bio: "Parent of two, fixes bikes on weekends.", intent: "both", group: "caregivers", skills: ["bike-repair", "home-repair", "tool-lending"], availability: ["weekends"], formats: ["in_person"], interests: ["everyday", "resources"] },
  { key: "nia", name: "Nia", bio: "First in my family applying to university.", intent: "request", group: "students", skills: ["active-listening"], availability: ["weekday_evenings", "weekends"], formats: ["online", "async"], interests: ["career", "education"] },
  { key: "morgan", name: "Morgan (moderator)", bio: "Community moderator account for the demo.", intent: "offer", group: "open-community", skills: ["peer-mentoring", "online-safety"], availability: ["flexible"], formats: ["online"], interests: ["emotional_support"], admin: true },
];

type Exchange = { requester: string; helper: string; title: string; description: string; category: string; skills: string[]; hours: number; feedback?: string };

const COMPLETED: Exchange[] = [
  { requester: "alex", helper: "sarah", title: "Explain Newton's second law before my test", description: "I keep mixing up force, mass and acceleration. Could someone walk me through a few problems?", category: "education", skills: ["physics"], hours: 1.5, feedback: "Finally makes sense. Thank you!" },
  { requester: "daniel", helper: "alex", title: "Build a simple website for our football club", description: "We need a one-page site with training times and a contact form that goes to the coach.", category: "technology", skills: ["web-development"], hours: 3, feedback: "The club loves it." },
  { requester: "nia", helper: "daniel", title: "Help planning a weekly fitness routine", description: "I'd like a realistic routine to fit around exam revision. Nothing too intense.", category: "other", skills: ["sports-coaching"], hours: 1 },
  { requester: "mateo", helper: "priya", title: "Proofread my college application essay", description: "English is my second language. I'd love feedback on clarity and grammar in my personal statement.", category: "education", skills: ["essay-writing"], hours: 2, feedback: "So kind and patient." },
  { requester: "leo", helper: "mateo", title: "Learn three easy Spanish dishes for my kids", description: "Looking for simple, budget-friendly family recipes and someone to cook along with once.", category: "everyday", skills: ["cooking"], hours: 2 },
  { requester: "jun", helper: "leo", title: "Fix a slipping bike chain", description: "My chain keeps slipping on hills. Happy to learn how to fix it myself.", category: "everyday", skills: ["bike-repair"], hours: 0.75 },
  { requester: "amara", helper: "jun", title: "Make our job application form accessible", description: "Our PDF application form doesn't work with screen readers. Could someone review it?", category: "accessibility", skills: ["accessible-documents"], hours: 2.5 },
  { requester: "nia", helper: "amara", title: "Mock interview for a summer internship", description: "I have my first interview next week and I'm nervous. A practice run would really help.", category: "career", skills: ["interview-practice"], hours: 1, feedback: "I got the internship!" },
  { requester: "judge", helper: "sarah", title: "Make sense of electric circuits for a school project", description: "I'm building a small circuit for a science project and don't get series vs parallel. A quick explanation would help.", category: "education", skills: ["physics"], hours: 1, feedback: "Really clear, thank you!" },
  { requester: "priya", helper: "judge", title: "Set up a shared spreadsheet for the book swap", description: "Our library book swap needs a simple sheet to track who borrowed what and when it's due back.", category: "technology", skills: ["spreadsheets"], hours: 1.5, feedback: "Saves us so much time every week." },
];

const OPEN_REQUESTS = [
  { requester: "judge", title: "Practise Spanish before my oral exam", description: "My Spanish speaking exam is in two weeks. I'd love two or three short practice conversations online.", category: "education", skills: ["spanish"] },
  { requester: "alex", title: "Feedback on my portfolio design", description: "I've made my first design portfolio and would love honest feedback on layout and typography.", category: "technology", skills: ["graphic-design"] },
  { requester: "mateo", title: "Someone to practise English conversation with", description: "I'd like to practise everyday English once a week over a video call. Any level of chat is fine.", category: "emotional_support", skills: ["settling-in"] },
  { requester: "daniel", title: "Spreadsheet to track club fees", description: "Need a simple spreadsheet that shows who has paid each month and totals per term.", category: "technology", skills: ["spreadsheets"] },
  { requester: "nia", title: "Finding scholarships for first-generation students", description: "Where do I start looking for scholarships? A short session pointing me to good sources would help.", category: "career", skills: ["scholarship-search"] },
];

const OFFERS = [
  { helper: "sarah", title: "Physics & maths help for exams", description: "GCSE/A-level style physics and maths, especially mechanics and algebra.", category: "education", skills: ["physics", "math"] },
  { helper: "priya", title: "Lending books and textbooks", description: "A shelf of novels, revision guides and textbooks to lend. Swap at the public library.", category: "resources", skills: ["book-lending"] },
  { helper: "jun", title: "Accessibility reviews", description: "I can review documents and websites with a screen reader and suggest fixes.", category: "accessibility", skills: ["screen-reader-help", "accessible-documents"] },
  { helper: "amara", title: "CV and interview clinic", description: "30-minute CV reviews or mock interviews, online.", category: "career", skills: ["resume-review", "interview-practice"] },
  { helper: "leo", title: "Weekend bike fixes", description: "Basic bike repairs and teaching you to do them yourself, at the park by the library.", category: "everyday", skills: ["bike-repair"] },
];

async function signIn(email: string): Promise<SupabaseClient> {
  const c = createClient(URL!, ANON!, { auth: { persistSession: false } });
  const { error } = await c.auth.signInWithPassword({ email, password: DEMO_PASSWORD });
  if (error) throw new Error(`sign-in failed for ${email}: ${error.message}`);
  return c;
}

async function must<T>(p: PromiseLike<{ data: T; error: { message: string } | null }>, what: string): Promise<T> {
  const { data, error } = await p;
  if (error) throw new Error(`${what}: ${error.message}`);
  return data;
}

async function main() {
  const { data: existing } = await admin.from("profiles").select("id").eq("is_demo", true);
  if (existing && existing.length > 0) {
    if (!args.has("--reset")) {
      console.log(`${existing.length} demo accounts already exist. Run with --reset to recreate them.`);
      return;
    }
    for (const p of existing) await admin.auth.admin.deleteUser(p.id);
    console.log(`Removed ${existing.length} existing demo accounts.`);
  }

  const { data: groups } = await admin.from("community_groups").select("id, slug");
  const { data: skills } = await admin.from("skills").select("id, slug");
  const groupId = new Map(groups!.map((g) => [g.slug, g.id]));
  const skillId = new Map(skills!.map((s) => [s.slug, s.id]));

  const users = new Map<string, { id: string; sb: SupabaseClient }>();
  for (const p of PEOPLE) {
    const email = `${p.key}@${DOMAIN}`;
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password: DEMO_PASSWORD,
      email_confirm: true,
      user_metadata: { display_name: p.name },
    });
    if (error) throw new Error(`create ${email}: ${error.message}`);
    const id = data.user.id;
    await must(
      admin
        .from("profiles")
        .update({
          bio: p.bio,
          intent: p.intent,
          interests: p.interests,
          availability: p.availability,
          formats: p.formats,
          community_group_id: groupId.get(p.group),
          onboarded: true,
          is_demo: true,
          is_admin: !!p.admin,
        })
        .eq("id", id),
      `profile ${p.key}`,
    );
    await must(admin.from("user_skills").insert(p.skills.map((s) => ({ user_id: id, skill_id: skillId.get(s) }))), `skills ${p.key}`);
    users.set(p.key, { id, sb: await signIn(email) });
  }
  console.log(`Created ${PEOPLE.length} demo accounts (${isLocal ? `password: ${DEMO_PASSWORD}` : "random password, not stored; the site signs judges in with a one-time link"}, emails: <name>@${DOMAIN}).`);

  for (const o of OFFERS) {
    const u = users.get(o.helper)!;
    const person = PEOPLE.find((p) => p.key === o.helper)!;
    await must(
      u.sb.from("help_offers").insert({
        helper_id: u.id,
        title: o.title,
        description: o.description,
        category: o.category,
        skills: o.skills,
        formats: person.formats,
        availability: person.availability,
        max_hours_per_week: 2,
        community_group_id: groupId.get(person.group),
      }),
      `offer ${o.helper}`,
    );
  }

  for (const ex of COMPLETED) {
    const r = users.get(ex.requester)!;
    const h = users.get(ex.helper)!;
    const person = PEOPLE.find((p) => p.key === ex.requester)!;
    const req = await must(
      r.sb
        .from("help_requests")
        .insert({
          requester_id: r.id,
          title: ex.title,
          description: ex.description,
          category: ex.category,
          skills_needed: ex.skills,
          formats: person.formats,
          availability: person.availability,
          community_group_id: groupId.get(person.group),
        })
        .select("id")
        .single(),
      `request ${ex.title}`,
    );
    if (!req) throw new Error(`request ${ex.title}: no row returned`);
    const matchId = await must(h.sb.rpc("offer_help", { p_request_id: req.id, p_message: "Happy to help with this!" }), "offer_help");
    const interactionId = await must(r.sb.rpc("accept_match", { p_match_id: matchId }), "accept_match");
    await must(h.sb.rpc("start_interaction", { p_interaction_id: interactionId }), "start");
    await must(h.sb.rpc("mark_helper_complete", { p_interaction_id: interactionId, p_hours: ex.hours }), "complete");
    await must(r.sb.rpc("confirm_completion", { p_interaction_id: interactionId }), "confirm");
    if (ex.feedback) {
      await must(r.sb.rpc("leave_feedback", { p_interaction_id: interactionId, p_rating: 5, p_comment: ex.feedback }), "feedback");
    }
  }
  console.log(`Completed ${COMPLETED.length} demo exchanges through the real lifecycle.`);

  for (const o of OPEN_REQUESTS) {
    const r = users.get(o.requester)!;
    const person = PEOPLE.find((p) => p.key === o.requester)!;
    await must(
      r.sb.from("help_requests").insert({
        requester_id: r.id,
        title: o.title,
        description: o.description,
        category: o.category,
        skills_needed: o.skills,
        formats: person.formats,
        availability: person.availability,
        community_group_id: groupId.get(person.group),
      }),
      `open request ${o.title}`,
    );
  }
  console.log(`Posted ${OPEN_REQUESTS.length} open demo requests.`);
  console.log("Done. Every demo account is flagged is_demo and labelled 'Demo data' in the UI.");
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
