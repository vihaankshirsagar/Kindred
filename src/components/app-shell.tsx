"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { motion } from "motion/react";
import {
  Bell,
  ChartNoAxesColumn,
  HandHelping,
  House,
  Inbox,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
  ShieldCheck,
  UserRound,
  Waves,
  type LucideIcon,
} from "lucide-react";
import { Avatar, Logo, buttonClass, cn } from "./ui";
import { ThemeToggle } from "./theme";
import { DynamicIsland, showIsland, type IslandEvent } from "./dynamic-island";
import { Dock } from "./dock";
import { signOutAction } from "@/lib/actions";
import { getBrowserClient } from "@/lib/supabase/browser";

type ShellUser = { id: string; name: string; hue: number; isAdmin: boolean; isDemo: boolean; avatarPath?: string | null };

const subscribeSidebar = (cb: () => void) => {
  window.addEventListener("sidebar-change", cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener("sidebar-change", cb);
    window.removeEventListener("storage", cb);
  };
};
const readSidebar = () => {
  try {
    return localStorage.getItem("sidebar") === "collapsed";
  } catch {
    return false;
  }
};
type NavItem = { href: string; label: string; icon: LucideIcon; badge?: number };

const FLASH: { param: string; path?: RegExp; event: IslandEvent }[] = [
  { param: "created", path: /^\/requests\/[^/]+$/, event: { kind: "success", title: "Your request has been posted", body: "We've told up to five people whose skills fit. You can invite someone too." } },
  { param: "created", path: /^\/offers$/, event: { kind: "success", title: "Your offer is up", body: "You'll be suggested for requests that fit it." } },
  { param: "welcome", event: { kind: "success", title: "You're all set", body: "Ask for help or offer it whenever you like." } },
  { param: "reset", event: { kind: "success", title: "Password changed" } },
  { param: "demo", event: { kind: "info", title: "You're in the demo account", body: "Everything here is labelled demo data. Look around freely." } },
];

