"use client";

import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, BadgeCheck, HeartHandshake, Lock, ShieldCheck, Siren, Sparkles, Users, Waves, X, type LucideIcon } from "lucide-react";

type Item = { id: string; icon: LucideIcon; q: string; teaser: string; a: ReactNode };

const ITEMS: Item[] = [
  {
    id: "what",
    icon: HeartHandshake,
    q: "What is KINDRED?",
    teaser: "A place to ask people nearby for a hand, and offer yours.",
    a: (
      <>
        <p>
          KINDRED is a community help platform. You post what you need, like help with homework, a CV, a laptop or a bike. People with the right
          skills offer, you pick one, and you agree a time in a private chat.
        </p>
        <p>When it&apos;s done you both confirm. If you later help someone else, KINDRED links the two into a chain we call the Kindness Ripple.</p>
      </>
    ),
  },
  {
    id: "free",
    icon: BadgeCheck,
    q: "Is it free?",
    teaser: "Yes. No money changes hands.",
    a: (
      <>
        <p>Yes. Asking and offering are both free.</p>
        <p>The community guidelines don&apos;t allow asking for or sending money, gift cards or bank details. If anyone does, report them.</p>
      </>
    ),
  },
  {
    id: "ai",
    icon: Sparkles,
    q: "How does the help desk work?",
    teaser: "It turns a rushed message into a clear post. You check it first.",
    a: (
      <>
        <p>Write what you need in your own words. The help desk picks out a title, a category, the skills involved and how soon it&apos;s needed.</p>
        <HelpDeskHow />
        <p>Nothing is posted until you&apos;ve checked it and pressed &ldquo;Post request&rdquo;.</p>
      </>
    ),
  },
  {
    id: "match",
    icon: Users,
    q: "How are helpers matched?",
    teaser: "A fit score out of 100 that you can open up and read.",
    a: (
      <>
        <p>Each suggested helper gets a fit score out of 100, built from five parts:</p>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {(
            [
              ["Skills", 40],
              ["Category", 20],
              ["Free time", 20],
              ["Format", 10],
              ["Group", 10],
            ] as const
          ).map(([k, v]) => (
            <li key={k} className="rounded-xl border border-line bg-surface/60 p-2.5 text-center">
              <span className="block font-code text-[18px] font-semibold text-ink">{v}</span>
              <span className="text-[12px]">{k}</span>
            </li>
          ))}
        </ul>
        <p>Open &ldquo;Why we suggested&rdquo; on any helper to see the breakdown. The score is about this request only. It isn&apos;t a rating of anyone.</p>
      </>
    ),
  },
  {
    id: "safe",
    icon: ShieldCheck,
    q: "Is it safe for teenagers?",
    teaser: "Contact details are blocked, chats are private, reports are acted on.",
    a: (
      <>
        <p>Phone numbers, emails and addresses are detected and blocked in posts and messages. You talk in a private thread.</p>
        <p>In-person help means a public place. If you&apos;re under 18, we ask you to tell a parent or guardian first.</p>
        <p>You can report or block anyone. When three different people report a post, it&apos;s hidden until a moderator has looked at it.</p>
      </>
    ),
  },
  {
    id: "ripple",
    icon: Waves,
    q: "What is the Kindness Ripple?",
    teaser: "A map of how help gets passed on.",
    a: (
      <>
        <p>Every exchange that both people confirm becomes a link on the ripple map. If the person you helped goes on to help someone else, the chain continues.</p>
        <p>You can zoom, drag and follow each branch. Demo accounts from the seed script are always labelled, so they never pass as real activity.</p>
      </>
    ),
  },
  {
    id: "privacy",
    icon: Lock,
    q: "Who can see my details?",
    teaser: "Your email, never. Your profile, you decide.",
    a: (
      <>
        <p>Your email address is never shown to other members. Others see the display name you choose.</p>
        <p>
          You can make your profile private, so only people you&apos;re matched with can see you. You can also choose whether your contribution
          numbers appear on your profile. It only ever shows numbers, never who you helped or with what.
        </p>
      </>
    ),
  },
  {
    id: "emergency",
    icon: Siren,
    q: "Is it an emergency service?",
    teaser: "No. Here's who to call instead.",
    a: (
      <>
        <p>No. KINDRED is for everyday help, not emergencies or crisis care.</p>
        <p>If you or someone else is in danger, call 999 (UK), 911 (US) or 112 (EU). In the US you can also call or text 988.</p>
      </>
    ),
  },
];

