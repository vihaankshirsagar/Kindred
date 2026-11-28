"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { ChoiceChips, Field, FormMessage, Select, SkillPicker, SubmitButton, TextArea, TextInput } from "./forms";
import { VanishTextarea, type VanishHandle } from "./vanish-textarea";
import { Alert, Badge, Button, NotEmergencyNotice } from "./ui";
import { analyzeRequestAction, createRequestAction, type ActionState } from "@/lib/actions";
import type { AnalysisResult, HelpDeskEngine } from "@/lib/ai";
import {
  AVAILABILITY,
  AVAILABILITY_LABELS,
  CATEGORIES,
  CATEGORY_DESCRIPTIONS,
  CATEGORY_LABELS,
  FORMATS,
  FORMAT_LABELS,
  URGENCY,
  URGENCY_LABELS,
  type Category,
  type CommunityGroup,
  type Skill,
} from "@/lib/constants";
import { needsCrisisSupport } from "@/lib/validation";

const EXAMPLES = [
  "physics test on friday and I don't get forces at all. could someone go through it on a call one evening?",
  "my laptop keeps freezing when I open chrome, I'm a total beginner with computers",
  "need someone to look over my CV before I apply for a summer job",
  "just moved here and my bike chain keeps slipping, can anyone show me how to fix it?",
  "want to practise Spanish speaking before my oral exam next week",
];

const ENGINE_INFO: Record<HelpDeskEngine, { label: string; detail: string }> = {
  groq: { label: "Uses AI (Groq)", detail: "A GPT-OSS 120B language model via Groq drafts it. You check everything before posting." },
  rules: { label: "Keyword helper, no AI", detail: "Matches your words against KINDRED's skills and categories. No AI is used." },
};

