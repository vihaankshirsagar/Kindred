import { z } from "zod";
import { CATEGORIES, type Category, type Skill } from "./constants";
import { needsCrisisSupport } from "./validation";

export const analysisSchema = z.object({
  title: z.string().trim().min(5).max(120),
  description: z.string().trim().min(20).max(2000),
  category: z.enum(CATEGORIES),
  skills: z.array(z.string()).max(10),
  tags: z.array(z.string().trim().toLowerCase().min(2).max(30)).max(8),
  urgency: z.enum(["low", "normal", "high"]),
  clarifying_questions: z.array(z.string().trim().min(5).max(200)).max(3),
  safety_flag: z.boolean(),
});
export type RequestAnalysis = z.infer<typeof analysisSchema>;

export type HelpDeskEngine = "groq" | "rules";

export type AnalysisResult = {
  analysis: RequestAnalysis;
  engine: HelpDeskEngine;
  notice?: string;
};

export interface RequestAnalyzer {
  readonly engine: HelpDeskEngine;
  analyze(text: string, catalog: Skill[]): Promise<RequestAnalysis>;
}

const SKILL_SYNONYMS: Record<string, string[]> = {
  math: ["math", "maths", "algebra", "geometry", "calculus", "equation", "fractions", "statistics"],
  physics: ["physics", "forces", "motion", "velocity", "newton", "electricity", "momentum"],
  chemistry: ["chemistry", "chemical", "molecule", "periodic table", "reaction", "stoichiometry"],
  biology: ["biology", "cells", "genetics", "anatomy", "ecosystem"],
  history: ["history", "historical", "world war"],
  "essay-writing": ["essay", "writing", "paragraph", "thesis", "proofread", "grammar"],
  "reading-support": ["reading", "read aloud", "dyslexia", "phonics"],
  spanish: ["spanish", "español"],
  french: ["french", "français"],
  "exam-prep": ["exam", "test prep", "revision", "finals", "sat", "gcse"],
  "study-skills": ["study", "studying", "focus", "procrastinat", "note taking", "time management"],
  python: ["python", "pandas"],
  "web-development": ["website", "html", "css", "javascript", "react", "web app"],
  "computer-basics": ["computer", "laptop", "email account", "windows", "mac", "printer", "wifi"],
  "phone-setup": ["phone", "smartphone", "iphone", "android", "app ", "apps"],
  spreadsheets: ["spreadsheet", "excel", "google sheets", "formula"],
  "graphic-design": ["design", "poster", "logo", "canva", "flyer"],
  "video-editing": ["video", "editing", "youtube", "premiere"],
  "online-safety": ["scam", "phishing", "password", "online safety", "privacy settings"],
  "active-listening": ["lonely", "someone to talk", "talk to", "listen", "stressed", "overwhelmed", "anxious"],
  "peer-mentoring": ["mentor", "advice", "guidance", "role model"],
  "study-buddy": ["study buddy", "accountability", "motivation", "study partner"],
  "settling-in": ["new to", "just moved", "new school", "new city", "newcomer", "settle in"],
  "screen-reader-help": ["screen reader", "nvda", "jaws", "voiceover", "blind", "low vision"],
  "sign-language": ["sign language", "asl", "bsl", "deaf"],
  "plain-language": ["plain language", "simplify", "easy read", "understand this letter"],
  "accessible-documents": ["accessible document", "alt text", "captions", "accessible pdf"],
  "resume-review": ["resume", "cv", "cover letter"],
  "interview-practice": ["interview", "mock interview"],
  "career-exploration": ["career", "job", "internship", "what to study", "future"],
  "college-applications": ["college", "university", "application", "personal statement", "ucas"],
  "scholarship-search": ["scholarship", "financial aid", "bursary", "grant"],
  cooking: ["cook", "cooking", "recipe", "meal", "baking"],
  gardening: ["garden", "plants", "vegetable", "allotment"],
  "bike-repair": ["bike", "bicycle", "puncture", "flat tire", "flat tyre"],
  "home-repair": ["fix", "repair", "shelf", "leak", "furniture", "assemble"],
  "pet-care": ["pet", "dog", "cat", "walk my dog"],
  budgeting: ["budget", "money management", "saving", "expenses"],
  "book-lending": ["textbook", "book", "borrow a book"],
  "tool-lending": ["drill", "ladder", "tool", "borrow a"],
  "clothing-swap": ["clothes", "clothing", "uniform", "coat", "shoes"],
  "device-lending": ["borrow a laptop", "lend a laptop", "tablet", "device"],
  "music-lessons": ["guitar", "piano", "music", "sing", "violin"],
  "art-crafts": ["art", "drawing", "painting", "craft", "knit"],
  photography: ["photo", "photography", "camera"],
  "sports-coaching": ["sport", "football", "soccer", "basketball", "running", "fitness"],
};

