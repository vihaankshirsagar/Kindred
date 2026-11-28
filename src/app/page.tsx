import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowUpRight,
  BookOpen,
  Briefcase,
  CircleCheck,
  Flag,
  HandHelping,
  HeartHandshake,
  Laptop,
  Lock,
  MapPin,
  MessagesSquare,
  Package,
  PhoneOff,
  ShieldCheck,
  Sparkles,
  Users,
  Waves,
  Wrench,
} from "lucide-react";
import { HelpDeskDemo, RippleBeams } from "@/components/bento-demos";
import { DemoButton } from "@/components/demo-button";
import { ExpandableFaq } from "@/components/expandable-faq";
import { Reveal, SpotlightCard } from "@/components/fx";
import { LiquidGlass } from "@/components/liquid-glass";
import { AvatarCircles } from "@/components/avatar-circles";
import { Globe } from "@/components/globe";
import { Avatar, BtnArrow, LinkButton, PublicFooter, PublicHeader, cn } from "@/components/ui";
import { aiEngineName } from "@/lib/ai";
import { getViewer } from "@/lib/data";
import { isDemoLoginEnabled } from "@/lib/demo";
import { PHOTOS } from "@/lib/photos";

const TOPICS: [string, typeof BookOpen][] = [
  ["Maths homework", BookOpen],
  ["CV reviews", Briefcase],
  ["Bike repairs", Wrench],
  ["Phone setup", Laptop],
  ["Exam revision", BookOpen],
  ["Lending books", Package],
  ["Interview practice", Briefcase],
  ["Spreadsheets", Laptop],
  ["Moving a sofa", HandHelping],
  ["Settling in somewhere new", HeartHandshake],
];

function Glass({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("glass relative rounded-3xl", className)}>{children}</div>;
}

function Kicker({ children }: { children: ReactNode }) {
  return <p className="text-[13px] font-medium tracking-[-0.01em] text-secondary">{children}</p>;
}

