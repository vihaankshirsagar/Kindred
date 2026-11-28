"use client";

import { useRef, useState, type ReactNode } from "react";
import { Camera, Trash2 } from "lucide-react";
import { Field, TextInput } from "./forms";
import { Avatar, cn } from "./ui";
import { BANNER_STYLES } from "@/lib/avatar";
import { BANNERS, BANNER_LABELS } from "@/lib/constants";
import { getBrowserClient } from "@/lib/supabase/browser";

export type LookDefaults = {
  userId: string;
  name: string;
  pronouns: string;
  headline: string;
  banner: string;
  avatar_hue: number;
  avatar_path: string | null;
};

const HUES = [215, 230, 262, 300, 330, 0, 25, 45, 140, 160, 190, 210];

async function toSquareWebp(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const side = Math.min(bmp.width, bmp.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  ctx.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, 256, 256);
  bmp.close();
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode"))), "image/webp", 0.86));
}

export function ProfileHeaderPreview({
  name,
  pronouns,
  headline,
  banner,
  hue,
  avatarPath,
  children,
}: {
  name: string;
  pronouns: string;
  headline: string;
  banner: string;
  hue: number;
  avatarPath: string | null;
  children?: ReactNode;
}) {
  return (
    <div className="glass relative overflow-hidden rounded-[24px]">
      <div className="relative h-28 sm:h-36" style={{ background: BANNER_STYLES[banner] ?? BANNER_STYLES.mist }}>
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(80%_120%_at_20%_0%,rgb(255_255_255/0.25),transparent_60%)]" />
      </div>
      <div className="relative px-5 pb-5 sm:px-6">
        <div className="-mt-10 flex flex-wrap items-end justify-between gap-3">
          <Avatar name={name || "?"} hue={hue} size={84} src={avatarPath} className="ring-4 ring-bg" />
          {children}
        </div>
        <p className="mt-3 flex flex-wrap items-baseline gap-x-2 text-[22px] leading-tight font-semibold tracking-[-0.03em]">
          {name || "Your name"}
          {pronouns ? <span className="text-[14px] font-normal tracking-normal text-secondary">{pronouns}</span> : null}
        </p>
        {headline ? <p className="mt-1 text-[15px] text-ink-2">{headline}</p> : null}
      </div>
    </div>
  );
}

