"use client";

import { useActionState, useState } from "react";
import { StepList } from "./ui";
import { LookEditor, type LookDefaults } from "./profile-look";
import { ChoiceChips, Field, FormMessage, Select, SkillPicker, SubmitButton, TextArea, TextInput } from "./forms";
import { Button, cn } from "./ui";
import { saveProfileAction, type ActionState } from "@/lib/actions";
import {
  AVAILABILITY,
  AVAILABILITY_LABELS,
  CATEGORIES,
  CATEGORY_DESCRIPTIONS,
  CATEGORY_LABELS,
  FORMATS,
  FORMAT_LABELS,
  INTENTS,
  INTENT_LABELS,
  type CommunityGroup,
  type Skill,
} from "@/lib/constants";

export type ProfileDefaults = {
  display_name: string;
  bio: string;
  intent: string;
  interests: string[];
  availability: string[];
  formats: string[];
  community_group_id: string | null;
  visibility: string;
  show_history: boolean;
  skills: string[];
};

const STEPS = ["About you", "Skills", "Availability", "Privacy"];

export function ProfileForm({
  mode,
  defaults,
  skills,
  groups,
  look,
}: {
  mode: "onboarding" | "settings";
  defaults: ProfileDefaults;
  skills: Skill[];
  groups: CommunityGroup[];
  look?: LookDefaults;
}) {
  const [state, action] = useActionState<ActionState, FormData>(saveProfileAction, {});
  const [step, setStep] = useState(0);
  const [intent, setIntent] = useState<string[]>([defaults.intent]);
  const fe = state.fieldErrors ?? {};
  const onboarding = mode === "onboarding";
  const show = (i: number) => !onboarding || step === i;
  const openGroup = groups.find((g) => g.slug === "open-community")?.id ?? "";

  return (
    <form action={action} className="relative space-y-8 rounded-[24px] glass p-6 sm:p-8" noValidate>
      <input type="hidden" name="mode" value={mode} />
      <input type="hidden" name="show_history_present" value="1" />

      {onboarding ? (
        <div>
          <StepList steps={STEPS} current={step} />
          <p className="mt-4 text-[13.5px] font-medium text-secondary">Question {step + 1} of {STEPS.length}</p>
        </div>
      ) : null}

      <FormMessage state={state} />

      {!onboarding && look ? (
        <>
          <LookEditor defaults={look} errors={fe} />
          <div className="h-px bg-line" />
        </>
      ) : null}

      <section className={cn("space-y-6", !show(0) && "hidden")}>
        {onboarding ? <StepTitle title="How do you want to use KINDRED?" sub="Most people do both. This only changes what you see first." /> : null}
        <Field label="Display name" htmlFor="display_name" error={fe.display_name} hint="A first name or nickname. No surnames needed.">
          <TextInput id="display_name" name="display_name" defaultValue={defaults.display_name} maxLength={40} invalid={!!fe.display_name} />
        </Field>
        <Field label="I'm here mostly to…" error={fe.intent}>
          <ChoiceChips name="intent" single value={intent} onValueChange={setIntent} options={INTENTS.map((v) => ({ value: v, label: INTENT_LABELS[v] }))} />
        </Field>
      </section>

      <section className={cn("space-y-6", !show(1) && "hidden")}>
        {onboarding ? (
          <StepTitle
            title="What could you help someone with?"
            sub={intent[0] === "request" ? "Even if you're mostly here to ask, everyone has something to pass forward. Pick anything you're comfortable sharing." : "Pick the skills and resources you're happy to share. These power helper recommendations."}
          />
        ) : null}
        <Field label="Skills you can share" error={fe.skills} optional>
          <SkillPicker name="skills" skills={skills} defaultValue={defaults.skills} max={15} />
        </Field>
      </section>

      <section className={cn("space-y-6", !show(2) && "hidden")}>
        {onboarding ? <StepTitle title="What are you interested in, and when are you around?" sub="Used to match you with relevant requests. Never shown as exact times." /> : null}
        <Field label="Interests" error={fe.interests} optional>
          <ChoiceChips name="interests" defaultValue={defaults.interests} options={CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABELS[c], description: CATEGORY_DESCRIPTIONS[c] }))} />
        </Field>
        <Field label="Usually available" error={fe.availability} optional>
          <ChoiceChips name="availability" defaultValue={defaults.availability} options={AVAILABILITY.map((a) => ({ value: a, label: AVAILABILITY_LABELS[a] }))} />
        </Field>
        <Field label="Ways you're comfortable helping or being helped" error={fe.formats} optional hint="In-person help should always happen in a public place.">
          <ChoiceChips name="formats" defaultValue={defaults.formats} options={FORMATS.map((f) => ({ value: f, label: FORMAT_LABELS[f] }))} />
        </Field>
      </section>

      <section className={cn("space-y-6", !show(3) && "hidden")}>
        {onboarding ? <StepTitle title="Your community and privacy" sub="Choose a group to see more relevant requests. You control what others see." /> : null}
        <Field label="Community group" htmlFor="community_group_id" error={fe.community_group_id}>
          <Select
            id="community_group_id"
            name="community_group_id"
            defaultValue={defaults.community_group_id ?? openGroup}
            options={groups.map((g) => ({ value: g.id, label: g.name }))}
          />
        </Field>
        <Field label="Short introduction" htmlFor="bio" error={fe.bio} optional hint="What you enjoy, what you're learning. Please don't include contact details or where you live.">
          <TextArea id="bio" name="bio" defaultValue={defaults.bio} maxLength={500} rows={4} invalid={!!fe.bio} />
        </Field>
        <Field label="Profile visibility" error={fe.visibility}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              { v: "community", t: "Community", d: "Members can see your profile and invite you to help." },
              { v: "private", t: "Private", d: "Only people you're matched with can see you. You won't appear in recommendations." },
            ].map((o) => (
              <label key={o.v} className="flex cursor-pointer gap-3 rounded-2xl bg-surface p-4 ring-1 ring-line transition-all ring-inset hover:ring-line-strong has-[:checked]:bg-accent-soft has-[:checked]:ring-2 has-[:checked]:ring-accent">
                <input type="radio" name="visibility" value={o.v} defaultChecked={defaults.visibility === o.v} className="mt-1 accent-[var(--accent)]" />
                <span>
                  <span className="block text-sm font-medium">{o.t}</span>
                  <span className="block text-xs text-muted">{o.d}</span>
                </span>
              </label>
            ))}
          </div>
        </Field>
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" name="show_history" defaultChecked={defaults.show_history} className="mt-0.5 h-4 w-4 accent-[var(--accent)]" />
          <span>
            Show my contribution history and impact on my profile
            <span className="block text-xs text-muted">Only the numbers. Never who you helped or with what.</span>
          </span>
        </label>
      </section>

      <div className="flex items-center justify-between border-t border-line pt-6">
        {onboarding && step > 0 ? (
          <Button type="button" variant="ghost" onClick={() => setStep((s) => s - 1)}>
            Back
          </Button>
        ) : (
          <span />
        )}
        {onboarding && step < STEPS.length - 1 ? (
          <Button type="button" onClick={() => setStep((s) => s + 1)}>
            Continue
          </Button>
        ) : (
          <SubmitButton size="lg">{onboarding ? "Finish and go to my dashboard" : "Save profile"}</SubmitButton>
        )}
      </div>
    </form>
  );
}

function StepTitle({ title, sub }: { title: string; sub: string }) {
  return (
    <div>
      <h2 className="text-[24px] font-semibold sm:text-[30px]">{title}</h2>
      <p className="mt-1 text-sm text-muted">{sub}</p>
    </div>
  );
}