export function AppShell({ user, unread, children }: { user: ShellUser; unread: number; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [liveUnread, setLiveUnread] = useState(unread);
  const [serverUnread, setServerUnread] = useState(unread);
  const accountRef = useRef<HTMLDetailsElement>(null);
  if (serverUnread !== unread) {
    setServerUnread(unread);
    setLiveUnread(unread);
  }

  const collapsed = useSyncExternalStore(subscribeSidebar, readSidebar, () => false);
  const toggleCollapsed = () => {
    try {
      localStorage.setItem("sidebar", collapsed ? "open" : "collapsed");
    } catch {}
    window.dispatchEvent(new Event("sidebar-change"));
  };

  useEffect(() => {
    const supabase = getBrowserClient();
    if (!supabase) return;
    const channel = supabase
      .channel(`notifications:${user.id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${user.id}` }, (payload) => {
        setLiveUnread((n) => n + 1);
        const row = payload.new as { title?: string; body?: string; link?: string | null };
        if (row.title) showIsland({ kind: "notice", title: row.title, body: row.body || undefined, href: row.link ?? "/notifications" });
        router.refresh();
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user.id, router]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const el = accountRef.current;
      if (el?.open && !el.contains(e.target as Node)) el.open = false;
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);
  useEffect(() => {
    if (accountRef.current) accountRef.current.open = false;
  }, [pathname]);

  useEffect(() => {
    const url = new URL(window.location.href);
    const flash = FLASH.find((f) => url.searchParams.has(f.param) && (!f.path || f.path.test(pathname)));
    if (!flash) return;
    const t = window.setTimeout(() => {
      url.searchParams.delete(flash.param);
      window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
      showIsland(flash.event);
    }, 250);
    return () => window.clearTimeout(t);
  }, [pathname]);

  const nav: NavItem[] = [
    { href: "/dashboard", label: "Home", icon: House },
    { href: "/requests", label: "Requests", icon: Inbox },
    { href: "/offers", label: "Offers", icon: HandHelping },
    { href: "/ripple", label: "Ripple map", icon: Waves },
    { href: "/impact", label: "Impact", icon: ChartNoAxesColumn },
    { href: "/notifications", label: "Notifications", icon: Bell, badge: liveUnread },
    ...(user.isAdmin ? [{ href: "/admin", label: "Moderation", icon: ShieldCheck }] : []),
  ];
  const isActive = (href: string) =>
    href === "/requests" ? pathname === "/requests" || /^\/requests\/(?!new)/.test(pathname) : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="relative min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-on-fg">
        Skip to main content
      </a>

      <div aria-hidden className="wallpaper pointer-events-none fixed inset-0 -z-10" />

      <aside
        className={cn(
          "glass fixed inset-y-3 left-3 z-40 hidden flex-col rounded-2xl shadow-lift transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] md:flex",
          collapsed ? "w-[72px]" : "w-[248px]",
        )}
      >
        <div className={cn("flex h-16 items-center px-4", collapsed ? "justify-center px-0" : "justify-between")}>
          <Link href="/dashboard" aria-label="KINDRED home" className="rounded-lg">
            <Logo compact={collapsed} />
          </Link>
          {!collapsed ? (
            <button type="button" onClick={toggleCollapsed} aria-label="Collapse sidebar" className="flex size-8 items-center justify-center rounded-lg text-faint transition-colors hover:bg-ink/5 hover:text-ink">
              <PanelLeftClose className="size-[18px]" />
            </button>
          ) : null}
        </div>

        <div className={cn("px-3", collapsed && "px-2.5")}>
          <Link href="/requests/new" className={buttonClass("primary", "md", cn("w-full", collapsed && "px-0"))} aria-label="Ask for help">
            <Plus aria-hidden className="size-[18px]" />
            {!collapsed ? "Ask for help" : null}
          </Link>
        </div>

        <nav aria-label="Main" className={cn("mt-5 flex-1 overflow-y-auto px-3", collapsed && "px-2.5")}>
          {!collapsed ? <p className="mb-2 px-3 text-[11.5px] font-medium text-faint">Menu</p> : null}
          <ul className="space-y-0.5">
            {nav.map((item) => (
              <li key={item.href}>
                <SideLink item={item} active={isActive(item.href)} collapsed={collapsed} />
              </li>
            ))}
          </ul>
        </nav>

        <div className={cn("space-y-1 border-t border-line p-3", collapsed && "px-2.5")}>
          {collapsed ? (
            <button type="button" onClick={toggleCollapsed} aria-label="Expand sidebar" className="flex h-9 w-full items-center justify-center rounded-lg text-faint transition-colors hover:bg-ink/5 hover:text-ink">
              <PanelLeftOpen className="size-[18px]" />
            </button>
          ) : null}
          <ThemeToggle withLabel={!collapsed} className={cn("w-full", collapsed ? "justify-center" : "justify-start px-3")} />
          <details ref={accountRef} className="group relative">
            <summary
              className={cn(
                "flex cursor-pointer list-none items-center gap-2.5 rounded-xl p-1.5 transition-colors hover:bg-ink/5 [&::-webkit-details-marker]:hidden",
                collapsed && "justify-center",
              )}
            >
              <Avatar name={user.name} hue={user.hue} size={32} src={user.avatarPath} />
              {!collapsed ? (
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] font-semibold">{user.name}</span>
                  <span className="block text-[12px] text-faint">{user.isDemo ? "Demo account" : "Member"}</span>
                </span>
              ) : null}
              <span className="sr-only">Account menu</span>
            </summary>
            <AccountMenu userId={user.id} className="absolute bottom-full left-0 mb-2 w-56" />
          </details>
        </div>
      </aside>

      <header className="glass sticky top-0 z-40 flex h-14 items-center justify-between border-x-0 border-t-0 px-4 md:hidden">
        <Link href="/dashboard" aria-label="KINDRED home" className="rounded-lg">
          <Logo />
        </Link>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <Link
            href="/notifications"
            aria-label={liveUnread > 0 ? `Notifications, ${liveUnread} unread` : "Notifications"}
            className="relative flex size-9 items-center justify-center rounded-full hover:bg-ink/5"
          >
            <Bell className="size-[18px]" />
            {liveUnread > 0 ? <span className="absolute top-1 right-1 size-2.5 rounded-full bg-spark ring-2 ring-surface" /> : null}
          </Link>
          <details className="relative">
            <summary className="flex cursor-pointer list-none rounded-full [&::-webkit-details-marker]:hidden">
              <Avatar name={user.name} hue={user.hue} size={30} src={user.avatarPath} />
              <span className="sr-only">Account menu</span>
            </summary>
            <AccountMenu userId={user.id} className="absolute top-full right-0 mt-2 w-56" mobile />
          </details>
        </div>
      </header>

      <div className={cn("transition-[padding] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]", collapsed ? "md:pl-[84px]" : "md:pl-[260px]")}>
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[1180px] px-4 pt-6 pb-28 outline-none sm:px-8 md:pt-10 md:pb-12">
          {children}
        </main>
      </div>

      <DynamicIsland className={collapsed ? "md:left-[calc(50%+42px)]" : "md:left-[calc(50%+130px)]"} />

      <Dock
        className="md:hidden"
        items={[
          { ...nav[0], active: isActive(nav[0].href) },
          { ...nav[1], active: isActive(nav[1].href) },
          { href: "/requests/new", label: "Ask for help", icon: Plus, primary: true, active: pathname === "/requests/new" },
          { ...nav[2], active: isActive(nav[2].href) },
          { ...nav[3], active: isActive(nav[3].href) },
          { ...nav[4], active: isActive(nav[4].href) },
        ]}
      />
    </div>
  );
}

