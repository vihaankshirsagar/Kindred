import { describe, expect, it } from "vitest";
import { config } from "dotenv";
import { GroqAnalyzer, analysisSchema } from "@/lib/ai";
import type { Skill } from "@/lib/constants";

config({ path: ".env.local", quiet: true });
const key = process.env.GROQ_API_KEY ?? "";
const live = process.env.npm_lifecycle_event === "test:groq" && key.length > 0;

const catalog: Skill[] = [
  { id: "1", slug: "physics", name: "Physics", category: "education" },
  { id: "2", slug: "math", name: "Mathematics", category: "education" },
  { id: "3", slug: "resume-review", name: "Resume review", category: "career" },
  { id: "4", slug: "cooking", name: "Cooking", category: "everyday" },
];

describe.skipIf(!live)("Groq live", () => {
  it(
    "structures a real request through the Groq API",
    async () => {
      const analyzer = new GroqAnalyzer(key, { model: process.env.GROQ_MODEL || undefined, timeoutMs: 30000 });
      const a = await analyzer.analyze(
        "hi, i have a physics test on friday and i really dont get forces and velocity. could someone explain it online one evening?",
        catalog,
      );
      expect(analysisSchema.safeParse(a).success).toBe(true);
      expect(a.category).toBe("education");
      expect(a.skills).toContain("physics");
      expect(a.safety_flag).toBe(false);
    },
    40000,
  );
});