export function RequestForm({
  skills,
  groups,
  defaults,
  aiEngine,
}: {
  skills: Skill[];
  groups: CommunityGroup[];
  defaults: { formats: string[]; availability: string[]; community_group_id: string | null };
  aiEngine: HelpDeskEngine;
}) {
  const [state, action] = useActionState<ActionState, FormData>(createRequestAction, {});
  const fe = state.fieldErrors ?? {};

  const [raw, setRaw] = useState("");
  const [lastRaw, setLastRaw] = useState("");
  const vanishRef = useRef<VanishHandle>(null);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [analyzing, startAnalyze] = useTransition();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>("");
  const [skillSlugs, setSkillSlugs] = useState<string[]>([]);
  const [tags, setTags] = useState("");
  const [formats, setFormats] = useState<string[]>(defaults.formats.length ? defaults.formats : ["online"]);
  const [availability, setAvailability] = useState<string[]>(defaults.availability.length ? defaults.availability : ["flexible"]);
  const [urgency, setUrgency] = useState<string[]>(["normal"]);
  const [group, setGroup] = useState(defaults.community_group_id ?? "");
  const [aiUsed, setAiUsed] = useState(false);

  const crisis = needsCrisisSupport(`${raw} ${lastRaw} ${title} ${description}`) || analysis?.analysis.safety_flag;

  const analyze = () => {
    setAiError(null);
    const text = raw;
    const vanished = vanishRef.current?.vanish() ?? Promise.resolve();
    startAnalyze(async () => {
      const res = await analyzeRequestAction(text);
      if (!res.ok) {
        vanishRef.current?.restore();
        setAiError(res.error);
        return;
      }
      await vanished;
      setLastRaw(text);
      setRaw("");
      const a = res.result.analysis;
      setAnalysis(res.result);
      setTitle(a.title);
      setDescription(a.description);
      setCategory(a.category);
      setSkillSlugs(a.skills);
      setTags(a.tags.join(", "));
      setUrgency([a.urgency]);
      setAiUsed(true);
    });
  };

  return (
    <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-6">
        <section className="glass relative overflow-hidden rounded-[24px]" aria-labelledby="helpdesk-title">
          <div className="flex flex-wrap items-center gap-3 px-5 pt-5">
            <h2 id="helpdesk-title" className="text-[20px] font-semibold">
              Not sure how to word it?
            </h2>
            <Badge
              tone={aiEngine === "rules" ? "outline" : "green"}
              className="ml-auto"
              title={ENGINE_INFO[aiEngine].detail}
            >
              {ENGINE_INFO[aiEngine].label}
            </Badge>
          </div>
          <div className="space-y-4 p-5">
            <p className="text-[15px] text-secondary">Write it the way you&apos;d say it to a friend, and the help desk will fill in the form below for you. You can change anything before posting.</p>
            <VanishTextarea
              ref={vanishRef}
              value={raw}
              onValueChange={setRaw}
              placeholders={EXAMPLES}
              rows={4}
              maxLength={3000}
              aria-label="Describe what you need in your own words"
            />
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <Button type="button" variant="secondary" onClick={analyze} disabled={analyzing || raw.trim().length < 15}>
                {analyzing ? (
                  <>
                    Drafting
                  </>
                ) : (
                  "Draft it for me"
                )}
              </Button>
              <span className="text-[13.5px] text-secondary">Nothing is posted until you choose &ldquo;Post request&rdquo;.</span>
            </div>
            {aiError ? <Alert tone="error">{aiError}</Alert> : null}
            {analysis ? (
              <Alert tone="success" title="Draft's below. Read it and change anything that's off.">
                {analysis.notice ? <p className="text-[13px]">{analysis.notice}</p> : null}
                {lastRaw && !raw ? (
                  <button type="button" onClick={() => setRaw(lastRaw)} className="mt-1 text-[13px] font-medium underline underline-offset-2 hover:text-ink">
                    Bring back what I wrote
                  </button>
                ) : null}
                {analysis.analysis.clarifying_questions.length ? (
                  <div className="mt-2">
                    <p className="text-[13px] font-semibold">Helpers will probably ask:</p>
                    <ul className="mt-1 list-disc space-y-0.5 pl-5">
                      {analysis.analysis.clarifying_questions.map((q) => (
                        <li key={q}>{q}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </Alert>
            ) : null}
          </div>
        </section>

        {crisis ? (
          <Alert tone="warning" title="It sounds like you might be going through something serious.">
            <p>
              KINDRED volunteers are not counsellors or emergency responders. If you are in danger or thinking about hurting
              yourself, please contact emergency services now (911 / 999 / 112) or, in the US, call or text <strong>988</strong>.
              Talking to a trusted adult, teacher or school counsellor can also help. You can still post a request for peer
              support below.
            </p>
          </Alert>
        ) : null}

        <form action={action} className="relative space-y-6 rounded-[24px] glass p-6 sm:p-8" noValidate>
          <input type="hidden" name="ai_assisted" value={aiUsed ? "true" : "false"} />
          <FormMessage state={state} />

          <Field label="Title" htmlFor="title" error={fe.title} hint="Short and specific. &ldquo;Explain forces before my physics test&rdquo; works better than &ldquo;Physics help&rdquo;.">
            <TextInput id="title" name="title" value={title} onValueChange={setTitle} maxLength={120} invalid={!!fe.title} />
          </Field>
          <Field label="Details" htmlFor="description" error={fe.description} hint="What you need, what you've tried, and what a good outcome looks like. No contact details or addresses.">
            <TextArea id="description" name="description" value={description} onValueChange={setDescription} rows={6} maxLength={2000} invalid={!!fe.description} />
          </Field>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <Field label="Category" htmlFor="category" error={fe.category} hint={category ? CATEGORY_DESCRIPTIONS[category as Category] : undefined}>
              <Select
                id="category"
                name="category"
                value={category}
                onValueChange={setCategory}
                placeholder="Choose a category"
                options={CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABELS[c] }))}
                invalid={!!fe.category}
              />
            </Field>
            <Field label="Community group" htmlFor="community_group_id" error={fe.community_group_id}>
              <Select
                id="community_group_id"
                name="community_group_id"
                value={group}
                onValueChange={setGroup}
                placeholder="Anyone on KINDRED"
                options={groups.map((g) => ({ value: g.id, label: g.name }))}
              />
            </Field>
          </div>

          <Field label="Skills needed" error={fe.skills_needed} optional hint="Helps us recommend the right people.">
            <SkillPicker name="skills_needed" skills={skills} value={skillSlugs} onValueChange={setSkillSlugs} focusCategory={category as Category} />
          </Field>

          <Field label="Tags" htmlFor="tags" error={fe.tags} optional hint="Comma-separated keywords, e.g. forces, test prep">
            <TextInput id="tags" name="tags" value={tags} onValueChange={setTags} invalid={!!fe.tags} />
          </Field>

          <Field label="How would you like help?" error={fe.formats}>
            <ChoiceChips name="formats" value={formats} onValueChange={setFormats} options={FORMATS.map((f) => ({ value: f, label: FORMAT_LABELS[f] }))} />
          </Field>
          {formats.includes("in_person") ? (
            <Alert tone="warning">Meet in a public place, like a library. If you&apos;re under 18, tell a parent or guardian first.</Alert>
          ) : null}

          <Field label="When are you available?" error={fe.availability}>
            <ChoiceChips name="availability" value={availability} onValueChange={setAvailability} options={AVAILABILITY.map((a) => ({ value: a, label: AVAILABILITY_LABELS[a] }))} />
          </Field>

          <Field label="How soon?" error={fe.urgency}>
            <ChoiceChips name="urgency" single value={urgency} onValueChange={setUrgency} options={URGENCY.map((u) => ({ value: u, label: URGENCY_LABELS[u] }))} />
          </Field>

          <div className="flex flex-col-reverse gap-3 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[13px] text-muted">Signed-in members can see it. Your email never appears.</p>
            <SubmitButton size="lg" pendingLabel="Posting">
              Post request
            </SubmitButton>
          </div>
        </form>
      </div>

      <aside className="space-y-4 xl:sticky xl:top-24 xl:self-start">
        <section className="relative rounded-[20px] glass p-5">
          <h2 className="text-[17px] font-semibold">What happens next</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-[14.5px] text-ink-2 marker:font-semibold marker:text-faint">
            {[
              "It goes up on the board for people in your community.",
              "Up to five people with the right skills get a note about it.",
              "Someone offers, or you invite one of them. You pick.",
              "When it's done, you both confirm. Then you could help someone.",
            ].map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </section>
        <NotEmergencyNotice />
      </aside>
    </div>
  );
}