export default async function LandingPage() {
  const viewer = await getViewer();
  const start = viewer ? "/dashboard" : "/signup";
  const offerHref = viewer ? "/offers/new" : "/signup";
  const demoEnabled = isDemoLoginEnabled();

  return (
    <div className="wallpaper relative flex min-h-screen flex-col overflow-x-clip">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-on-fg">
        Skip to main content
      </a>
      <PublicHeader signedIn={!!viewer} />

      <main id="main" className="relative flex-1">
        <section className="relative">
          <div className="mx-auto max-w-[820px] px-5 pt-20 text-center sm:pt-28">
            <Glass className="reveal mx-auto inline-flex items-center gap-2 rounded-full py-1.5 pr-4 pl-1.5 text-[13px] font-medium text-ink-2">
              <span className="relative flex size-6 items-center justify-center rounded-full bg-ink text-on-fg">
                <Sparkles className="size-3.5" />
              </span>
              Community help for students and neighbours
            </Glass>

            <h1 className="reveal mt-8 text-[50px] leading-[1] font-semibold tracking-[-0.025em] sm:text-[74px] lg:text-[88px]" style={{ "--d": "80ms" } as React.CSSProperties}>
              Ask for help.
              <br />
              <span className="accent-text">Pass it on.</span>
            </h1>
            <p className="reveal mx-auto mt-6 max-w-[520px] text-[17px] leading-relaxed text-secondary sm:text-[18px]" style={{ "--d": "160ms" } as React.CSSProperties}>
              KINDRED connects you with people nearby who can help with homework, a CV, a laptop or a wobbly bike. Help someone later, and see how far
              it travels.
            </p>
            <div className="reveal mt-9 flex flex-wrap items-center justify-center gap-3" style={{ "--d": "240ms" } as React.CSSProperties}>
              <LinkButton href={start} size="lg" className="rounded-full">
                {viewer ? "Open your dashboard" : "Ask for help"} <BtnArrow />
              </LinkButton>
              <Link href={offerHref} className="glass relative inline-flex h-13 items-center gap-2 rounded-full px-7 text-[15.5px] font-medium transition-transform hover:-translate-y-px active:scale-[0.98]">
                <HandHelping className="size-[18px]" /> Offer what you know
              </Link>
            </div>
            {!viewer && demoEnabled ? (
              <div className="reveal mt-5 flex justify-center" style={{ "--d": "300ms" } as React.CSSProperties}>
                <DemoButton label="Judging? Try the demo account" className="h-10 w-auto rounded-full px-5 text-[13.5px]" />
              </div>
            ) : null}
          </div>

          <div className="relative mx-auto mt-10 h-[380px] max-w-[1100px] overflow-hidden sm:mt-14 sm:h-[520px] [mask-image:linear-gradient(to_bottom,black_65%,transparent)]">
            <div aria-hidden className="absolute top-[12%] left-1/2 h-[60%] w-[55%] -translate-x-1/2 rounded-full bg-accent opacity-[0.10] blur-[90px] dark:opacity-[0.18]" />
            <div className="reveal absolute top-0 left-1/2 w-[640px] -translate-x-1/2 sm:w-[960px]" style={{ "--d": "300ms" } as React.CSSProperties}>
              <Globe />
            </div>

            <div aria-hidden className="pointer-events-none absolute inset-0 hidden md:block">
              <div className="absolute top-[18%] left-[4%] animate-float lg:left-[8%]">
                <LiquidGlass className="w-[260px] rounded-3xl p-4 text-left" scale={18} aberration={1.5} blur={7}>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-[12.5px] font-medium">
                      <Avatar name="Sarah" hue={220} size={24} /> Sarah
                    </span>
                    <span className="rounded-full bg-ink/5 px-2 py-0.5 text-[11px] font-medium text-secondary">Education</span>
                  </div>
                  <p className="mt-2.5 text-[14px] leading-snug font-semibold">Explain forces before my physics test on Friday</p>
                  <p className="mt-2 flex items-center gap-1 text-[12px] text-secondary">
                    <MapPin className="size-3" /> Online · this week
                  </p>
                  <div className="mt-3 flex items-center gap-2 border-t border-line pt-3">
                    <AvatarCircles
                      size={22}
                      total={5}
                      people={[
                        { name: "Priya", hue: 30 },
                        { name: "Dev", hue: 150 },
                        { name: "Ana", hue: 280 },
                      ]}
                    />
                    <span className="text-[12px] text-secondary">5 helpers know physics</span>
                  </div>
                </LiquidGlass>
              </div>
              <div className="absolute top-[30%] right-[4%] animate-float lg:right-[8%]" style={{ animationDelay: "-2.5s" }}>
                <LiquidGlass className="w-[240px] rounded-3xl p-4 text-left" scale={18} aberration={1.5} blur={7}>
                  <p className="flex items-center gap-1.5 text-[12px] font-medium text-success">
                    <CircleCheck className="size-4" /> Offer accepted
                  </p>
                  <p className="mt-1.5 text-[13.5px] font-medium">Maya will help with your CV on Tuesday</p>
                </LiquidGlass>
              </div>
              <div className="absolute top-[62%] left-1/2 -translate-x-1/2">
                <div className="animate-float" style={{ animationDelay: "-4.5s" }}>
                  <LiquidGlass className="flex items-center gap-3 rounded-full py-2 pr-4 pl-2" bevel={10} scale={12} aberration={1} blur={6}>
                    <AvatarCircles
                      people={[
                        { name: "Yara", hue: 210 },
                        { name: "Ali", hue: 30 },
                        { name: "Dev", hue: 150 },
                        { name: "Priya", hue: 280 },
                      ]}
                    />
                    <span className="text-[13px] font-medium">Your help reached 4 more people</span>
                  </LiquidGlass>
                </div>
              </div>
            </div>
          </div>
          <p className="-mt-6 text-center text-[11.5px] text-faint">Cards show example requests. Globe is decorative.</p>
        </section>

        <section aria-label="Things people ask for" className="mt-16 overflow-hidden py-4 [mask-image:linear-gradient(90deg,transparent,black_15%,black_85%,transparent)]">
          <ul className="flex w-max animate-marquee gap-3 hover:[animation-play-state:paused]">
            {[...TOPICS, ...TOPICS].map(([t, I], i) => (
              <li key={i} aria-hidden={i >= TOPICS.length || undefined}>
                <span className="glass relative flex items-center gap-2 rounded-full px-4 py-2.5 text-[14px] font-medium whitespace-nowrap text-ink-2">
                  <I className="size-4 text-secondary" /> {t}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section id="features" className="mx-auto max-w-[1160px] px-5 py-24 sm:px-8 lg:py-32">
          <Reveal className="mx-auto max-w-2xl text-center">
            <Kicker>Features</Kicker>
            <h2 className="mt-3 text-[36px] sm:text-[50px]">
              Asking is the hard part.
              <br />
              <span className="text-gradient">We make it easy.</span>
            </h2>
          </Reveal>

          <div className="mt-14 grid grid-cols-1 gap-4 md:grid-cols-6">
            <FeatureCard className="md:col-span-4" icon={<Sparkles />} title="A help desk that tidies it up for you" body="Type it however it comes out. It picks a clear title, category and skills out of your words, and you check everything before it's posted.">
              <div className="mt-6 max-w-lg">
                <HelpDeskDemo />
              </div>
            </FeatureCard>

            <FeatureCard className="md:col-span-2" delay={0.06} icon={<Users />} title="Matched by what people know" body="Skills, free time and how they like to help. You see why each person was suggested.">
              <ul className="mt-6 space-y-2">
                {[
                  { n: "Maya", h: 280, s: 86 },
                  { n: "Jordan", h: 190, s: 64 },
                  { n: "Leo", h: 30, s: 41 },
                ].map((p) => (
                  <li key={p.n} className="flex items-center gap-3 rounded-2xl border border-line bg-bg/60 p-2.5">
                    <Avatar name={p.n} hue={p.h} size={30} />
                    <div className="min-w-0 flex-1">
                      <div className="flex justify-between text-[12.5px] font-medium">
                        <span>{p.n}</span>
                        <span className="font-code text-secondary">{p.s}</span>
                      </div>
                      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-ink/[0.07]">
                        <div className="h-full rounded-full bg-ink" style={{ width: `${p.s}%` }} />
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </FeatureCard>

            <FeatureCard className="md:col-span-2" delay={0.04} icon={<ShieldCheck />} title="Safe by default" body="Built for a community that includes teenagers.">
              <ul className="mt-6 space-y-2">
                {(
                  [
                    [PhoneOff, "Phone numbers and emails blocked"],
                    [Lock, "Private chat until you agree"],
                    [Flag, "Report or block anytime"],
                  ] as const
                ).map(([I, t]) => (
                  <li key={t} className="flex items-center gap-3 rounded-xl border border-line bg-bg/60 px-3 py-2.5 text-[13.5px] font-medium">
                    <I className="size-4 text-secondary" /> {t}
                  </li>
                ))}
              </ul>
            </FeatureCard>

            <FeatureCard className="md:col-span-4" delay={0.08} icon={<Waves />} title="Watch kindness travel" body="When someone you helped goes on to help someone else, KINDRED links the two. Your ripple map shows every branch.">
              <div className="mt-2 h-[200px] sm:h-[230px]">
                <RippleBeams />
              </div>
            </FeatureCard>
          </div>
        </section>

        <section className="mx-auto max-w-[1160px] px-5 sm:px-8">
          <Reveal className="relative min-h-[560px] overflow-hidden rounded-[36px]">
            <Image src={PHOTOS.friends.src} alt={PHOTOS.friends.alt} fill sizes="(min-width: 1160px) 1160px, 100vw" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/45 via-black/10 to-transparent" />
            <div className="relative flex min-h-[560px] flex-col justify-end p-4 sm:p-8 lg:justify-center lg:p-12">
              <div className="relative max-w-md overflow-hidden rounded-3xl border border-white/30 bg-white/15 p-7 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.5),0_20px_50px_-15px_rgb(0_0_0/0.5)] backdrop-blur-2xl backdrop-saturate-150">
                <p className="text-[13px] font-medium text-white/75">Real people, close by</p>
                <h2 className="mt-2 text-[30px] text-white sm:text-[38px]">Everyday things. Done together.</h2>
                <p className="mt-3 text-[15px] text-white/80">Homework, CVs, a laptop that won&apos;t cooperate, a chain that keeps slipping. If someone near you knows how, they can say so.</p>
                <ul className="mt-5 space-y-2 text-[14px]">
                  {["Free to use", "Meet online or somewhere public", "Under 18? Tell a parent or guardian first"].map((t) => (
                    <li key={t} className="flex items-center gap-2">
                      <CircleCheck className="size-4 text-white/80" /> {t}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <p className="absolute right-4 bottom-4 rounded-full bg-black/30 px-3 py-1 text-[11px] text-white/80 backdrop-blur">
              Photo:{" "}
              <a href={PHOTOS.friends.page} target="_blank" rel="noreferrer" className="underline">
                {PHOTOS.friends.by}
              </a>{" "}
              / Unsplash
            </p>
          </Reveal>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[
              { p: PHOTOS.studying, t: "Explain forces before my physics test on Friday", k: "Homework & exams" },
              { p: PHOTOS.laptop, t: "Set up video calls on my dad's laptop", k: "Tech & devices" },
            ].map(({ p, t, k }, i) => (
              <Reveal key={k} delay={i * 0.06} className="group relative aspect-[16/11] overflow-hidden rounded-[28px]">
                <Image src={p.src} alt={p.alt} fill sizes="(min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-[1.04]" />
                <div className="absolute inset-x-3 bottom-3 rounded-2xl border border-white/30 bg-white/15 p-4 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.45)] backdrop-blur-2xl backdrop-saturate-150">
                  <p className="text-[12px] font-medium text-white/75">{k}</p>
                  <p className="mt-1 text-[16px] leading-snug font-semibold">&ldquo;{t}&rdquo;</p>
                  <p className="mt-2 text-[10.5px] text-white/65">
                    Photo:{" "}
                    <a href={p.page} target="_blank" rel="noreferrer" className="underline">
                      {p.by}
                    </a>{" "}
                    / Unsplash
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section id="how" className="mx-auto max-w-[1160px] px-5 py-24 sm:px-8 lg:py-32">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
            <Reveal className="lg:sticky lg:top-28 lg:self-start">
              <Kicker>How it works</Kicker>
              <h2 className="mt-3 text-[36px] sm:text-[48px]">
                Three steps.
                <br />
                <span className="text-gradient">No awkward asking.</span>
              </h2>
              <p className="mt-4 max-w-sm text-[16px] text-secondary">Write it like you&apos;d text a friend. KINDRED handles the tidying, the matching and the safety checks.</p>
            </Reveal>
            <ol className="space-y-3">
              {[
                { icon: <MessagesSquare />, t: "Say what you need", b: "The help desk turns a rushed message into a clear post with the right category and skills. You check it before it goes up." },
                { icon: <Users />, t: "Pick someone who fits", b: "People with the right skills and free time see it first. You see why each one was suggested, then choose." },
                { icon: <Waves />, t: "Do it, then pass it on", b: "Chat privately, meet online or somewhere public, and both confirm when it's done. Help someone later and the chain grows." },
              ].map((s, i) => (
                <Reveal as="li" key={s.t} delay={i * 0.08}>
                  <SpotlightCard className="flex gap-5 rounded-3xl border border-line bg-surface/70 p-6 shadow-card backdrop-blur sm:p-7">
                    <span className="glass relative flex size-12 shrink-0 items-center justify-center rounded-2xl text-ink [&_svg]:size-5">{s.icon}</span>
                    <div>
                      <p className="font-code text-[12px] text-faint">0{i + 1}</p>
                      <h3 className="mt-0.5 text-[19px]">{s.t}</h3>
                      <p className="mt-1.5 text-[14.5px] text-secondary">{s.b}</p>
                    </div>
                  </SpotlightCard>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>

        <section id="faq" className="mx-auto max-w-[1160px] px-5 pb-24 sm:px-8 lg:pb-32">
          <Reveal className="mx-auto mb-12 max-w-2xl text-center">
            <Kicker>Questions</Kicker>
            <h2 className="mt-3 text-[36px] sm:text-[48px]">
              Good questions.
              <br />
              <span className="text-gradient">Straight answers.</span>
            </h2>
            <p className="mt-4 text-[16px] text-secondary">Tap a card to open it.</p>
          </Reveal>
          <ExpandableFaq aiHelpDesk={aiEngineName() !== "rules"} />
        </section>

        <section className="px-5 pb-24 sm:px-8 lg:pb-32">
          <Reveal className="relative mx-auto max-w-[1160px] overflow-hidden rounded-[36px] border border-line bg-surface/60">
            <div aria-hidden className="absolute -right-40 -bottom-[60%] w-[720px] opacity-80">
              <Globe />
            </div>
            <div className="relative max-w-xl p-8 sm:p-14">
              <h2 className="text-[36px] sm:text-[52px]">
                Someone near you
                <br />
                <span className="text-gradient">already knows how.</span>
              </h2>
              <p className="mt-4 max-w-md text-[16px] text-secondary">It takes a minute to join. Ask for something, or offer what you&apos;re good at.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <LinkButton href={start} size="lg" className="rounded-full">
                  {viewer ? "Open your dashboard" : "Join KINDRED"} <BtnArrow />
                </LinkButton>
                <Link href="/guidelines" className="glass relative inline-flex h-13 items-center gap-1.5 rounded-full px-6 text-[15px] font-medium">
                  Read the guidelines <ArrowUpRight className="size-4" />
                </Link>
              </div>
            </div>
          </Reveal>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}

function FeatureCard({ icon, title, body, children, className, delay = 0 }: { icon: ReactNode; title: string; body: string; children?: ReactNode; className?: string; delay?: number }) {
  return (
    <Reveal delay={delay} className={className}>
      <SpotlightCard className="h-full rounded-3xl border border-line bg-surface/70 p-6 shadow-card backdrop-blur sm:p-8">
        <span className="glass relative flex size-11 items-center justify-center rounded-2xl text-ink [&_svg]:size-5">{icon}</span>
        <h3 className="mt-5 text-[20px]">{title}</h3>
        <p className="mt-2 max-w-md text-[14.5px] text-secondary">{body}</p>
        {children}
      </SpotlightCard>
    </Reveal>
  );
}
