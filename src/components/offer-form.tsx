"use client";

import { useActionState, useState } from "react";
import { ChoiceChips, Field, FormMessage, Select, SkillPicker, SubmitButton, TextArea, TextInput } from "./forms";
import { createOfferAction, type ActionState } from "@/lib/actions";
import {
  AVAILABILITY,
  AVAILABILITY_LABELS,
  CATEGORIES,
  CATEGORY_LABELS,
  FORMATS,
  FORMAT_LABELS,
  type Category,
  type CommunityGroup,
  type Skill,
} from "@/lib/constants";

export function OfferForm({
  skills,
  groups,
  defaults,
}: {
  skills: Skill[];
  groups: CommunityGroup[];
  defaults: { formats: string[]; availability: string[]; community_group_id: string | null; skills: string[] };
}) {
  const [state, action] = useActionState<ActionState, FormData>(createOfferAction, {});
  const [category, setCategory] = useState("");
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="relative max-w-3xl space-y-6 rounded-[24px] glass p-6 sm:p-8" noValidate>
      <FormMessage state={state} />
      <Field label="What can you offer?" htmlFor="title" error={fe.title} hint="A skill, an hour, or something to lend. &ldquo;GCSE maths&rdquo; or &ldquo;spare laptop&rdquo; both work.">
        <TextInput id="title" name="title" maxLength={120} invalid={!!fe.title} />
      </Field>
      <Field label="Description" htmlFor="description" error={fe.description} hint="What you're comfortable doing, your experience, and any limits. No contact details.">
        <TextArea id="description" name="description" rows={5} maxLength={1000} invalid={!!fe.description} />
      </Field>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <Field label="Category" htmlFor="category" error={fe.category}>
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
        <Field label="Max time per week (hours)" htmlFor="max_hours_per_week" error={fe.max_hours_per_week}>
          <TextInput id="max_hours_per_week" name="max_hours_per_week" type="number" min="0.5" max="40" step="0.5" defaultValue="2" />
        </Field>
      </div>
      <Field label="Related skills" error={fe.skills} optional>
        <SkillPicker name="skills" skills={skills} defaultValue={defaults.skills.slice(0, 10)} focusCategory={category as Category} />
      </Field>
      <Field label="Formats" error={fe.formats}>
        <ChoiceChips name="formats" defaultValue={defaults.formats.length ? defaults.formats : ["online"]} options={FORMATS.map((f) => ({ value: f, label: FORMAT_LABELS[f] }))} />
      </Field>
      <Field label="Availability" error={fe.availability}>
        <ChoiceChips name="availability" defaultValue={defaults.availability.length ? defaults.availability : ["flexible"]} options={AVAILABILITY.map((a) => ({ value: a, label: AVAILABILITY_LABELS[a] }))} />
      </Field>
      <Field label="Community group" htmlFor="community_group_id">
        <Select id="community_group_id" name="community_group_id" defaultValue={defaults.community_group_id ?? ""} placeholder="Anyone on KINDRED" options={groups.map((g) => ({ value: g.id, label: g.name }))} />
      </Field>
      <div className="flex justify-end border-t border-line pt-6">
        <SubmitButton size="lg" pendingLabel="Publishing…">
          Publish offer
        </SubmitButton>
      </div>
    </form>
  );
}