const AiHelpDeskContext = createContext(false);
function HelpDeskHow() {
  return useContext(AiHelpDeskContext) ? (
    <p>
      It uses an AI language model (GPT-OSS 120B, run by Groq) to draft the request. Only the text you type into the help desk box is sent; never
      your name, email or profile. If the AI is unavailable, a built-in keyword helper does the job instead, and the form says which one was used.
    </p>
  ) : (
    <p>
      It works by matching your words against KINDRED&apos;s list of skills and categories. It doesn&apos;t use AI and doesn&apos;t send your text
      anywhere else.
    </p>
  );
}

export function ExpandableFaq({ aiHelpDesk = false }: { aiHelpDesk?: boolean }) {
  const [active, setActive] = useState<Item | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastTrigger = useRef<HTMLButtonElement | null>(null);
  const uid = useId();

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setActive(null);
    const onDown = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) setActive(null);
    };
    const trigger = lastTrigger.current;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    const t = setTimeout(() => closeRef.current?.focus(), 50);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
      clearTimeout(t);
      trigger?.focus();
    };
  }, [active]);

  return (
    <AiHelpDeskContext.Provider value={aiHelpDesk}>
      <AnimatePresence>
        {active ? (
          <motion.div key="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] bg-bg/50 backdrop-blur-md" />
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {active ? (
          <div className="fixed inset-0 z-[80] grid place-items-center p-4">
            <motion.div
              ref={panelRef}
              layoutId={`card-${active.id}-${uid}`}
              role="dialog"
              aria-modal="true"
              aria-labelledby={`q-${active.id}-${uid}`}
              className="glass relative flex max-h-[85vh] w-full max-w-[560px] flex-col overflow-hidden rounded-[28px]"
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
            >
              <div className="flex items-start gap-4 p-6 pb-4 sm:p-8 sm:pb-5">
                <motion.span layoutId={`icon-${active.id}-${uid}`} className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-ink text-on-fg">
                  <active.icon className="size-5" />
                </motion.span>
                <div className="min-w-0 flex-1 pt-1">
                  <motion.h3 layoutId={`title-${active.id}-${uid}`} id={`q-${active.id}-${uid}`} className="text-[22px] leading-tight font-semibold">
                    {active.q}
                  </motion.h3>
                  <motion.p layoutId={`teaser-${active.id}-${uid}`} className="mt-1 text-[14px] text-secondary">
                    {active.teaser}
                  </motion.p>
                </div>
                <button
                  ref={closeRef}
                  type="button"
                  onClick={() => setActive(null)}
                  aria-label="Close"
                  className="flex size-9 shrink-0 items-center justify-center rounded-full bg-ink/5 text-secondary transition-colors hover:bg-ink/10 hover:text-ink"
                >
                  <X className="size-4" />
                </button>
              </div>
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0, transition: { delay: 0.12 } }}
                exit={{ opacity: 0, transition: { duration: 0.1 } }}
                className="space-y-3 overflow-y-auto border-t border-line px-6 py-5 text-[15px] leading-relaxed text-ink-2 sm:px-8 sm:py-6"
              >
                {active.a}
              </motion.div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>

      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {ITEMS.map((item) => (
          <li key={item.id}>
            <motion.div layoutId={`card-${item.id}-${uid}`} className="glass relative rounded-3xl" transition={{ type: "spring", stiffness: 320, damping: 32 }}>
              <button
                type="button"
                onClick={(e) => {
                  lastTrigger.current = e.currentTarget;
                  setActive(item);
                }}
                aria-haspopup="dialog"
                className="group flex w-full items-center gap-4 rounded-3xl p-4 text-left transition-colors hover:bg-ink/[0.025] sm:p-5"
              >
                <motion.span layoutId={`icon-${item.id}-${uid}`} className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-ink text-on-fg">
                  <item.icon className="size-[18px]" />
                </motion.span>
                <span className="min-w-0 flex-1">
                  <motion.span layoutId={`title-${item.id}-${uid}`} className="block text-[15.5px] font-semibold">
                    {item.q}
                  </motion.span>
                  <motion.span layoutId={`teaser-${item.id}-${uid}`} className="mt-0.5 block truncate text-[13.5px] text-secondary">
                    {item.teaser}
                  </motion.span>
                </span>
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-ink/5 text-secondary transition-all group-hover:bg-ink group-hover:text-on-fg">
                  <ArrowUpRight className="size-4 transition-transform group-hover:rotate-45" />
                </span>
              </button>
            </motion.div>
          </li>
        ))}
      </ul>
    </AiHelpDeskContext.Provider>
  );
}
