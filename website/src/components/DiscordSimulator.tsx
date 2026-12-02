"use client";

import { useEffect, useRef, useState } from "react";
import {
  Hash,
  ChevronDown,
  Mic,
  Headphones,
  Settings,
  Plus,
  Smile,
  Gift,
  Inbox,
  HelpCircle,
  Bell,
  Film,
  RefreshCw,
  Play,
  Heart,
  Check,
  Compass,
  X,
  ZoomIn,
  Terminal,
} from "lucide-react";
import { Lang, SKIN_ASSETS, VP_DEMO_CURRENCIES, assetPath } from "@/lib/content";

interface DiscordSimulatorProps {
  lang: Lang;
}

type ChannelId = "store" | "nightmarket" | "vp" | "wishlist" | "skin";

const CHANNELS: {
  id: ChannelId;
  name: string;
  cmd: string;
  desc: string;
  topicEn: string;
  topicId: string;
}[] = [
  {
    id: "store",
    name: "daily-store",
    cmd: "/store",
    desc: "View your 4 daily weapon skins & upgrade videos",
    topicEn: "Check your 4 daily weapon skins & watch upgrade videos",
    topicId: "Cek 4 skin harian dan tonton video upgrade senjata",
  },
  {
    id: "nightmarket",
    name: "night-market",
    cmd: "/nightmarket",
    desc: "Reveal your 6 discounted Night.Market offers",
    topicEn: "Reveal your 6 discounted Night.Market offers",
    topicId: "Buka 6 skin diskon Night.Market kamu",
  },
  {
    id: "vp",
    name: "vp-calculator",
    cmd: "/vp-calculator",
    desc: "Convert VP across 21 official Riot currencies",
    topicEn: "Convert VP across 21 official Riot regional currencies",
    topicId: "Konversi VP ke 21 mata uang regional resmi Riot",
  },
  {
    id: "wishlist",
    name: "wishlist-dm",
    cmd: "/wishlist",
    desc: "Preview 07:00 AM automatic wishlist DM alerts",
    topicEn: "Automatic 07:00 AM DM alerts for your favorite skins",
    topicId: "Notifikasi DM otomatis jam 07:00 AM untuk skin favorit",
  },
  {
    id: "skin",
    name: "skin-lookup",
    cmd: "/skin",
    desc: "Inspect any skin's price, chromas, and finisher video",
    topicEn: "Inspect any skin's price, chromas, and finisher videos",
    topicId: "Cek harga, chroma, dan video finisher skin apa saja",
  },
];

const CHROMAS = [
  { name: "Default", dot: "bg-zinc-300" },
  { name: "Purple", dot: "bg-violet-500" },
  { name: "White", dot: "bg-sky-200" },
  { name: "Black", dot: "bg-rose-500" },
];