function SideLink({ item, active, collapsed }: { item: NavItem; active: boolean; collapsed: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      title={collapsed ? item.label : undefined}
      className={cn(
        "group relative flex h-10 items-center gap-3 rounded-xl px-3 text-[14px] font-medium transition-colors",
        collapsed && "justify-center px-0",
        active ? "text-ink" : "text-secondary hover:text-ink",
      )}
    >
      {active ? (
        <motion.span layoutId="side-active" transition={{ type: "spring", stiffness: 420, damping: 34 }} className="absolute inset-0 rounded-xl bg-surface shadow-card ring-1 ring-line">
          <span className="absolute top-2 bottom-2 -left-3 w-1 rounded-r-full bg-gradient-accent shadow-[0_0_12px_rgb(var(--glow)/0.9)]" />
        </motion.span>
      ) : (
        <span className="absolute inset-0 rounded-xl transition-colors group-hover:bg-ink/[0.04]" />
      )}
      <Icon aria-hidden className={cn("relative size-[18px] shrink-0 transition-transform group-hover:scale-110", active && "text-accent-strong")} />
      {!collapsed ? <span className="relative flex-1 truncate">{item.label}</span> : <span className="sr-only">{item.label}</span>}
      {item.badge ? (
        <span
          className={cn(
            "relative flex h-5 min-w-5 items-center justify-center rounded-full bg-spark px-1.5 text-[11px] font-semibold text-white shadow-[0_0_10px_var(--spark)]",
            collapsed && "absolute top-0.5 right-1 h-4 min-w-4 px-1 text-[10px]",
          )}
        >
          {item.badge > 9 ? "9+" : item.badge}
        </span>
      ) : null}
    </Link>
  );
}

function AccountMenu({ userId, className, mobile = false }: { userId: string; className?: string; mobile?: boolean }) {
  const item = "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13.5px] text-ink-2 transition-colors hover:bg-ink/5 hover:text-ink";
  return (
    <div className={cn("glass z-50 animate-pop rounded-xl p-1.5 shadow-pop", className)}>
      <Link href={`/profile/${userId}`} className={item}>
        <UserRound className="size-4 text-secondary" /> Your profile
      </Link>
      {mobile ? (
        <>
          <Link href="/offers/new" className={item}>
            <HandHelping className="size-4 text-secondary" /> Offer help
          </Link>
        </>
      ) : null}
      <Link href="/settings" className={item}>
        <Settings className="size-4 text-secondary" /> Settings
      </Link>
      <Link href="/guidelines" className={item}>
        <ShieldCheck className="size-4 text-secondary" /> Guidelines
      </Link>
      <div className="my-1 h-px bg-line" />
      <form action={signOutAction}>
        <button type="submit" className={cn(item, "hover:bg-error-soft hover:text-error")}>
          <LogOut className="size-4" /> Sign out
        </button>
      </form>
    </div>
  );
}
