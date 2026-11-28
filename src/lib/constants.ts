export const CATEGORIES = [
  "education",
  "technology",
  "emotional_support",
  "accessibility",
  "career",
  "everyday",
  "resources",
  "other",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABELS: Record<Category, string> = {
  education: "Education",
  technology: "Technology",
  emotional_support: "Emotional & social support",
  accessibility: "Accessibility",
  career: "Career guidance",
  everyday: "Everyday assistance",
  resources: "Resource sharing",
  other: "Other",
};

export const CATEGORY_DESCRIPTIONS: Record<Category, string> = {
  education: "Homework, study skills, languages, exam prep",
  technology: "Devices, apps, coding, digital skills",
  emotional_support: "A listening ear, peer mentoring, settling in (not crisis care)",
  accessibility: "Screen readers, accessible documents, sign language",
  career: "Resumes, interviews, applications, next steps",
  everyday: "Cooking, repairs, errands, practical know-how",
  resources: "Lending books, tools, devices, clothing",
  other: "Anything else that fits a helping hand",
};

export const FORMATS = ["online", "in_person", "async"] as const;
export type Format = (typeof FORMATS)[number];
export const FORMAT_LABELS: Record<Format, string> = {
  online: "Online call",
  in_person: "In person (public place)",
  async: "Messages / async",
};

export const AVAILABILITY = ["weekday_daytime", "weekday_evenings", "weekends", "flexible"] as const;
export type Availability = (typeof AVAILABILITY)[number];
export const AVAILABILITY_LABELS: Record<Availability, string> = {
  weekday_daytime: "Weekday daytime",
  weekday_evenings: "Weekday evenings",
  weekends: "Weekends",
  flexible: "Flexible",
};

export const URGENCY = ["low", "normal", "high"] as const;
export type Urgency = (typeof URGENCY)[number];
export const URGENCY_LABELS: Record<Urgency, string> = {
  low: "Whenever",
  normal: "This week",
  high: "Soon",
};

export const INTENTS = ["request", "offer", "both"] as const;
export type Intent = (typeof INTENTS)[number];
export const INTENT_LABELS: Record<Intent, string> = {
  request: "Mostly asking for help",
  offer: "Mostly offering help",
  both: "A bit of both",
};

export const REQUEST_STATUSES = ["open", "matched", "accepted", "in_progress", "completed", "cancelled"] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];
export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  open: "Open",
  matched: "Has offers",
  accepted: "Helper accepted",
  in_progress: "In progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const REPORT_REASONS = ["spam", "inappropriate", "harassment", "safety_concern", "scam", "other"] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];
export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  spam: "Spam",
  inappropriate: "Inappropriate content",
  harassment: "Harassment or bullying",
  safety_concern: "Safety concern",
  scam: "Scam or asking for money",
  other: "Something else",
};

export type Skill = { id: string; slug: string; name: string; category: Category };
export type CommunityGroup = { id: string; slug: string; name: string; description: string };

export const BANNERS = ["mist", "mono", "ocean", "dusk", "meadow", "ember"] as const;
export type Banner = (typeof BANNERS)[number];
export const BANNER_LABELS: Record<Banner, string> = {
  mist: "Mist",
  mono: "Ink",
  ocean: "Ocean",
  dusk: "Dusk",
  meadow: "Meadow",
  ember: "Ember",
};
