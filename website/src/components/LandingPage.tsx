"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  ChevronRight,
  HelpCircle,
  Lock,
  ShieldCheck,
  Trash2,
  Heart,
  Check,
  Users,
  Bell,
  Film,
  Calculator,
  Store,
  Globe,
  Menu,
  X,
} from "lucide-react";
import { COMMANDS, CommandItem, COPY, LINKS, assetPath } from "@/lib/content";
import DiscordSimulator from "./DiscordSimulator";
import CountUp from "./CountUp";
import TypewriterHook from "./TypewriterHook";
import Reveal from "./Reveal";

const HOOK_PHRASES = ["right inside Discord.", "without opening.", "one command away."];

export default function LandingPage() {
  const [cmdFilter, setCmdFilter] = useState<"all" | "shop" | "alerts" | "public">("all");
  const cmdTabsRef = useRef<HTMLDivElement>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>("");
  const [stats, setStats] = useState<{
    servers: number;
    users: number;
    commands: number;
    liveCommands: { name: string; description: string; options?: string }[];
    online: boolean;
    live: boolean;
  }>({
    servers: 148,
    users: 11000,
    commands: COMMANDS.length,
    liveCommands: [],
    online: true,
    live: false,
  });

  useEffect(() => {
    fetch("/api/stats", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.servers === "number") {
          setStats((prev) => ({
            ...prev,
            ...data,
            liveCommands: Array.isArray(data.liveCommands) ? data.liveCommands : [],
          }));
        }
      })
      .catch(() => null);
  }, []);

  useEffect(() => {
    const sectionIds = ["simulator", "features", "commands", "resources"];

    const updateActiveSection = () => {
      const scrollPos = window.scrollY + 200;
      let current = "";

      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        const top = el.getBoundingClientRect().top + window.scrollY;
        if (scrollPos >= top) {
          current = `#${id}`;
        }
      }

      setActiveSection(current);
    };

    updateActiveSection();
    window.addEventListener("scroll", updateActiveSection, { passive: true });
    return () => window.removeEventListener("scroll", updateActiveSection);
  }, []);

  useEffect(() => {
    const el = cmdTabsRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const maxScroll = el.scrollWidth - el.clientWidth;
      if (maxScroll <= 0) return;
      if ((e.deltaY > 0 && el.scrollLeft < maxScroll) || (e.deltaY < 0 && el.scrollLeft > 0)) {
        e.preventDefault();
        el.scrollLeft = Math.max(0, Math.min(maxScroll, el.scrollLeft + e.deltaY));
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  const t = COPY.en;

  const mergedCommands: CommandItem[] = [
    ...COMMANDS,
    ...stats.liveCommands
      .filter((lc) => !COMMANDS.some((c) => c.name.toLowerCase() === lc.name.toLowerCase()))
      .map((lc) => ({
        name: lc.name,
        options: lc.options,
        category: "public" as const,
        requiresLogin: false,
        en: lc.description,
        id: lc.description,
      })),
  ];

  const totalCommandsCount = Math.max(stats.commands, mergedCommands.length);

  const filteredCommands =
    cmdFilter === "all" ? mergedCommands : mergedCommands.filter((c) => c.category === cmdFilter);

  const featureItems = [
    {
      icon: Store,
      color: "text-[#ff7b86]",
      title: t.features.cards.storeTitle,
      desc: t.features.cards.storeDesc,
    },
    {
      icon: Calculator,
      color: "text-amber-300",
      title: t.features.cards.vpTitle,
      desc: t.features.cards.vpDesc,
      badge: "NEW",
    },
    {
      icon: Bell,
      color: "text-emerald-400",
      title: t.features.cards.wishlistTitle,
      desc: t.features.cards.wishlistDesc,
    },
    {
      icon: Film,
      color: "text-sky-400",
      title: t.features.cards.skinTitle,
      desc: t.features.cards.skinDesc,
    },
    {
      icon: Users,
      color: "text-violet-400",
      title: t.features.cards.multiTitle,
      desc: t.features.cards.multiDesc,
      badge: "USER INSTALL",
    },
    {
      icon: Globe,
      color: "text-rose-300",
      title: t.features.cards.publicTitle,
      desc: t.features.cards.publicDesc,
    },
  ];

  const navLinks = [
    { href: "#simulator", label: "Simulator" },
    { href: "#features", label: t.nav.features },
    { href: "#commands", label: t.nav.commands },
    { href: "#resources", label: "Help" },
  ];

  return (
    <div className="min-h-screen bg-[#2C2D32] text-white">
      <header className="sticky top-0 z-40 border-b border-white/7 bg-[#2C2D32]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link
            href="/"
            className="text-2xl font-extrabold tracking-[-0.03em] text-[#ff4655] transition-opacity hover:opacity-85"
          >
            VAL<span className="text-white">-13T</span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm text-[#b5bac1] md:flex">
            {navLinks.map((item) => {
              const isExternalRoute = item.href.startsWith("/");
              const isActive = activeSection === item.href;
              if (isExternalRoute) {
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="relative py-1 transition-colors hover:text-white"
                  >
                    {item.label}
                  </Link>
                );
              }
              return (
                <a
                  key={item.href}
                  href={item.href}
                  className={`relative py-1 transition-colors hover:text-white ${
                    isActive ? "font-medium text-white" : ""
                  }`}
                >
                  {item.label}
                  <span
                    className={`absolute right-0 -bottom-0.5 left-0 h-0.5 rounded-full bg-[#ff4655] transition-all duration-300 ${
                      isActive ? "scale-x-100 opacity-100" : "scale-x-0 opacity-0"
                    }`}
                  />
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            <a
              href={LINKS.installUniversal}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-shimmer hidden rounded-lg bg-white px-4 py-1.5 text-sm font-semibold text-black transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_6px_20px_-4px_rgba(255,70,85,0.45)] active:scale-97 sm:inline-block"
            >
              {t.nav.cta}
            </a>

            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen(true)}
              className="cursor-pointer inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#232428] text-white transition-all duration-200 hover:border-[#ff4655]/50 hover:bg-[#1e1f22] active:scale-95 md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      <div
        className={`fixed inset-0 z-50 md:hidden ${
          mobileMenuOpen ? "pointer-events-auto" : "pointer-events-none"
        }`}
      >
        <div
          onClick={() => setMobileMenuOpen(false)}
          className={`absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${
            mobileMenuOpen ? "opacity-100" : "opacity-0"
          }`}
        />

        <aside
          className={`absolute top-0 right-0 flex h-full w-72 max-w-[82vw] flex-col justify-between border-l border-white/8 bg-[#232428] p-6 shadow-2xl transition-transform duration-300 ease-out ${
            mobileMenuOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div>
            <div className="flex items-center justify-between border-b border-white/8 pb-4">
              <span className="text-base font-extrabold tracking-[-0.03em] text-[#ff4655]">
                VAL<span className="text-white">-13T</span>
              </span>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileMenuOpen(false)}
                className="cursor-pointer inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#b5bac1] transition-colors hover:bg-white/6 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="mt-5 flex flex-col gap-1">
              {navLinks.map((item) =>
                item.href.startsWith("/") ? (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#dbdee1] transition-colors hover:bg-white/6 hover:text-white"
                  >
                    {item.label}
                  </Link>
                ) : (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#dbdee1] transition-colors hover:bg-white/6 hover:text-white"
                  >
                    {item.label}
                  </a>
                ),
              )}
              <div className="my-2 h-px bg-white/8" />
              <Link
                href="/faq"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm text-[#949ba4] transition-colors hover:bg-white/6 hover:text-white"
              >
                FAQ
              </Link>
              <Link
                href="/privacy"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm text-[#949ba4] transition-colors hover:bg-white/6 hover:text-white"
              >
                Privacy Policy
              </Link>
              <Link
                href="/terms"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm text-[#949ba4] transition-colors hover:bg-white/6 hover:text-white"
              >
                Terms of Service
              </Link>
            </nav>
          </div>

          <div className="space-y-2.5 border-t border-white/8 pt-5">
            <a
              href={LINKS.installUser}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileMenuOpen(false)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-black"
            >
              <span>Add to My Apps</span>
              <ArrowRight className="h-4 w-4" />
            </a>
            <a
              href={LINKS.installServer}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileMenuOpen(false)}
              className="flex w-full items-center justify-center rounded-xl border border-white/12 bg-[#1e1f22] px-4 py-2.5 text-sm font-medium text-white"
            >
              Add to Server
            </a>
          </div>
        </aside>
      </div>

      <main>
        <section className="mx-auto max-w-6xl px-6 pt-16 pb-14 sm:pt-24 sm:pb-20">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <h1 className="animate-hero text-4xl font-bold tracking-[-0.035em] text-white sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
                {t.hero.titleLine1}
                <span className="block min-h-[2.2em] sm:min-h-[1.2em]">
                  <TypewriterHook phrases={HOOK_PHRASES} />
                </span>
              </h1>

              <p className="animate-hero-delay-1 mt-5 max-w-lg text-base leading-relaxed text-[#b5bac1] sm:text-lg">
                {t.hero.subtitle}
              </p>

              <div className="animate-hero-delay-2 mt-8 flex flex-wrap items-center gap-3.5">
                <a
                  href={LINKS.installUser}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-shimmer group inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-black transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_28px_-6px_rgba(255,70,85,0.45)] active:scale-97"
                >
                  <span>{t.hero.primaryCta}</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </a>

                <a
                  href={LINKS.installServer}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-[#232428] px-6 py-3 text-sm font-medium text-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#ff4655]/50 hover:bg-[#1e1f22] hover:shadow-[0_8px_24px_-10px_rgba(255,70,85,0.3)] active:scale-97"
                >
                  {t.hero.secondaryCta}
                </a>
              </div>

              <div className="animate-hero-delay-3 mt-8 flex flex-wrap items-center gap-6 border-t border-white/8 pt-6">
                <div>
                  <p className="text-lg font-bold text-white">
                    <CountUp value={stats.servers} suffix={stats.live ? "" : "+"} />
                  </p>
                  <p className="text-xs text-[#949ba4]">Discord Servers</p>
                </div>
                <div className="h-7 w-px bg-white/8" />
                <div>
                  <p className="text-lg font-bold text-white">
                    <CountUp value={stats.users} suffix={stats.live ? "" : "+"} />
                  </p>
                  <p className="text-xs text-[#949ba4]">Users</p>
                </div>
                <div className="h-7 w-px bg-white/8" />
                <div>
                  <p className="text-lg font-bold text-white">
                    <CountUp value={totalCommandsCount} duration={650} />
                  </p>
                  <p className="text-xs text-[#949ba4]">Slash Commands</p>
                </div>
                <div className="h-7 w-px bg-white/8" />
                <div>
                  <p className="inline-flex items-center gap-2 text-sm font-semibold text-white">
                    <span className="relative flex h-2.5 w-2.5">
                      {stats.online && (
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                      )}
                      <span
                        className={`relative inline-flex h-2.5 w-2.5 rounded-full ${
                          stats.online ? "bg-[#23a55a]" : "bg-[#f23f42]"
                        }`}
                      />
                    </span>
                    <span className={stats.online ? "text-emerald-400" : "text-rose-400"}>
                      {stats.online ? "Online" : "Offline"}
                    </span>
                  </p>
                  <p className="text-xs text-[#949ba4]">Bot Status</p>
                </div>
              </div>
            </div>

            <div className="animate-hero-delay-2 lg:col-span-6">
              <div className="rounded-2xl border border-white/9 bg-[#232428] p-4 shadow-[0_24px_70px_-20px_rgba(0,0,0,0.55)]">
                <div className="mb-3 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <img
                      src={assetPath("/logo.png")}
                      alt="VAL-13T"
                      className="h-5 w-5 rounded-full"
                    />
                    <span className="font-semibold text-white">Daily Store Preview</span>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-400">
                    <Bell className="h-3 w-3" /> 07:00 AM Auto-DM
                  </span>
                </div>

                <div className="overflow-hidden rounded-lg">
                  <img
                    src={assetPath("/images/store-demo.png")}
                    alt="VAL-13T Daily Store"
                    className="block w-full select-none rounded-lg"
                  />
                </div>

                <div className="mt-3 flex items-center justify-between text-[11px] text-[#949ba4]">
                  <span>Updates daily at 07:00 AM</span>
                  <a
                    href="#simulator"
                    className="inline-flex items-center gap-0.5 font-medium text-[#ff7b86] hover:opacity-80"
                  >
                    Try simulator
                    <ChevronRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="simulator" className="mx-auto max-w-6xl px-6 py-16 sm:py-24">
          <Reveal>
            <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#ff7b86]">
                  Interactive Simulator
                </p>
                <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-white sm:text-4xl">
                  See how VAL-13T works in Discord.
                </h2>
              </div>
              <p className="text-sm text-[#b5bac1]">
                Click any channel on the left to test commands.
              </p>
            </div>

            <DiscordSimulator lang="en" />
          </Reveal>
        </section>

        <section id="features" className="mx-auto max-w-6xl px-6 py-16 sm:py-24">
          <Reveal>
            <div className="mb-10 max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#ff7b86]">
                {t.features.kicker}
              </p>
              <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-white sm:text-4xl">
                {t.features.title}
              </h2>
              <p className="mt-2.5 text-sm text-[#b5bac1] sm:text-base">{t.features.subtitle}</p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featureItems.map((item, idx) => {
              const Icon = item.icon;
              return (
                <Reveal key={item.title} delayMs={idx * 75} className="h-full">
                  <div className="bento-card group flex h-full flex-col justify-between rounded-2xl p-6 transition-all duration-200 hover:-translate-y-1 hover:border-[#ff4655]/35 hover:shadow-[0_14px_32px_-14px_rgba(255,70,85,0.22)]">
                    <div>
                      <div className="flex items-center justify-between">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1e1f22] transition-transform duration-200 group-hover:scale-110">
                          <Icon className={`h-5 w-5 ${item.color}`} />
                        </div>
                        {item.badge && (
                          <span className="rounded-full bg-[#ff4655]/15 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-[#ff7b86]">
                            {item.badge}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-4 text-base font-semibold text-white">{item.title}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#b5bac1]">{item.desc}</p>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </section>

        <section id="commands" className="mx-auto max-w-6xl px-6 py-16 sm:py-24">
          <Reveal>
            <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#ff7b86]">
                  {t.commands.kicker}
                </p>
                <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-white sm:text-4xl">
                  {totalCommandsCount} commands, zero clutter.
                </h2>
              </div>

              <div className="relative max-w-full overflow-hidden rounded-xl border border-white/8 bg-[#232428]">
                <div
                  ref={cmdTabsRef}
                  className="flex items-center gap-1.5 overflow-x-auto p-1 pr-6 scrollbar-none sm:pr-1 [&::-webkit-scrollbar]:hidden"
                >
                  {(["all", "shop", "alerts", "public"] as const).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={(e) => {
                        setCmdFilter(key);
                        e.currentTarget.scrollIntoView({
                          behavior: "smooth",
                          inline: "center",
                          block: "nearest",
                        });
                      }}
                      className={`cursor-pointer shrink-0 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all duration-150 active:scale-95 ${
                        cmdFilter === key
                          ? "bg-white text-black shadow-sm"
                          : "text-[#b5bac1] hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      {key === "all" ? `All (${totalCommandsCount})` : t.commands.filters[key]}
                    </button>
                  ))}
                </div>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-linear-to-l from-[#232428] via-[#232428]/60 to-transparent sm:hidden"
                />
              </div>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {filteredCommands.map((cmd, idx) => (
              <Reveal key={`${cmdFilter}-${cmd.name}`} delayMs={Math.min(idx * 40, 320)}>
                <div className="flex h-full items-start justify-between gap-4 rounded-xl border border-white/8 bg-[#232428] p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#ff4655]/35 hover:bg-[#26272c]">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-semibold text-white">{cmd.name}</span>
                      {cmd.options && (
                        <span className="font-mono text-xs text-[#949ba4]">{cmd.options}</span>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#b5bac1] sm:text-sm">
                      {cmd.en}
                    </p>
                  </div>

                  {cmd.requiresLogin ? (
                    <span className="shrink-0 rounded-full border border-white/8 bg-[#1e1f22] px-2.5 py-0.5 text-[11px] text-[#b5bac1]">
                      {t.commands.oauth}
                    </span>
                  ) : (
                    <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-400">
                      <Check className="h-3 w-3" />
                      {t.commands.noLogin}
                    </span>
                  )}
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section id="resources" className="mx-auto max-w-6xl px-6 py-16 sm:py-20">
          <Reveal>
            <div className="mb-8">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#ff7b86]">
                Guide &amp; FAQ
              </p>
              <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-white sm:text-4xl">
                Need help getting started?
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <Link
                href="/guide"
                className="group flex h-full items-start justify-between gap-4 rounded-2xl border border-white/8 bg-[#232428] p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#ff4655]/40 hover:bg-[#26272c] sm:p-7"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ff4655]/12 text-[#ff7b86]">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-white">Quick Start Guide</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#b5bac1] sm:text-sm">
                      Step-by-step setup for User Install, Riot OAuth2 login, and daily 07:00 AM
                      wishlist alerts.
                    </p>
                    <span className="mt-3.5 inline-flex items-center gap-1 text-xs font-medium text-[#ff7b86]">
                      Read the Guide
                      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                    </span>
                  </div>
                </div>
              </Link>

              <Link
                href="/faq"
                className="group flex h-full items-start justify-between gap-4 rounded-2xl border border-white/8 bg-[#232428] p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#ff4655]/40 hover:bg-[#26272c] sm:p-7"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/12 text-sky-400">
                    <HelpCircle className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-white">
                      Frequently Asked Questions
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#b5bac1] sm:text-sm">
                      Answers on Riot login safety, multi-account switching, User Install, and store
                      reset times.
                    </p>
                    <span className="mt-3.5 inline-flex items-center gap-1 text-xs font-medium text-sky-400">
                      Browse FAQ
                      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                    </span>
                  </div>
                </div>
              </Link>
            </div>
          </Reveal>
        </section>

        <section id="support" className="mx-auto max-w-6xl px-6 py-16 sm:py-20">
          <Reveal>
            <div className="mb-8">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#ff7b86]">
                Privacy &amp; Support
              </p>
              <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-white sm:text-4xl">
                Built for privacy, backed by players.
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <div className="rounded-2xl border border-white/8 bg-[#232428] p-7 transition-all duration-200 hover:border-white/16 sm:p-8">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#ff7b86]">
                  {t.privacy.kicker}
                </p>
                <h3 className="mt-1.5 text-2xl font-bold tracking-tight text-white">
                  {t.privacy.title}
                </h3>

                <div className="mt-6 space-y-4">
                  {[
                    { icon: Lock, color: "text-emerald-400", ...t.privacy.tiles[0] },
                    { icon: ShieldCheck, color: "text-[#ff7b86]", ...t.privacy.tiles[1] },
                    { icon: Trash2, color: "text-amber-300", ...t.privacy.tiles[2] },
                  ].map((tile) => {
                    const Icon = tile.icon;
                    return (
                      <div key={tile.title} className="flex items-start gap-3">
                        <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${tile.color}`} />
                        <div>
                          <p className="text-sm font-semibold text-white">{tile.title}</p>
                          <p className="text-xs text-[#b5bac1]">{tile.desc}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-6 flex items-center gap-5 border-t border-white/8 pt-5 text-xs font-medium">
                  <Link
                    href="/privacy"
                    className="inline-flex items-center gap-1 text-[#ff7b86] hover:opacity-80"
                  >
                    {t.privacy.privacyLink}
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    href="/terms"
                    className="inline-flex items-center gap-1 text-[#b5bac1] hover:text-white"
                  >
                    {t.privacy.termsLink}
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-2xl border border-white/8 bg-[#232428] p-7 transition-all duration-200 hover:border-white/16 sm:p-8">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#ff7b86]">
                    {t.nav.support}
                  </p>
                  <h3 className="mt-1.5 text-2xl font-bold tracking-tight text-white">
                    {t.cta.supportTitle}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#b5bac1]">{t.cta.supportDesc}</p>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <a
                    href={LINKS.donate}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-shimmer support-btn-glow group inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-black transition-all duration-200 hover:-translate-y-0.5 active:scale-97"
                  >
                    <Heart className="h-4 w-4 fill-[#ff4655] text-[#ff4655] transition-transform duration-200 group-hover:scale-125" />
                    {t.cta.supportBtn}
                  </a>
                  <a
                    href={LINKS.supportServer}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-[#1e1f22] px-5 py-3 text-sm font-medium text-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#ff4655]/50 hover:shadow-[0_8px_24px_-10px_rgba(255,70,85,0.3)] active:scale-97"
                  >
                    Support Server
                  </a>
                </div>
              </div>
            </div>
          </Reveal>
        </section>

        <section className="mx-auto max-w-6xl px-6 py-20 text-center sm:py-28">
          <Reveal>
            <div className="mx-auto max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#ff7b86]">
                Get Started
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-white sm:text-5xl">
                Ready to check your store?
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#b5bac1] sm:text-base">
                Invite VAL-13T to your Discord server or add it to your personal apps in seconds.
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <a
                  href={LINKS.installUniversal}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-shimmer group inline-flex items-center gap-2 rounded-xl bg-[#ff4655] px-6 py-3.5 text-sm font-semibold text-white shadow-[0_12px_30px_-10px_rgba(255,70,85,0.65)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#ff5a67] active:scale-97"
                >
                  Invite VAL-13T
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </a>
                <Link
                  href="/guide"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-[#232428] px-6 py-3.5 text-sm font-medium text-white transition-all duration-200 hover:-translate-y-0.5 hover:border-white/25 active:scale-97"
                >
                  Read the Guide
                </Link>
              </div>
            </div>
          </Reveal>
        </section>
      </main>

      <footer className="border-t border-white/8 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 text-xs text-[#949ba4] sm:flex-row">
          <p className="flex flex-wrap items-center justify-center gap-1.5 sm:justify-start">
            <span>
              Made with ❤️ by{" "}
              <a
                href="https://paiz.vercel.app"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-white underline decoration-white/30 underline-offset-4 transition-colors hover:text-[#ff7b86] hover:decoration-[#ff7b86]"
              >
                Paiz
              </a>
            </span>
            <span>·</span>
            <span>Not endorsed by Riot Games.</span>
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2.5 sm:justify-end">
            <Link href="/guide" className="transition-colors hover:text-white">
              Guide
            </Link>
            <Link href="/faq" className="transition-colors hover:text-white">
              FAQ
            </Link>
            <Link href="/changelog" className="transition-colors hover:text-white">
              Changelog
            </Link>
            <Link href="/privacy" className="transition-colors hover:text-white">
              {t.footer.privacy}
            </Link>
            <Link href="/terms" className="transition-colors hover:text-white">
              {t.footer.terms}
            </Link>
            <a
              href={LINKS.supportServer}
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-white"
            >
              {t.footer.support}
            </a>
            <a
              href={LINKS.github}
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-white"
            >
              {t.footer.github}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