const CATEGORY_HINTS: Record<Category, string[]> = {
  education: ["homework", "class", "school", "teacher", "assignment", "learn", "tutor", "understand"],
  technology: ["tech", "computer", "software", "online", "device", "internet", "code"],
  emotional_support: ["lonely", "stressed", "anxious", "talk", "support", "friend", "overwhelmed", "nervous"],
  accessibility: ["accessible", "accessibility", "disability", "wheelchair", "blind", "deaf", "dyslexia"],
  career: ["job", "career", "resume", "cv", "interview", "college", "university", "internship"],
  everyday: ["fix", "cook", "move", "errand", "repair", "garden", "pet", "budget"],
  resources: ["borrow", "lend", "donate", "need a", "spare", "give away"],
  other: [],
};

const URGENT_TERMS = ["urgent", "asap", "as soon as possible", "tomorrow", "tonight", "today", "deadline", "due friday"];
const RELAXED_TERMS = ["no rush", "whenever", "no hurry", "sometime", "eventually"];

function containsTerm(text: string, term: string): boolean {
  if (term.endsWith(" ") || term.includes(" ")) return text.includes(term);
  return new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "i").test(text);
}

function sentenceCase(s: string): string {
  const t = s.trim().replace(/\s+/g, " ");
  return t.charAt(0).toUpperCase() + t.slice(1);
}

function makeTitle(text: string): string {
  const first = text.split(/(?<=[.!?])\s+|\n/)[0] ?? text;
  let title = sentenceCase(first.replace(/^(hi|hello|hey)[,!.\s]+/i, "")).replace(/[.!?]+$/, "");
  if (title.length > 80) title = `${title.slice(0, 77).replace(/\s+\S*$/, "")}…`;
  if (title.length < 5) title = "Looking for a helping hand";
  return title;
}

export class RuleBasedAnalyzer implements RequestAnalyzer {
  readonly engine = "rules" as const;

  async analyze(text: string, catalog: Skill[]): Promise<RequestAnalysis> {
    return this.analyzeSync(text, catalog);
  }

  analyzeSync(text: string, catalog: Skill[]): RequestAnalysis {
    const lower = ` ${text.toLowerCase()} `;
    const catalogBySlug = new Map(catalog.map((s) => [s.slug, s]));

    const skillHits: { slug: string; hits: number; term: string }[] = [];
    for (const skill of catalog) {
      const terms = SKILL_SYNONYMS[skill.slug] ?? [skill.name.toLowerCase()];
      const matched = terms.filter((t) => containsTerm(lower, t));
      if (matched.length > 0) skillHits.push({ slug: skill.slug, hits: matched.length, term: matched[0].trim() });
    }
    skillHits.sort((a, b) => b.hits - a.hits || a.slug.localeCompare(b.slug));
    const skills = skillHits.slice(0, 5).map((h) => h.slug);

    const votes = new Map<Category, number>();
    for (const h of skillHits.slice(0, 5)) {
      const cat = catalogBySlug.get(h.slug)?.category;
      if (cat) votes.set(cat, (votes.get(cat) ?? 0) + 2 * h.hits);
    }
    for (const [cat, hints] of Object.entries(CATEGORY_HINTS) as [Category, string[]][]) {
      const n = hints.filter((t) => containsTerm(lower, t)).length;
      if (n) votes.set(cat, (votes.get(cat) ?? 0) + n);
    }
    const category =
      [...votes.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? "other";

    const urgency = URGENT_TERMS.some((t) => lower.includes(t))
      ? "high"
      : RELAXED_TERMS.some((t) => lower.includes(t))
        ? "low"
        : "normal";

    const description = sentenceCase(text).slice(0, 2000);
    const questions: string[] = [];
    if (text.trim().length < 80) questions.push("Can you add a little more detail about what you've tried so far?");
    if (!/(online|in person|video|call|message|meet)/i.test(text)) {
      questions.push("Would you prefer help online, in person (in a public place), or by message?");
    }
    if (!/(monday|tuesday|wednesday|thursday|friday|weekend|evening|morning|afternoon|week)/i.test(text)) {
      questions.push("When are you usually free?");
    }

    return {
      title: makeTitle(text),
      description: description.length >= 20 ? description : `${description} (looking for some help with this)`,
      category,
      skills,
      tags: [...new Set(skillHits.slice(0, 5).map((h) => h.term))].filter((t) => t.length >= 2).slice(0, 5),
      urgency,
      clarifying_questions: questions.slice(0, 3),
      safety_flag: needsCrisisSupport(text),
    };
  }
}

function buildSystemPrompt(catalog: Skill[]): string {
  return [
    "You are the KINDRED Help Desk. KINDRED is a community mutual-help platform that may be used by teenagers.",
    "Rewrite the user's help request into a clear, kind, structured request that a volunteer can act on.",
    "Rules:",
    "- Respond with ONE JSON object only, no markdown.",
    '- Keys: "title" (5-80 chars), "description" (40-600 chars, first person, keep every fact the user gave, add nothing new),',
    '  "category" (one of: ' + CATEGORIES.join(", ") + '),',
    '  "skills" (0-5 slugs chosen ONLY from the allowed list), "tags" (0-5 short lowercase keywords),',
    '  "urgency" ("low" | "normal" | "high"), "clarifying_questions" (0-3 short questions about missing details),',
    '  "safety_flag" (true if the text suggests risk of harm, abuse, a medical emergency or a crisis).',
    "- Never invent facts about the user, never include contact details, never give medical, legal or crisis advice.",
    "- KINDRED is not an emergency service.",
    "Allowed skill slugs: " + catalog.map((s) => s.slug).join(", "),
  ].join("\n");
}

function extractJson(content: string): unknown {
  const trimmed = content.trim().replace(/^```(?:json)?\s*/i, "").replace(/```$/, "");
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("No JSON object in model output");
  return JSON.parse(trimmed.slice(start, end + 1));
}

export function normalizeModelOutput(content: string, text: string, catalog: Skill[]): RequestAnalysis {
  const parsed = analysisSchema
    .extend({
      skills: z.array(z.string()).max(20),
      tags: z.array(z.string()).max(20),
      clarifying_questions: z.array(z.string()).max(10),
    })
    .parse(extractJson(content));
  const allowed = new Set(catalog.map((s) => s.slug));
  return analysisSchema.parse({
    ...parsed,
    skills: [...new Set(parsed.skills.filter((s) => allowed.has(s)))].slice(0, 5),
    tags: parsed.tags
      .map((t) => t.toLowerCase().trim())
      .filter((t) => /^[a-z0-9][a-z0-9 -]{0,28}[a-z0-9]$/.test(t))
      .slice(0, 5),
    clarifying_questions: parsed.clarifying_questions.filter((q) => q.length >= 5 && q.length <= 200).slice(0, 3),
    safety_flag: parsed.safety_flag || needsCrisisSupport(text),
  });
}

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
export const GROQ_DEFAULT_MODEL = "openai/gpt-oss-120b";

export class GroqAnalyzer implements RequestAnalyzer {
  readonly engine = "groq" as const;
  constructor(
    private readonly apiKey: string,
    private readonly opts: { model?: string; fetchImpl?: typeof fetch; timeoutMs?: number } = {},
  ) {}

