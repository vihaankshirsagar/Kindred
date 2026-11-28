import { z } from "zod";
import { AVAILABILITY, BANNERS, CATEGORIES, FORMATS, INTENTS, REPORT_REASONS, URGENCY } from "./constants";

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const PHONE_RE = /(?:\+?\d[\s().-]?){8,}\d/;
const ADDRESS_RE =
  /\b\d{1,5}\s+(?:[A-Z][a-z]+\s){1,3}(?:street|st|road|rd|avenue|ave|lane|ln|drive|dr|court|ct|boulevard|blvd|way|place|pl)\b/i;

const CRISIS_TERMS = [
  "suicide",
  "suicidal",
  "kill myself",
  "end my life",
  "want to die",
  "self harm",
  "self-harm",
  "hurt myself",
  "cutting myself",
  "overdose",
  "being abused",
  "abusing me",
  "not safe at home",
  "unsafe at home",
  "emergency",
];

export function findContactInfo(text: string): "email" | "phone" | null {
  if (EMAIL_RE.test(text)) return "email";
  if (PHONE_RE.test(text)) return "phone";
  return null;
}

export function looksLikeStreetAddress(text: string): boolean {
  return ADDRESS_RE.test(text);
}

export function needsCrisisSupport(text: string): boolean {
  const t = text.toLowerCase();
  return CRISIS_TERMS.some((term) => t.includes(term));
}

const safeText = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .min(min, `${label} needs at least ${min} characters.`)
    .max(max, `${label} can be at most ${max} characters.`)
    .refine((v) => findContactInfo(v) === null, {
      message: "Please don't include email addresses or phone numbers. Coordinate through KINDRED instead.",
    })
    .refine((v) => !looksLikeStreetAddress(v), {
      message: "Please don't share a street address. Agree on a public place once you're matched.",
    });

const slugList = (max: number) =>
  z.array(z.string().regex(/^[a-z0-9-]{2,40}$/)).max(max, `Choose at most ${max}.`);

const tagList = z
  .array(
    z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9][a-z0-9 -]{0,28}[a-z0-9]$/, "Tags use letters, numbers, spaces and dashes."),
  )
  .max(10);

const uuidOrNull = z
  .string()
  .uuid()
  .nullable()
  .or(z.literal("").transform(() => null));

export const requestSchema = z.object({
  title: safeText(5, 120, "Title"),
  description: safeText(20, 2000, "Description"),
  category: z.enum(CATEGORIES, { message: "Choose a category." }),
  skills_needed: slugList(10),
  tags: tagList,
  formats: z.array(z.enum(FORMATS)).min(1, "Choose at least one way to get help."),
  availability: z.array(z.enum(AVAILABILITY)).min(1, "Choose when you're available."),
  urgency: z.enum(URGENCY),
  community_group_id: uuidOrNull,
  ai_assisted: z.boolean(),
});

export const offerSchema = z.object({
  title: safeText(3, 120, "What you're offering"),
  description: safeText(10, 1000, "Description"),
  category: z.enum(CATEGORIES, { message: "Choose a category." }),
  skills: slugList(10),
  formats: z.array(z.enum(FORMATS)).min(1, "Choose at least one format."),
  availability: z.array(z.enum(AVAILABILITY)).min(1, "Choose when you're available."),
  max_hours_per_week: z.coerce.number().min(0.5, "At least 30 minutes.").max(40, "At most 40 hours."),
  community_group_id: uuidOrNull,
});

export const profileSchema = z.object({
  display_name: z
    .string()
    .trim()
    .min(2, "Display name needs at least 2 characters.")
    .max(40)
    .refine((v) => findContactInfo(v) === null, { message: "Display names can't contain contact details." }),
  bio: safeText(0, 500, "Introduction").or(z.literal("")),
  intent: z.enum(INTENTS),
  interests: z.array(z.string().trim().min(2).max(30)).max(12),
  availability: z.array(z.enum(AVAILABILITY)),
  formats: z.array(z.enum(FORMATS)),
  community_group_id: uuidOrNull,
  visibility: z.enum(["community", "private"]),
  show_history: z.boolean(),
  skills: slugList(15),
  pronouns: safeText(0, 24, "Pronouns").or(z.literal("")),
  headline: safeText(0, 80, "Headline").or(z.literal("")),
  banner: z.enum(BANNERS),
  avatar_hue: z.coerce.number().int().min(0).max(359),
  avatar_path: z
    .string()
    .regex(/^[0-9a-f-]{36}\/[A-Za-z0-9._-]+\.(webp|jpg|jpeg|png)$/, "That picture couldn't be saved. Try uploading it again.")
    .max(120)
    .nullable(),
});

export const signupSchema = z.object({
  display_name: profileSchema.shape.display_name,
  email: z.string().trim().email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Use at least 8 characters.")
    .max(72)
    .regex(/[A-Za-z]/, "Include at least one letter.")
    .regex(/\d/, "Include at least one number."),
  agree: z.literal(true, { message: "Please confirm you are 13 or older and agree to the Terms, Privacy Policy and guidelines." }),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export const reportSchema = z.object({
  target_type: z.enum(["user", "request", "offer"]),
  target_id: z.string().uuid(),
  reason: z.enum(REPORT_REASONS),
  details: z.string().trim().max(1000).default(""),
});

export const feedbackSchema = z.object({
  interaction_id: z.string().uuid(),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(500).default(""),
});

export function formList(fd: FormData, key: string): string[] {
  return fd
    .getAll(key)
    .flatMap((v) => (typeof v === "string" ? v.split(",") : []))
    .map((v) => v.trim())
    .filter(Boolean);
}

export function formString(fd: FormData, key: string): string {
  const v = fd.get(key);
  return typeof v === "string" ? v : "";
}

export function formBool(fd: FormData, key: string): boolean {
  const v = fd.get(key);
  return v === "on" || v === "true" || v === "1";
}

export type FieldErrors = Record<string, string>;

export function toFieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

export function isSafeRedirectPath(path: string | null | undefined): path is string {
  return typeof path === "string" && /^\/(?![/\\])/.test(path) && !/[\\\s]/.test(path);
}
