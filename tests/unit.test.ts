import { describe, expect, it, vi } from "vitest";
import { MATCH_WEIGHTS, rankHelpers, rankRequestsForHelper, scoreHelper, type HelperCandidate, type MatchableRequest } from "@/lib/matching";
import { buildRippleGraph, type ConnectionRow, type ProfileLite } from "@/lib/ripple";
import { GROQ_DEFAULT_MODEL, GroqAnalyzer, RuleBasedAnalyzer, aiEngineName, analyzeHelpRequest } from "@/lib/ai";
import { findContactInfo, isSafeRedirectPath, looksLikeStreetAddress, needsCrisisSupport, requestSchema } from "@/lib/validation";

describe("isSafeRedirectPath (open-redirect guard)", () => {
  it("allows same-site paths", () => {
    for (const p of ["/dashboard", "/requests/abc?created=1", "/onboarding", "/"]) expect(isSafeRedirectPath(p)).toBe(true);
  });
  it("blocks anything that could leave the site", () => {
    for (const p of ["//evil.com", "/\\evil.com", "/\\/evil.com", "https://evil.com", "evil.com", "/ /evil.com", "/\t/evil.com", "", null, undefined])
      expect(isSafeRedirectPath(p)).toBe(false);
  });
});
import type { Skill } from "@/lib/constants";

const catalog: Skill[] = [
  { id: "1", slug: "physics", name: "Physics", category: "education" },
  { id: "2", slug: "math", name: "Mathematics", category: "education" },
  { id: "3", slug: "resume-review", name: "Resume review", category: "career" },
  { id: "4", slug: "cooking", name: "Cooking", category: "everyday" },
  { id: "5", slug: "active-listening", name: "Active listening", category: "emotional_support" },
];
const skill = (slug: string) => {
  const s = catalog.find((c) => c.slug === slug)!;
  return { slug: s.slug, name: s.name, category: s.category };
};

const request: MatchableRequest = {
  id: "req-1",
  requesterId: "alex",
  category: "education",
  skills: ["physics", "math"],
  formats: ["online"],
  availability: ["weekday_evenings"],
  communityGroupId: "students",
};

const sarah: HelperCandidate = {
  id: "sarah",
  displayName: "Sarah",
  skills: [skill("physics"), skill("math")],
  offerCategories: ["education"],
  formats: ["online", "async"],
  availability: ["weekday_evenings", "weekends"],
  communityGroupId: "students",
  communityGroupName: "Students",
};

describe("matching engine", () => {
  it("weights sum to 100", () => {
    expect(Object.values(MATCH_WEIGHTS).reduce((a, b) => a + b, 0)).toBe(100);
  });

  it("gives a perfect candidate 100 and explains why", () => {
    const m = scoreHelper(request, sarah)!;
    expect(m.score).toBe(100);
    expect(m.breakdown).toEqual({ skills: 40, category: 20, availability: 20, format: 10, community: 10 });
    expect(m.reasons.join(" ")).toContain("Physics and Mathematics (2 of 2 skills needed)");
    expect(m.reasons).toContain("Also in Students");
  });

  it("gives partial skill credit and lower community credit", () => {
    const m = scoreHelper(request, { ...sarah, id: "dan", skills: [skill("math")], communityGroupId: "neighbours" })!;
    expect(m.breakdown.skills).toBe(20);
    expect(m.breakdown.community).toBe(2);
    expect(m.score).toBe(72);
  });

  it("never matches the requester with themselves", () => {
    expect(scoreHelper(request, { ...sarah, id: "alex" })).toBeNull();
  });

  it("drops candidates with no skill or category relevance", () => {
    expect(scoreHelper(request, { ...sarah, id: "chef", skills: [skill("cooking")], offerCategories: [] })).toBeNull();
  });

  it("ranks by score, respects exclusions and the minimum", () => {
    const weak: HelperCandidate = {
      ...sarah,
      id: "weak",
      skills: [skill("cooking")],
      offerCategories: ["education"],
      formats: ["in_person"],
      availability: ["weekends"],
      communityGroupId: null,
    };
    const ranked = rankHelpers(request, [weak, sarah, { ...sarah, id: "zed" }], { exclude: ["zed"], minScore: 0 });
    expect(ranked.map((r) => r.helperId)).toEqual(["sarah", "weak"]);
    expect(rankHelpers(request, [weak], { minScore: 30 })).toHaveLength(0);
  });

  it("ranks open requests for a helper", () => {
    const other = { ...request, id: "req-2", category: "career" as const, skills: ["resume-review"] };
    const res = rankRequestsForHelper(sarah, [other, request]);
    expect(res.map((r) => r.requestId)).toEqual(["req-1"]);
  });
});

