import {
  AVAILABILITY_LABELS,
  CATEGORY_LABELS,
  FORMAT_LABELS,
  type Availability,
  type Category,
  type Format,
} from "./constants";

export const MATCH_WEIGHTS = {
  skills: 40,
  category: 20,
  availability: 20,
  format: 10,
  community: 10,
} as const;

export type MatchComponent = keyof typeof MATCH_WEIGHTS;

export type MatchableRequest = {
  id: string;
  requesterId: string;
  category: Category;
  skills: string[];
  formats: Format[];
  availability: Availability[];
  communityGroupId: string | null;
};

export type HelperCandidate = {
  id: string;
  displayName: string;
  skills: { slug: string; name: string; category: Category }[];
  offerCategories: Category[];
  formats: Format[];
  availability: Availability[];
  communityGroupId: string | null;
  communityGroupName?: string | null;
  activeOfferId?: string | null;
};

export type MatchResult = {
  helperId: string;
  displayName: string;
  score: number;
  breakdown: Record<MatchComponent, number>;
  reasons: string[];
  matchedSkills: string[];
  offerId: string | null;
};

const ratio = (a: number, b: number) => (b === 0 ? 0 : Math.min(1, a / b));

function listJoin(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

export function scoreHelper(request: MatchableRequest, helper: HelperCandidate): MatchResult | null {
  if (helper.id === request.requesterId) return null;

  const reasons: string[] = [];
  const helperCategories = new Set<Category>([
    ...helper.skills.map((s) => s.category),
    ...helper.offerCategories,
  ]);

  const matched = helper.skills.filter((s) => request.skills.includes(s.slug));
  let skillFraction: number;
  if (request.skills.length > 0) {
    skillFraction = ratio(matched.length, request.skills.length);
    if (matched.length > 0) {
      reasons.push(
        `Has ${listJoin(matched.map((s) => s.name))} (${matched.length} of ${request.skills.length} skills needed)`,
      );
    }
  } else {
    const inCategory = helper.skills.filter((s) => s.category === request.category);
    skillFraction = inCategory.length > 0 ? 0.5 : 0;
    if (inCategory.length > 0) {
      reasons.push(`Related skills: ${listJoin(inCategory.slice(0, 3).map((s) => s.name))}`);
    }
  }

  const categoryFraction = helperCategories.has(request.category) ? 1 : 0;
  if (categoryFraction) reasons.push(`Helps with ${CATEGORY_LABELS[request.category].toLowerCase()}`);

  if (skillFraction === 0 && categoryFraction === 0) return null;

  let availabilityFraction: number;
  if (helper.availability.length === 0) {
    availabilityFraction = 0.5;
  } else if (helper.availability.includes("flexible") || request.availability.includes("flexible")) {
    availabilityFraction = 1;
    reasons.push("Flexible availability");
  } else {
    const overlap = request.availability.filter((a) => helper.availability.includes(a));
    availabilityFraction = ratio(overlap.length, request.availability.length);
    if (overlap.length > 0) {
      reasons.push(`Available ${listJoin(overlap.map((a) => AVAILABILITY_LABELS[a].toLowerCase()))}`);
    }
  }

  let formatFraction: number;
  if (helper.formats.length === 0) {
    formatFraction = 0.5;
  } else {
    const overlap = request.formats.filter((f) => helper.formats.includes(f));
    formatFraction = overlap.length > 0 ? 1 : 0;
    if (overlap.length > 0) reasons.push(`Can help via ${FORMAT_LABELS[overlap[0]].toLowerCase()}`);
  }

  let communityFraction: number;
  if (request.communityGroupId === null) {
    communityFraction = 0.5;
  } else if (helper.communityGroupId === request.communityGroupId) {
    communityFraction = 1;
    if (helper.communityGroupName) reasons.push(`Also in ${helper.communityGroupName}`);
  } else {
    communityFraction = 0.2;
  }

  const breakdown: Record<MatchComponent, number> = {
    skills: round1(skillFraction * MATCH_WEIGHTS.skills),
    category: round1(categoryFraction * MATCH_WEIGHTS.category),
    availability: round1(availabilityFraction * MATCH_WEIGHTS.availability),
    format: round1(formatFraction * MATCH_WEIGHTS.format),
    community: round1(communityFraction * MATCH_WEIGHTS.community),
  };
  const score = Math.round(Object.values(breakdown).reduce((a, b) => a + b, 0));

  return {
    helperId: helper.id,
    displayName: helper.displayName,
    score: Math.max(0, Math.min(100, score)),
    breakdown,
    reasons,
    matchedSkills: matched.map((s) => s.name),
    offerId: helper.activeOfferId ?? null,
  };
}

function round1(n: number) {
  return Math.round(n * 10) / 10;
}

export function rankHelpers(
  request: MatchableRequest,
  candidates: HelperCandidate[],
  options: { limit?: number; minScore?: number; exclude?: Iterable<string> } = {},
): MatchResult[] {
  const { limit = 6, minScore = 30 } = options;
  const excluded = new Set(options.exclude ?? []);
  return candidates
    .filter((c) => !excluded.has(c.id))
    .map((c) => scoreHelper(request, c))
    .filter((r): r is MatchResult => r !== null && r.score >= minScore)
    .sort((a, b) => b.score - a.score || a.helperId.localeCompare(b.helperId))
    .slice(0, limit);
}

export function rankRequestsForHelper(
  helper: HelperCandidate,
  requests: MatchableRequest[],
  options: { limit?: number; minScore?: number } = {},
): { requestId: string; score: number; reasons: string[] }[] {
  const { limit = 5, minScore = 40 } = options;
  return requests
    .map((r) => ({ r, m: scoreHelper(r, helper) }))
    .filter((x): x is { r: MatchableRequest; m: MatchResult } => x.m !== null && x.m.score >= minScore)
    .sort((a, b) => b.m.score - a.m.score || a.r.id.localeCompare(b.r.id))
    .slice(0, limit)
    .map(({ r, m }) => ({ requestId: r.id, score: m.score, reasons: m.reasons }));
}