export default function DiscordSimulator({ lang }: DiscordSimulatorProps) {
  const [activeChannel, setActiveChannel] = useState<ChannelId>("store");
  const [selectedCurrency, setSelectedCurrency] = useState(VP_DEMO_CURRENCIES[0]);
  const [selectedChroma, setSelectedChroma] = useState(0);
  const [lightboxImage, setLightboxImage] = useState<{ src: string; alt: string } | null>(null);
  const [composerValue, setComposerValue] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const mobileTabsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = mobileTabsRef.current;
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
    if (!lightboxImage) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxImage(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxImage]);

  const current = CHANNELS.find((c) => c.id === activeChannel) ?? CHANNELS[0];

  const query = composerValue.trim().toLowerCase();
  const filteredCommands = query.startsWith("/")
    ? CHANNELS.filter(
        (c) =>
          c.cmd.toLowerCase().includes(query) ||
          c.name.toLowerCase().includes(query.slice(1)) ||
          c.desc.toLowerCase().includes(query.slice(1)),
      )
    : CHANNELS;

  const selectCommand = (id: ChannelId) => {
    setActiveChannel(id);
    setComposerValue("");
    setPickerOpen(false);
    setHighlightedIdx(0);
  };

  const handleComposerChange = (value: string) => {
    setComposerValue(value);
    setHighlightedIdx(0);
    if (value.startsWith("/")) {
      setPickerOpen(true);
    } else if (!value) {
      setPickerOpen(false);
    }
  };

  const handleComposerKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setPickerOpen(false);
      return;
    }

    if (pickerOpen && filteredCommands.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setHighlightedIdx((prev) => (prev + 1) % filteredCommands.length);
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setHighlightedIdx((prev) => (prev - 1 + filteredCommands.length) % filteredCommands.length);
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        const chosen = filteredCommands[highlightedIdx] ?? filteredCommands[0];
        if (chosen) selectCommand(chosen.id);
        return;
      }
    } else if (e.key === "Enter" && composerValue.trim()) {
      e.preventDefault();
      setComposerValue("");
      setPickerOpen(false);
    }
  };

  return (
    <>
      <div className="overflow-hidden rounded-xl border border-white/8 bg-[#2c2d32] shadow-[0_0_0_1px_rgba(0,0,0,0.35),0_1px_2px_rgba(0,0,0,0.4),0_28px_60px_rgba(8,4,2,0.55)]">
        <div className="hidden h-9 items-center justify-between border-b border-white/6 bg-[#2c2d32] px-3.5 md:flex">
          <div className="w-12" />
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#dbdee1]">
            <img
              src={assetPath("/logo.png")}
              alt="VAL-13T"
              className="h-4 w-4 rounded-full object-cover"
            />
            <span>VAL-13T HQ</span>
          </div>
          <div className="flex w-12 items-center justify-end gap-2.5 text-[#abacb2]">
            <Inbox className="h-4 w-4" />
            <HelpCircle className="h-4 w-4" />
          </div>
        </div>

        <div className="relative border-b border-white/8 bg-[#2c2d32] md:hidden">
          <div
            ref={mobileTabsRef}
            role="tablist"
            aria-label="Demo channels"
            className="flex items-center gap-1 overflow-x-auto px-2 pr-12 scrollbar-none [&::-webkit-scrollbar]:hidden"
          >
            {CHANNELS.map((ch) => {
              const active = activeChannel === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={(e) => {
                    setActiveChannel(ch.id);
                    e.currentTarget.scrollIntoView({
                      behavior: "smooth",
                      inline: "center",
                      block: "nearest",
                    });
                  }}
                  className={`cursor-pointer shrink-0 inline-flex h-11 items-center gap-1 border-b-2 px-2.5 text-[13px] font-medium whitespace-nowrap transition-colors ${
                    active
                      ? "border-white text-white"
                      : "border-transparent text-[#abacb2] hover:text-[#dbdee1]"
                  }`}
                >
                  <Hash className="h-3.5 w-3.5 opacity-75" />
                  {ch.name}
                </button>
              );
            })}
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-14 bg-linear-to-l from-[#2c2d32] via-[#2c2d32]/60 to-transparent"
          />
        </div>

        <div className="flex min-h-135">
          <aside className="hidden w-16.5 shrink-0 flex-col items-center gap-2.5 border-r border-white/6 bg-[#2c2d32] py-3 md:flex">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#393a41] text-[#dbdee1]">
              <Compass className="h-5 w-5" />
            </div>
            <div className="h-0.5 w-8 rounded-full bg-white/8" />
            <div className="relative flex items-center justify-center">
              <span className="absolute -left-2.75 h-9 w-1 rounded-r-full bg-white" />
              <img
                src={assetPath("/logo.png")}
                alt="VAL-13T Server"
                className="h-11 w-11 rounded-2xl border border-white/10"
              />
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#393a41] text-[#abacb2]">
              <Plus className="h-5 w-5" />
            </div>
          </aside>

          <aside className="hidden w-56 shrink-0 flex-col justify-between border-r border-white/6 bg-[#2c2d32] md:flex">
            <div>
              <div className="flex h-12 items-center justify-between border-b border-white/6 px-4">
                <span className="text-sm font-semibold text-white">VAL-13T HQ</span>
                <ChevronDown className="h-4 w-4 text-[#abacb2]" />
              </div>

              <div className="px-2 py-3">
                <div className="mb-1.5 flex items-center gap-1 px-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#9d9ea5]">
                  <ChevronDown className="h-3 w-3" />
                  <span>TEXT CHANNELS</span>
                </div>
                <div className="space-y-0.5">
                  {CHANNELS.map((ch) => {
                    const active = activeChannel === ch.id;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => setActiveChannel(ch.id)}
                        className={`cursor-pointer flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm font-medium transition-colors ${
                          active
                            ? "bg-white/10 text-white"
                            : "text-[#abacb2] hover:bg-white/5 hover:text-[#f3f3f4]"
                        }`}
                      >
                        <Hash className="h-4 w-4 shrink-0 opacity-70" />
                        <span className="truncate">{ch.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mx-2 mb-2 flex items-center justify-between rounded-lg border border-white/6 bg-[#232428] px-2.5 py-2">
              <div className="flex items-center gap-2">
                <div className="relative">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#ff4655] text-xs font-bold text-white">
                    K
                  </div>
                  <span className="absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full border-2 border-[#232428] bg-[#23a55a]" />
                </div>
                <div className="leading-tight">
                  <p className="text-xs font-semibold text-white">Kairo</p>
                  <p className="text-[10px] text-[#9d9ea5]">Online</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-[#abacb2]">
                <Mic className="h-4 w-4" />
                <Headphones className="h-4 w-4" />
                <Settings className="h-4 w-4" />
              </div>
            </div>
          </aside>

          <div className="flex flex-1 flex-col justify-between bg-[#323339]">
            <div className="hidden h-12 items-center justify-between border-b border-white/6 px-4 md:flex">
              <div className="flex min-w-0 items-center gap-2">
                <Hash className="h-5 w-5 shrink-0 text-[#9d9ea5]" />
                <span className="text-sm font-semibold text-white">{current.name}</span>
                <span className="hidden h-4 w-px bg-white/10 lg:block" />
                <span className="hidden truncate text-xs text-[#abacb2] lg:block">
                  {lang === "en" ? current.topicEn : current.topicId}
                </span>
              </div>
            </div>

            <div className="flex-1 px-4 pt-4 pb-3 sm:px-5 sm:pt-5">
              <div className="mb-3">
                <h3 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                  Welcome to #{current.name}!
                </h3>
                <p className="mt-0.5 text-xs text-[#abacb2]">
                  {lang === "en" ? current.topicEn : current.topicId}.
                </p>
              </div>

              <div className="my-4 flex items-center gap-3">
                <div className="h-px flex-1 bg-white/8" />
                <span className="text-[11px] font-medium text-[#9d9ea5]">Today</span>
                <div className="h-px flex-1 bg-white/8" />
              </div>

              <div className="mb-1 flex items-center gap-1.5 pl-4 text-xs text-[#c5c6ca]">
                <div className="h-2.5 w-6 rounded-tl-md border-t-2 border-l-2 border-[#595a63]" />
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#ff4655] text-[9px] font-bold text-white">
                  K
                </span>
                <span className="font-medium text-[#76aff6]">Kairo</span>
                <span>used</span>
                <span className="rounded bg-[#5865f2]/25 px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#cdd7ff]">
                  {current.cmd}
                </span>
              </div>

              <div className="flex items-start gap-3.5">
                <img
                  src={assetPath("/logo.png")}
                  alt="VAL-13T"
                  className="mt-0.5 h-10 w-10 shrink-0 rounded-full border border-white/10"
                />

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-white">VAL-13T</span>
                    <span className="inline-flex items-center gap-0.5 rounded bg-[#5865f2] px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-white">
                      <Check className="h-2.5 w-2.5 stroke-3" />
                      APP
                    </span>
                    <span className="text-[11px] text-[#9d9ea5]">07:01 AM</span>
                  </div>

                  {activeChannel === "store" && (
                    <div className="mt-2 max-w-132.5 space-y-2.5">
                      <div className="overflow-hidden rounded-lg border border-white/8 border-l-4 border-l-[#ff4655] bg-[#393a41] p-3.5">
                        <div className="flex items-center gap-2">
                          <div className="flex h-5 w-5 items-center justify-center rounded-full bg-[#ff4655] text-[10px] font-bold text-white">
                            K
                          </div>
                          <span className="text-xs font-semibold text-white">
                            Daily Store for: Kairo#0404
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-[#f3f3f4]">
                          Daily Store resets in{" "}
                          <strong className="text-white">14 hours 22 minutes</strong>
                        </p>

                        <button
                          type="button"
                          onClick={() =>
                            setLightboxImage({
                              src: assetPath("/images/store-demo.png"),
                              alt: "Daily Store for Kairo#0404",
                            })
                          }
                          className="group relative mt-3 block w-full cursor-zoom-in overflow-hidden rounded-md text-left"
                        >
                          <img
                            src={assetPath("/images/store-demo.png")}
                            alt="Daily Store Canvas"
                            className="block w-full select-none rounded-md transition-transform duration-200 group-hover:scale-101"
                          />
                          <span className="pointer-events-none absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-md bg-black/70 px-2 py-1 text-[10px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100">
                            <ZoomIn className="h-3 w-3" /> Expand
                          </span>
                        </button>

                        <p className="mt-2.5 text-[11px] text-[#9d9ea5]">
                          VAL-13T · Today at 07:01 AM
                        </p>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between rounded-lg border border-white/8 bg-[#2c2d32] px-3 py-2 text-xs text-[#c5c6ca]">
                          <span className="inline-flex items-center gap-2">
                            <Film className="h-3.5 w-3.5 text-[#ff7b86]" />
                            Select a skin to watch upgrade video...
                          </span>
                          <ChevronDown className="h-4 w-4" />
                        </div>
                        <div className="inline-flex items-center gap-1.5 rounded-lg border border-white/8 bg-[#008545] px-3.5 py-1.5 text-xs font-medium text-white">
                          <RefreshCw className="h-3.5 w-3.5" />
                          Switch Account
                        </div>
                      </div>
                    </div>
                  )}

                  {activeChannel === "nightmarket" && (
                    <div className="mt-2 max-w-140 space-y-2.5">
                      <div className="overflow-hidden rounded-lg border border-white/8 border-l-4 border-l-[#ff4655] bg-[#393a41] p-3.5">
                        <div className="flex items-center gap-2">
                          <div className="flex h-5 w-5 items-center justify-center rounded-full bg-[#ff4655] text-[10px] font-bold text-white">
                            K
                          </div>
                          <span className="text-xs font-semibold text-white">
                            Night.Market for: Kairo#0404
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-[#f3f3f4]">
                          Night.Market ends in <strong className="text-white">12 days 6 hours</strong>
                        </p>

                        <button
                          type="button"
                          onClick={() =>
                            setLightboxImage({
                              src: assetPath("/images/nightmarket-demo.png"),
                              alt: "Night.Market for Kairo#0404",
                            })
                          }
                          className="group relative mt-3 block w-full cursor-zoom-in overflow-hidden rounded-md text-left"
                        >
                          <img
                            src={assetPath("/images/nightmarket-demo.png")}
                            alt="Night Market Canvas"
                            className="block w-full select-none rounded-md transition-transform duration-200 group-hover:scale-101"
                          />
                          <span className="pointer-events-none absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-md bg-black/70 px-2 py-1 text-[10px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100">
                            <ZoomIn className="h-3 w-3" /> Expand
                          </span>
                        </button>

                        <p className="mt-2.5 text-[11px] text-[#9d9ea5]">
                          VAL-13T · Today at 07:01 AM
                        </p>
                      </div>

                      <div className="inline-flex items-center gap-1.5 rounded-lg border border-white/8 bg-[#008545] px-3.5 py-1.5 text-xs font-medium text-white">
                        <RefreshCw className="h-3.5 w-3.5" />
                        Switch Account
                      </div>
                    </div>
                  )}

                  {activeChannel === "vp" && (
                    <div className="mt-2 max-w-130 space-y-2.5">
                      <div className="rounded-lg border border-white/8 border-l-4 border-l-[#ff4655] bg-[#393a41] p-4">
                        <p className="text-sm font-semibold text-white">
                          VP Calculator · 2,175 VP ({selectedCurrency.code})
                        </p>
                        <div className="my-3 h-px bg-white/8" />
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          <div className="rounded-md bg-[#2c2d32] p-3">
                            <p className="text-[11px] text-[#9d9ea5]">Estimated Value</p>
                            <p className="mt-0.5 text-lg font-bold text-white">
                              {selectedCurrency.estimated}
                            </p>
                          </div>
                          <div className="rounded-md bg-[#2c2d32] p-3">
                            <div className="flex items-center justify-between gap-1">
                              <p className="text-[11px] text-[#9d9ea5]">Cheapest Top-Up</p>
                              <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-400">
                                {selectedCurrency.leftover}
                              </span>
                            </div>
                            <p className="mt-0.5 text-lg font-bold text-white">
                              {selectedCurrency.totalPackPrice}
                            </p>
                            <p className="mt-0.5 text-[10px] text-[#c5c6ca]">
                              {selectedCurrency.packs}
                            </p>
                          </div>
                        </div>
                        <div className="my-3 h-px bg-white/8" />
                        <div className="flex flex-wrap items-center gap-1.5">
                          {VP_DEMO_CURRENCIES.map((cur) => {
                            const active = cur.code === selectedCurrency.code;
                            return (
                              <button
                                key={cur.code}
                                type="button"
                                onClick={() => setSelectedCurrency(cur)}
                                className={`cursor-pointer inline-flex items-center gap-1 rounded-lg border border-white/8 px-2.5 py-1 text-xs font-medium transition-colors ${
                                  active
                                    ? "bg-[#5865f2] text-white"
                                    : "bg-[#2c2d32] text-[#f3f3f4] hover:bg-white/10"
                                }`}
                              >
                                <span>{cur.code}</span>
                              </button>
                            );
                          })}
                          <span className="ml-1 text-[11px] text-[#9d9ea5]">+16 regions</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeChannel === "wishlist" && (
                    <div className="mt-2 max-w-122.5">
                      <div className="rounded-lg border border-white/8 border-l-4 border-l-[#23a55a] bg-[#393a41] p-4">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7ecb94]">
                              <Bell className="h-3.5 w-3.5" />
                              07:00 AM Wishlist Match
                            </div>
                            <h4 className="mt-1 text-sm font-semibold text-white">
                              Kuronami Vandal is in your Daily Store!
                            </h4>
                            <p className="mt-1 text-xs text-[#f3f3f4]">
                              Account: <strong className="text-white">Kairo#0404 (AP)</strong>
                            </p>
                            <p className="mt-0.5 text-xs text-[#f3f3f4]">
                              Price: <strong className="font-mono text-white">2,375 VP</strong>
                            </p>
                          </div>
                          <img
                            src={SKIN_ASSETS.kuronamiVandal}
                            alt="Kuronami Vandal"
                            className="h-14 w-24 shrink-0 rounded-md bg-[#2c2d32] object-contain p-2"
                          />
                        </div>
                        <p className="mt-3 text-[11px] text-[#9d9ea5]">
                          Automatic Daily Store DM · VAL-13T
                        </p>
                      </div>
                    </div>
                  )}

                  {activeChannel === "skin" && (
                    <div className="mt-2 max-w-125 space-y-2.5">
                      <div className="rounded-lg border border-white/8 border-l-4 border-l-[#ff4655] bg-[#393a41] p-4">
                        <p className="text-sm font-semibold text-white">
                          Kuronami Vandal ({CHROMAS[selectedChroma].name})
                        </p>
                        <p className="mt-1 text-xs text-[#c5c6ca]">
                          Exclusive Edition · <strong className="text-white">2,375 VP</strong> · 4
                          Levels
                        </p>
                        <div className="mt-3 flex items-center justify-center rounded-md bg-[#2c2d32] p-5">
                          <img
                            src={SKIN_ASSETS.kuronamiVandal}
                            alt="Kuronami Vandal"
                            className="max-h-20 w-auto object-contain drop-shadow-[0_8px_18px_rgba(0,0,0,0.7)]"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {CHROMAS.map((c, idx) => (
                          <button
                            key={c.name}
                            type="button"
                            onClick={() => setSelectedChroma(idx)}
                            className={`cursor-pointer inline-flex items-center gap-1.5 rounded-lg border border-white/8 px-2.5 py-1.5 text-xs font-medium transition-colors ${
                              selectedChroma === idx
                                ? "bg-[#5865f2] text-white"
                                : "bg-[#3c3d45] text-white hover:bg-white/15"
                            }`}
                          >
                            <span className={`h-2 w-2 rounded-full ${c.dot}`} />
                            {c.name}
                          </button>
                        ))}
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/8 bg-[#008545] px-3 py-1.5 text-xs font-medium text-white">
                          <Heart className="h-3.5 w-3.5" />
                          Add to Wishlist
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-lg border border-white/8 bg-[#3c3d45] px-3 py-1.5 text-xs font-medium text-white">
                          <Play className="h-3 w-3 fill-white" />
                          Level 4 Video
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="relative px-4 pt-2 pb-4">
              {pickerOpen && (
                <div
                  role="listbox"
                  aria-label="VAL-13T slash commands"
                  className="absolute right-4 bottom-17 left-4 z-20 overflow-hidden rounded-xl border border-white/10 bg-[#2c2d32] shadow-2xl"
                >
                  <div className="flex items-center justify-between border-b border-white/6 px-3.5 py-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#9d9ea5]">
                      <img
                        src={assetPath("/logo.png")}
                        alt="VAL-13T"
                        className="h-3.5 w-3.5 rounded-full"
                      />
                      VAL-13T Commands
                    </span>
                    <button
                      type="button"
                      onClick={() => setPickerOpen(false)}
                      className="cursor-pointer text-[11px] text-[#9d9ea5] hover:text-white"
                    >
                      Esc
                    </button>
                  </div>

                  {filteredCommands.length === 0 ? (
                    <p className="px-3.5 py-3 text-xs text-[#9d9ea5]">
                      No matching preview command. Try /store, /nightmarket, /vp-calculator,
                      /wishlist, or /skin.
                    </p>
                  ) : (
                    <div className="p-1.5">
                      {filteredCommands.map((cmd, idx) => (
                        <button
                          key={cmd.id}
                          type="button"
                          role="option"
                          aria-selected={idx === highlightedIdx}
                          onMouseEnter={() => setHighlightedIdx(idx)}
                          onClick={() => selectCommand(cmd.id)}
                          className={`cursor-pointer flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left transition-colors ${
                            idx === highlightedIdx ? "bg-white/10" : "hover:bg-white/6"
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="font-mono text-xs font-semibold text-white">{cmd.cmd}</p>
                            <p className="truncate text-[11px] text-[#abacb2]">{cmd.desc}</p>
                          </div>
                          <span className="shrink-0 text-[10px] font-medium text-[#9d9ea5]">
                            VAL-13T
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center gap-3 rounded-lg border border-white/8 bg-[#393a41] px-3.5 py-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#abacb2] text-[#2c2d32]">
                  <Plus className="h-4 w-4 stroke-3" />
                </span>

                <input
                  ref={inputRef}
                  type="text"
                  value={composerValue}
                  onChange={(e) => handleComposerChange(e.target.value)}
                  onKeyDown={handleComposerKeyDown}
                  placeholder={`Message #${current.name} (type / to try commands)`}
                  aria-label={`Message #${current.name}`}
                  className="w-full min-w-0 bg-transparent text-xs text-[#f3f3f4] placeholder-[#9d9ea5] outline-none sm:text-sm"
                />

                <div className="flex shrink-0 items-center gap-2.5 text-[#abacb2]">
                  <Gift className="hidden h-5 w-5 sm:block" />
                  <Smile className="hidden h-5 w-5 sm:block" />
                  <button
                    type="button"
                    aria-label="Browse VAL-13T commands"
                    onClick={() => {
                      setPickerOpen((open) => !open);
                      inputRef.current?.focus();
                    }}
                    className={`cursor-pointer inline-flex h-7 w-7 items-center justify-center rounded-md transition-colors ${
                      pickerOpen
                        ? "bg-[#5865f2] text-white"
                        : "hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Terminal className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
        >
          <button
            type="button"
            aria-label="Close preview"
            onClick={() => setLightboxImage(null)}
            className="cursor-pointer fixed top-5 right-5 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-[#232428] text-white transition-colors hover:bg-[#313338]"
          >
            <X className="h-5 w-5" />
          </button>

          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-w-5xl flex-col items-center gap-3"
          >
            <img
              src={lightboxImage.src}
              alt={lightboxImage.alt}
              className="max-h-[82vh] w-auto max-w-full rounded-xl shadow-2xl"
            />
            <p className="text-xs text-[#b5bac1]">{lightboxImage.alt}</p>
          </div>
        </div>
      )}
    </>
  );
}