describe("ripple graph", () => {
  const profiles = new Map<string, ProfileLite>([
    ["sarah", { id: "sarah", display_name: "Sarah", avatar_hue: 10, is_demo: false }],
    ["alex", { id: "alex", display_name: "Alex", avatar_hue: 20, is_demo: false }],
    ["daniel", { id: "daniel", display_name: "Daniel", avatar_hue: 30, is_demo: true }],
  ]);
  const rows: ConnectionRow[] = [
    { id: "c1", helper_id: "sarah", recipient_id: "alex", parent_id: null, root_id: "c1", depth: 0, category: "education", created_at: "2026-11-01T10:00:00Z" },
    { id: "c2", helper_id: "alex", recipient_id: "daniel", parent_id: "c1", root_id: "c1", depth: 1, category: "technology", created_at: "2026-11-02T10:00:00Z" },
    { id: "c3", helper_id: "mystery", recipient_id: "sarah", parent_id: null, root_id: "c3", depth: 0, category: "everyday", created_at: "2026-11-03T10:00:00Z" },
  ];

  it("builds nodes, edges, chains and stats from connections", () => {
    const g = buildRippleGraph(rows, profiles, "alex");
    expect(g.edges).toHaveLength(3);
    expect(g.nodes).toHaveLength(4);
    expect(g.stats).toMatchObject({ people: 4, acts: 3, chains: 1, longestChain: 2, demoNodes: 1 });
    const chain = g.chains[0];
    expect(chain).toMatchObject({ rootId: "c1", links: 2, people: 3, startedBy: "sarah" });
    expect(g.edges.find((e) => e.id === "c2")!.paidForward).toBe(true);
  });

  it("labels the viewer and anonymises profiles the viewer cannot see", () => {
    const g = buildRippleGraph(rows, profiles, "alex");
    expect(g.nodes.find((n) => n.id === "alex")!.label).toBe("You");
    const hidden = g.nodes.find((n) => n.id === "mystery")!;
    expect(hidden.label).toBe("Community member");
    expect(hidden.isHidden).toBe(true);
  });

  it("lays out generations left to right", () => {
    const g = buildRippleGraph(rows, profiles, null);
    const layer = (id: string) => g.nodes.find((n) => n.id === id)!.layer;
    expect(layer("sarah")).toBe(0);
    expect(layer("alex")).toBe(1);
    expect(layer("daniel")).toBe(2);
  });

  it("filters by category, focus user and demo data", () => {
    expect(buildRippleGraph(rows, profiles, null, { category: "education" }).edges).toHaveLength(1);
    expect(buildRippleGraph(rows, profiles, null, { focusUserId: "daniel" }).edges.map((e) => e.id)).toEqual(["c1", "c2"]);
    expect(buildRippleGraph(rows, profiles, null, { includeDemo: false }).edges.map((e) => e.id)).toEqual(["c1", "c3"]);
  });

  it("returns an empty graph for no data", () => {
    expect(buildRippleGraph([], profiles, null).stats).toEqual({ people: 0, acts: 0, chains: 0, longestChain: 0, demoNodes: 0 });
  });
});

describe("rule-based AI help desk", () => {
  const rules = new RuleBasedAnalyzer();

  it("structures a physics homework request", () => {
    const a = rules.analyzeSync("hi, i really don't get physics homework about forces and velocity, due tomorrow", catalog);
    expect(a.category).toBe("education");
    expect(a.skills).toContain("physics");
    expect(a.urgency).toBe("high");
    expect(a.title.length).toBeGreaterThanOrEqual(5);
    expect(a.safety_flag).toBe(false);
  });

  it("detects career requests", () => {
    const a = rules.analyzeSync("Could someone look over my resume before I apply for a summer job? No rush.", catalog);
    expect(a.category).toBe("career");
    expect(a.skills).toEqual(["resume-review"]);
    expect(a.urgency).toBe("low");
  });

  it("raises the safety flag on crisis language", () => {
    expect(rules.analyzeSync("I feel like I want to die and nobody listens", catalog).safety_flag).toBe(true);
  });

  it("falls back to rules without an API key and says so", async () => {
    vi.stubEnv("GROQ_API_KEY", "");
    vi.stubEnv("HELP_DESK_ENGINE", "");
    const r = await analyzeHelpRequest("I need help with maths fractions for school", catalog);
    expect(r.engine).toBe("rules");
    expect(r.notice).toMatch(/keyword helper/);
    vi.unstubAllEnvs();
  });
});

