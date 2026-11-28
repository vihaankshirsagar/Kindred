# KINDRED

**Ask for help. Pass it on.**

KINDRED is a community help platform for students and neighbours. Ask for a hand with homework, a CV, a laptop or a
bike, offer what you know, and see how one favour ripples outward when the person you helped goes on to help someone else.

Built solo by **Vihaan Kshirsagar** ([@vihaankshirsagar](https://github.com/vihaankshirsagar)) for the
**CSC Winter Sparkathon 2026**.

**Live demo: [kindredcsc.vercel.app](https://kindredcsc.vercel.app/)**. Judges: click **"Judging? Try the demo account"** on
the home page to explore a ready-made account without signing up. Everything in it is labelled demo data.

![KINDRED home page](docs/screenshots/01-landing-light.png)

---

## What it does

| | |
| --- | --- |
| **Ask in your own words** | An AI help desk (GPT-OSS 120B via Groq) turns a messy message into a clear request: title, category, skills from KINDRED's list, urgency and questions a helper might ask. You check everything before it's posted. If the AI is unavailable, a keyword helper takes over. |
| **Fair, explainable matching** | Helpers are suggested with a fit score out of 100: skills 40, category 20, free time 20, format 10, group 10. "Why we suggested…" shows every point. It rates the fit for a request, never a person. |
| **The full help lifecycle** | Open → matched → accepted → in progress → completed, with a private chat and both people confirming at the end. |
| **The Kindness Ripple** | Confirmed help becomes links on an interactive map. When someone you helped helps someone else, the chain grows. |
| **Impact** | Personal and community numbers, calculated only from exchanges both people confirmed. |
| **Safety first** | Phone numbers, emails and addresses are blocked in posts and messages. Meet in public, report or block anyone, three reports hide a post for moderation, and not-an-emergency notices throughout. |
| **Profiles your way** | Profile picture, banner, pronouns, headline and avatar colour. Light and dark themes. |

| Help desk | Recommended helpers | Ripple map |
| --- | --- | --- |
| ![Help desk](docs/screenshots/07-help-desk.png) | ![Recommended helpers](docs/screenshots/08-request-matches.png) | ![Ripple map](docs/screenshots/09-ripple-dark.png) |

| Dashboard | Impact | Profile |
| --- | --- | --- |
| ![Dashboard](docs/screenshots/05-dashboard.png) | ![Impact](docs/screenshots/10-impact.png) | ![Profile settings](docs/screenshots/11-profile-settings.png) |

## How it's built

- **Next.js 16** (App Router, server actions) with **React 19**, **TypeScript** and **Tailwind CSS 4**
- **Supabase**: Postgres, Auth, Row Level Security on every table, column-level grants, Realtime notifications and Storage for profile pictures
- **React Flow** for the ripple map, **Motion** for animation, **cobe** for the globe, **lucide-react** icons
- **Groq** (GPT-OSS 120B) for the AI help desk, with a keyword-based fallback
- **zod** validation, **Vitest** unit and integration tests

## Privacy & security

**Legal pages.** A plain-language [Privacy Policy](https://kindredcsc.vercel.app/privacy) and
[Terms of Service](https://kindredcsc.vercel.app/terms). Sign-up requires confirming you're 13 or older (with a parent or
guardian's permission if under 18) and agreeing to the Terms, Privacy Policy and community guidelines. Members can
permanently delete their account from Settings (press and hold to confirm); the shared demo account is protected.

**Cookies.** Only an essential Supabase sign-in cookie, plus theme and sidebar settings saved on the device. No analytics,
ads, tracking or third-party cookies, so a one-time notice explains this instead of a consent banner.

**In the database**
- Row Level Security on every table: people can only read what they should and only change their own rows.
- Column-level update grants stop users setting fields like `is_admin`, `is_demo` or a request's status directly.
  Status changes go through checked database functions.
- Private profiles are only visible to people you're matched with. Blocking hides both people from each other.
- Profile pictures are resized on the device (which strips photo location data) and stored in a folder only their
  owner can write to.
- Account deletion runs through a guarded database function that can only delete the signed-in member.

**In the app**
- Security headers on every response: Content-Security-Policy (scripts, styles and fonts only from the site itself;
  network calls only to the site and Supabase), Strict-Transport-Security, X-Frame-Options `DENY`,
  X-Content-Type-Options, Referrer-Policy, Cross-Origin-Opener-Policy and a locked-down Permissions-Policy.
- Redirect targets after sign-in, email links and notifications are checked so they can never leave the site.
- All input is validated on the server with zod; phone numbers, emails and street addresses are blocked in posts
  and messages.
- The help desk only sends the text typed into its box to Groq (no names, emails or profile data), is limited to 8
  drafts per member every 10 minutes, and falls back to a built-in keyword helper if the AI is unavailable.
- The Supabase secret key is only used on the server, to sign judges in to the demo account; it never reaches the
  browser.

## Credits

Open-source libraries: Next.js, React, Tailwind CSS, Supabase JS, React Flow, Motion, cobe, lucide-react,
zod, Vitest. Fonts: Bricolage Grotesque, Hanken Grotesk, Geist Mono. UI ideas from uiverse.io, and these components
were rebuilt in KINDRED's style:
[Liquid Glass](https://ui.aceternity.com/components/liquid-glass),
[Placeholders and Vanish Input](https://ui.aceternity.com/components/placeholders-and-vanish-input) (Aceternity UI);
[Avatar Circles](https://magicui.design/docs/components/avatar-circles),
[Dock](https://magicui.design/docs/components/dock),
[Number Ticker](https://magicui.design/docs/components/number-ticker),
[Animated List](https://magicui.design/docs/components/animated-list),
[Blur Fade](https://magicui.design/docs/components/blur-fade) (Magic UI);
[Dynamic Island](https://www.cult-ui.com/docs/components/dynamic-island) (Cult UI);
[Hold Button](https://reactbits.dev/micro/hold-button) (React Bits).
Photos are free Unsplash images, credited in the app. Demo accounts are created by a script and labelled "Demo data".

## Run it locally

Needs Node 22.12+ and Docker Desktop.

```bash
npm install
npx supabase start              # local Postgres, Auth, Realtime, Storage; applies the migrations
cp .env.example .env.local      # fill in from: npx supabase status -o env
npm run seed:demo               # labelled demo accounts and activity, including the judge demo account
npm run dev                     # http://localhost:3000
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / serve |
| `npm run lint` · `npm run typecheck` | ESLint · route types + TypeScript |
| `npm test` | Unit and integration tests (integration tests skip if Supabase isn't running) |
| `npm run seed:demo -- --reset` | Recreate the demo data |

### Deploying

Push the migrations to a hosted Supabase project (`npx supabase db push`), then deploy on Vercel with these environment
variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_APP_URL`, and optionally
`GROQ_API_KEY` (AI help desk). The judge demo button works automatically with Vercel's Supabase integration; seed the
live database once with `npm run seed:demo -- --allow-remote`.

## Project layout

```
src/app/            pages (landing, auth, the signed-in app under (app)/)
src/components/     UI kit, cards, forms, ripple map, globe, profile editor
src/lib/            data access, server actions, matching, help desk, validation
supabase/migrations schema, security rules, lifecycle functions, storage
scripts/            demo data seeding
tests/              Vitest unit and integration tests
docs/screenshots/   screenshots used in this README
```

## Safety notice

KINDRED is not an emergency or crisis service. If someone is in danger, call 999 (UK), 911 (US) or 112 (EU). In the US
you can also call or text 988.

## License

© 2026 Vihaan Kshirsagar. All rights reserved. The code is published for viewing and judging; no permission is granted
to copy, modify or redistribute it.