  async analyze(text: string, catalog: Skill[]): Promise<RequestAnalysis> {
    const fetchImpl = this.opts.fetchImpl ?? fetch;
    const res = await fetchImpl(GROQ_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${this.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: this.opts.model || GROQ_DEFAULT_MODEL,
        messages: [
          { role: "system", content: buildSystemPrompt(catalog) },
          { role: "user", content: `Help request:\n"""${text.slice(0, 3000)}"""\nReply with the JSON object only.` },
        ],
        temperature: 0.2,
        max_tokens: 900,
        response_format: { type: "json_object" },
      }),
      signal: AbortSignal.timeout(this.opts.timeoutMs ?? 15000),
    });
    if (!res.ok) throw new Error(`Groq request failed with status ${res.status}`);
    const body = (await res.json()) as { choices?: { message?: { content?: unknown } }[] };
    const content = body.choices?.[0]?.message?.content;
    if (typeof content !== "string") throw new Error("Groq response had no content");
    return normalizeModelOutput(content, text, catalog);
  }
}

export function aiEngineName(): HelpDeskEngine {
  const forced = process.env.HELP_DESK_ENGINE;
  if (forced === "rules") return "rules";
  return process.env.GROQ_API_KEY ? "groq" : "rules";
}

function configuredAnalyzer(): RequestAnalyzer | null {
  switch (aiEngineName()) {
    case "groq":
      return new GroqAnalyzer(process.env.GROQ_API_KEY!, { model: process.env.GROQ_MODEL || undefined });
    default:
      return null;
  }
}

export async function analyzeHelpRequest(
  text: string,
  catalog: Skill[],
  analyzer?: RequestAnalyzer,
): Promise<AnalysisResult> {
  const rules = new RuleBasedAnalyzer();
  const primary = analyzer ?? configuredAnalyzer() ?? rules;

  if (primary.engine === "rules") {
    return {
      analysis: await primary.analyze(text, catalog),
      engine: "rules",
      notice: analyzer ? undefined : "Suggested by KINDRED's built-in keyword helper. Check everything before posting.",
    };
  }
  try {
    return { analysis: await primary.analyze(text, catalog), engine: primary.engine };
  } catch (err) {
    console.error(`[ai] ${primary.engine} analysis failed, falling back to the keyword helper:`, (err as Error).message);
    return {
      analysis: rules.analyzeSync(text, catalog),
      engine: "rules",
      notice: "The AI assistant is unavailable right now, so the built-in keyword helper was used instead.",
    };
  }
}