describe("validation & safety", () => {
  it("detects contact details and addresses", () => {
    expect(findContactInfo("email me at kid@example.com")).toBe("email");
    expect(findContactInfo("call 555 123 4567")).toBe("phone");
    expect(findContactInfo("Chapter 12, exercise 3")).toBeNull();
    expect(looksLikeStreetAddress("come to 42 Maple Street")).toBe(true);
  });

  it("flags crisis language", () => {
    expect(needsCrisisSupport("I'm not safe at home")).toBe(true);
    expect(needsCrisisSupport("I need help with algebra")).toBe(false);
  });

  it("rejects requests containing phone numbers", () => {
    const r = requestSchema.safeParse({
      title: "Physics help please",
      description: "Text me on 07700 900123 and I will explain the problem",
      category: "education",
      skills_needed: [],
      tags: [],
      formats: ["online"],
      availability: ["weekends"],
      urgency: "normal",
      community_group_id: "",
      ai_assisted: false,
    });
    expect(r.success).toBe(false);
  });
});

describe("Groq adapter", () => {
  const valid = {
    title: "Help understanding forces in physics",
    description: "I'm struggling with my physics homework about forces and would love someone to explain it.",
    category: "education",
    skills: ["physics", "invented-skill"],
    tags: ["Forces", "homework"],
    urgency: "normal",
    clarifying_questions: ["Which topic exactly?"],
    safety_flag: false,
  };
  const groqReply = (content: string, status = 200) =>
    vi.fn(async () => new Response(JSON.stringify({ choices: [{ message: { role: "assistant", content } }] }), { status }));

  it("calls Groq chat completions in JSON mode and validates the output", async () => {
    const fetchImpl = groqReply(JSON.stringify(valid));
    const a = await new GroqAnalyzer("gsk-test", { fetchImpl }).analyze("physics forces help", catalog);
    expect(a.skills).toEqual(["physics"]);
    expect(a.tags).toEqual(["forces", "homework"]);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.groq.com/openai/v1/chat/completions");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer gsk-test");
    const body = JSON.parse(init.body as string);
    expect(body).toMatchObject({ model: GROQ_DEFAULT_MODEL, response_format: { type: "json_object" } });
    expect(body.messages[0].role).toBe("system");
    expect(body.messages[0].content).toMatch(/JSON/);
  });

  it("keeps the deterministic safety flag even if the model clears it", async () => {
    const fetchImpl = groqReply(JSON.stringify({ ...valid, category: "emotional_support", skills: [], safety_flag: false }));
    const a = await new GroqAnalyzer("k", { fetchImpl }).analyze("sometimes I think about self-harm", catalog);
    expect(a.safety_flag).toBe(true);
  });

  it("falls back to the keyword helper when Groq errors (e.g. rate limit)", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const r = await analyzeHelpRequest("help me cook a healthy meal recipe", catalog, new GroqAnalyzer("k", { fetchImpl: groqReply("{}", 429) }));
    expect(r.engine).toBe("rules");
    expect(r.notice).toMatch(/unavailable/);
    expect(r.analysis.skills).toContain("cooking");
  });

  it("reports which engine produced the draft", async () => {
    const r = await analyzeHelpRequest("physics forces help please", catalog, new GroqAnalyzer("k", { fetchImpl: groqReply(JSON.stringify(valid)) }));
    expect(r.engine).toBe("groq");
  });

  it("picks Groq only when a key is set, and HELP_DESK_ENGINE can force the keyword helper", () => {
    vi.stubEnv("HELP_DESK_ENGINE", "");
    vi.stubEnv("GROQ_API_KEY", "");
    expect(aiEngineName()).toBe("rules");
    vi.stubEnv("GROQ_API_KEY", "gsk-test");
    expect(aiEngineName()).toBe("groq");
    vi.stubEnv("HELP_DESK_ENGINE", "rules");
    expect(aiEngineName()).toBe("rules");
    vi.unstubAllEnvs();
  });
});