export function LookEditor({ defaults, errors }: { defaults: LookDefaults; errors: Record<string, string> }) {
  const [pronouns, setPronouns] = useState(defaults.pronouns);
  const [headline, setHeadline] = useState(defaults.headline);
  const [banner, setBanner] = useState(defaults.banner);
  const [hue, setHue] = useState(defaults.avatar_hue);
  const [path, setPath] = useState<string | null>(defaults.avatar_path);
  const [status, setStatus] = useState<{ busy?: boolean; error?: string; note?: string }>({});
  const fileRef = useRef<HTMLInputElement>(null);
  const hues = HUES.includes(defaults.avatar_hue) ? HUES : [defaults.avatar_hue, ...HUES];

  async function upload(file: File) {
    if (!file.type.startsWith("image/")) return setStatus({ error: "Choose an image file (JPG, PNG or WebP)." });
    if (file.size > 10 * 1024 * 1024) return setStatus({ error: "That image is over 10 MB. Try a smaller one." });
    const sb = getBrowserClient();
    if (!sb) return setStatus({ error: "Uploads aren't available right now." });
    setStatus({ busy: true });
    try {
      const blob = await toSquareWebp(file);
      const name = `${defaults.userId}/avatar-${Date.now()}.webp`;
      const { error } = await sb.storage.from("avatars").upload(name, blob, { contentType: "image/webp", cacheControl: "3600" });
      if (error) throw error;
      const { data: files } = await sb.storage.from("avatars").list(defaults.userId);
      const stale = (files ?? []).map((f) => `${defaults.userId}/${f.name}`).filter((p) => p !== name && p !== defaults.avatar_path);
      if (stale.length) await sb.storage.from("avatars").remove(stale);
      setPath(name);
      setStatus({ note: "Picture ready. Press Save profile to keep it." });
    } catch {
      setStatus({ error: "That picture couldn't be uploaded. Try another one." });
    }
  }

  return (
    <section aria-labelledby="look-h" className="space-y-6">
      <div>
        <h2 id="look-h" className="text-[19px] font-semibold">
          Your look
        </h2>
        <p className="mt-1 text-[14px] text-secondary">How you appear to other members. The preview updates as you go.</p>
      </div>

      <ProfileHeaderPreview name={defaults.name} pronouns={pronouns} headline={headline} banner={banner} hue={hue} avatarPath={path}>
        <div className="flex flex-wrap gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            id="avatar-file"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void upload(f);
              e.target.value = "";
            }}
          />
          <label
            htmlFor="avatar-file"
            className="relative inline-flex h-9 cursor-pointer items-center gap-2 rounded-full bg-ink px-3.5 text-[13px] font-medium text-on-fg transition-opacity hover:opacity-90"
          >
            <Camera className="size-4" /> {status.busy ? "Uploading…" : path ? "Change picture" : "Add picture"}
          </label>
          {path ? (
            <button
              type="button"
              onClick={() => {
                setPath(null);
                setStatus({ note: "Picture removed. Press Save profile to confirm." });
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-secondary ring-1 ring-line-strong transition-colors hover:text-error hover:ring-error/40"
            >
              <Trash2 className="size-4" /> Remove
            </button>
          ) : null}
        </div>
      </ProfileHeaderPreview>
      <input type="hidden" name="avatar_path" value={path ?? ""} />
      <p aria-live="polite" className={cn("-mt-3 text-[13px]", status.error ? "text-error" : "text-secondary")}>
        {status.error ?? status.note ?? "Visible to signed-in members. It doesn't have to be your face. Avoid anything that shows your school or where you live."}
      </p>
      {errors.avatar_path ? <p className="text-[13px] font-medium text-error">{errors.avatar_path}</p> : null}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <Field label="Pronouns" htmlFor="pronouns" optional error={errors.pronouns} hint="For example she/her, he/him, they/them.">
          <TextInput id="pronouns" name="pronouns" maxLength={24} value={pronouns} onValueChange={setPronouns} invalid={!!errors.pronouns} />
        </Field>
        <Field label="Headline" htmlFor="headline" optional error={errors.headline} hint="One line about you, like “Physics fan, happy to explain”.">
          <TextInput id="headline" name="headline" maxLength={80} value={headline} onValueChange={setHeadline} invalid={!!errors.headline} />
        </Field>
      </div>

      <fieldset>
        <legend className="text-[15px] font-medium">Banner</legend>
        <div className="mt-2.5 grid grid-cols-3 gap-2 sm:grid-cols-6">
          {BANNERS.map((b) => (
            <label key={b} className="relative cursor-pointer">
              <input type="radio" name="banner" value={b} checked={banner === b} onChange={() => setBanner(b)} className="peer sr-only" />
              <span
                className="block h-12 rounded-xl ring-1 ring-line transition-all peer-checked:ring-2 peer-checked:ring-ink peer-checked:ring-offset-2 peer-checked:ring-offset-bg peer-focus-visible:outline-2 peer-focus-visible:outline-accent"
                style={{ background: BANNER_STYLES[b] }}
              />
              <span className="mt-1 block text-center text-[12px] text-secondary peer-checked:font-medium peer-checked:text-ink">{BANNER_LABELS[b]}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-[15px] font-medium">Avatar colour</legend>
        <p className="text-[13px] text-secondary">Used when you don&apos;t have a picture.</p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {hues.map((h, i) => (
            <label key={h} className="relative cursor-pointer">
              <input type="radio" name="avatar_hue" value={h} checked={hue === h} onChange={() => setHue(h)} className="peer sr-only" />
              <span className="sr-only">Colour {i + 1}</span>
              <span
                aria-hidden
                className="block size-8 rounded-full ring-1 ring-line transition-transform peer-checked:scale-110 peer-checked:ring-2 peer-checked:ring-ink peer-checked:ring-offset-2 peer-checked:ring-offset-bg peer-focus-visible:outline-2 peer-focus-visible:outline-accent"
                style={{ background: `linear-gradient(140deg, hsl(${h} 22% 62%), hsl(${(h + 30) % 360} 20% 44%))` }}
              />
            </label>
          ))}
        </div>
      </fieldset>
    </section>
  );
}
