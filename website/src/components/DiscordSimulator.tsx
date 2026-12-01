"use client";

import { useEffect, useState } from "react";
import {
  Hash,
  ChevronDown,
  Mic,
  Headphones,
  Settings,
  PlusCircle,
  Smile,
  Gift,
  Search,
  Bell,
  Film,
  RefreshCw,
  Play,
  Heart,
  Check,
  Sparkles,
  X,
  ZoomIn,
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
  topicEn: string;
  topicId: string;
}[] = [
  {
    id: "store",
    name: "daily-store",
    cmd: "/store",
    topicEn: "Check your 4 daily weapon skins & watch upgrade videos",
    topicId: "Cek 4 skin harian dan tonton video upgrade senjata",
  },
  {
    id: "nightmarket",
    name: "night-market",
    cmd: "/nightmarket",
    topicEn: "Reveal your 6 discounted Night.Market offers",
    topicId: "Buka 6 skin diskon Night.Market kamu",
  },
  {
    id: "vp",
    name: "vp-calculator",
    cmd: "/vp-calculator",
    topicEn: "Convert VP across 21 official Riot regional currencies",
    topicId: "Konversi VP ke 21 mata uang regional resmi Riot",
  },
  {
    id: "wishlist",
    name: "wishlist-dm",
    cmd: "/wishlist",
    topicEn: "Automatic 07:00 AM DM alerts for your favorite skins",
    topicId: "Notifikasi DM otomatis jam 07:00 WIB untuk skin favorit",
  },
  {
    id: "skin",
    name: "skin-lookup",
    cmd: "/skin",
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

  useEffect(() => {
    if (!lightboxImage) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxImage(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxImage]);

  const current = CHANNELS.find((c) => c.id === activeChannel) ?? CHANNELS[0];

  return (
    <>
    <div className="overflow-hidden rounded-2xl border border-white/[0.1] bg-[#313338] shadow-[0_28px_80px_-20px_rgba(0,0,0,0.65)]">
      {/* Mobile channel pills with right-edge 50% scroll fade hint */}
      <div className="relative border-b border-[#1e1f22] bg-[#2b2d31] md:hidden">
        <div className="flex items-center gap-1.5 overflow-x-auto px-3 py-2.5 pr-12 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {CHANNELS.map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => setActiveChannel(ch.id)}
              className={`cursor-pointer shrink-0 inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                activeChannel === ch.id
                  ? "bg-[#404249] text-white"
                  : "text-[#949ba4] hover:bg-[#35373c] hover:text-[#dbdee1]"
              }`}
            >
              <Hash className="h-3.5 w-3.5 text-[#80848e]" />
              {ch.name}
            </button>
          ))}
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-[#2b2d31] via-[#2b2d31]/55 to-transparent"
        />
      </div>

      <div className="flex min-h-[540px]">
        {/* 1. Discord Server Rail */}
        <aside className="hidden w-[66px] shrink-0 flex-col items-center gap-2.5 bg-[#1e1f22] py-3 md:flex">
          <div className="flex h-11 w-11 items-center justify-center rounded-[22px] bg-[#313338] text-[#dbdee1]">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="h-[2px] w-8 rounded-full bg-[#35363c]" />
          <div className="relative flex items-center justify-center">
            <span className="absolute -left-[11px] h-9 w-1 rounded-r-full bg-white" />
            <img
              src={assetPath("/logo.png")}
              alt="VAL-13T Server"
              className="h-11 w-11 rounded-[16px] border border-white/10"
            />
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-[22px] bg-[#313338] text-emerald-400">
            <PlusCircle className="h-5 w-5" />
          </div>
        </aside>

        {/* 2. Discord Channel Sidebar */}
        <aside className="hidden w-[224px] shrink-0 flex-col justify-between bg-[#2b2d31] md:flex">
          <div>
            {/* Server Header */}
            <div className="flex h-12 items-center justify-between border-b border-[#1e1f22] px-4">
              <span className="text-sm font-semibold text-white">VAL-13T HQ</span>
              <ChevronDown className="h-4 w-4 text-[#b5bac1]" />
            </div>

            {/* Channels list */}
            <div className="px-2 py-3">
              <div className="mb-1.5 flex items-center gap-1 px-1 text-[11px] font-semibold uppercase tracking-wide text-[#949ba4]">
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
                      className={`cursor-pointer flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm font-medium transition-colors ${
                        active
                          ? "bg-[#404249] text-white"
                          : "text-[#949ba4] hover:bg-[#35373c] hover:text-[#dbdee1]"
                      }`}
                    >
                      <Hash className="h-4 w-4 shrink-0 text-[#80848e]" />
                      <span className="truncate">{ch.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Bottom User Status Bar */}
          <div className="flex items-center justify-between bg-[#232428] px-2.5 py-2">
            <div className="flex items-center gap-2">
              <div className="relative">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#ff4655] text-xs font-bold text-white">
                  K
                </div>
                <span className="absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full border-2 border-[#232428] bg-[#23a55a]" />
              </div>
              <div className="leading-tight">
                <p className="text-xs font-semibold text-white">Kairo</p>
                <p className="text-[10px] text-[#949ba4]">Online</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-[#b5bac1]">
              <Mic className="h-4 w-4" />
              <Headphones className="h-4 w-4" />
              <Settings className="h-4 w-4" />
            </div>
          </div>
        </aside>

        {/* 3. Main Discord Chat Area */}
        <div className="flex flex-1 flex-col justify-between bg-[#313338]">
          {/* Channel Top Header */}
          <div className="flex h-12 items-center justify-between border-b border-[#1e1f22]/90 px-4">
            <div className="flex min-w-0 items-center gap-2">
              <Hash className="h-5 w-5 shrink-0 text-[#80848e]" />
              <span className="text-sm font-semibold text-white">{current.name}</span>
              <span className="hidden h-4 w-[1px] bg-white/10 lg:block" />
              <span className="hidden truncate text-xs text-[#949ba4] lg:block">
                {lang === "en" ? current.topicEn : current.topicId}
              </span>
            </div>
            <div className="hidden items-center gap-2 rounded bg-[#1e1f22] px-2.5 py-1 text-xs text-[#949ba4] sm:flex">
              <span>Search</span>
              <Search className="h-3.5 w-3.5" />
            </div>
          </div>

          {/* Message Feed */}
          <div className="flex-1 p-4 sm:p-5">
            {/* Slash command invocation header */}
            <div className="mb-1 flex items-center gap-2 pl-4 text-xs text-[#b5bac1]">
              <div className="h-2.5 w-6 rounded-tl-md border-t-2 border-l-2 border-[#4e5058]" />
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#ff4655] text-[9px] font-bold text-white">
                K
              </span>
              <span className="font-medium text-white">Kairo</span>
              <span>used</span>
              <span className="rounded bg-[#5865f2]/25 px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#c9cdfb]">
                {current.cmd}
              </span>
            </div>

            {/* Bot Message */}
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
                    <Check className="h-2.5 w-2.5 stroke-[3]" />
                    APP
                  </span>
                  <span className="text-[11px] text-[#949ba4]">Today at 07:01 AM</span>
                </div>

                {/* Channel 1: /store with REAL store_background.png */}
                {activeChannel === "store" && (
                  <div className="mt-2 max-w-[530px] space-y-2.5">
                    <div className="overflow-hidden rounded-[4px] border-l-4 border-l-[#ff4655] bg-[#2b2d31] p-3.5">
                      <div className="flex items-center gap-2">
                        <div className="flex h-5 w-5 items-center justify-center rounded-full bg-[#ff4655] text-[10px] font-bold text-white">
                          K
                        </div>
                        <span className="text-xs font-semibold text-white">
                          Daily Store for: Kairo#0404
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-[#dbdee1]">
                        Daily Store resets in <strong className="text-white">14 hours 22 minutes</strong>
                      </p>

                      {/* Authentic rendered Daily Store PNG from StoreDesign.js */}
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
                          className="block w-full select-none rounded-md transition-transform duration-200 group-hover:scale-[1.01]"
                        />
                        <span className="pointer-events-none absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-md bg-black/70 px-2 py-1 text-[10px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100">
                          <ZoomIn className="h-3 w-3" /> Expand
                        </span>
                      </button>

                      <p className="mt-2.5 text-[11px] text-[#949ba4]">
                        VAL-13T · Today at 07:01 AM
                      </p>
                    </div>

                    {/* Real Discord Select Menu + Green Switch Account Button */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between rounded-[4px] border border-[#1e1f22] bg-[#1e1f22] px-3 py-2 text-xs text-[#b5bac1]">
                        <span className="inline-flex items-center gap-2">
                          <Film className="h-3.5 w-3.5 text-[#ff7b86]" />
                          Select a skin to watch upgrade video...
                        </span>
                        <ChevronDown className="h-4 w-4" />
                      </div>
                      <div className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#248046] px-3.5 py-1.5 text-xs font-medium text-white">
                        <RefreshCw className="h-3.5 w-3.5" />
                        Switch Account
                      </div>
                    </div>
                  </div>
                )}

                {/* Channel 2: /nightmarket with REAL nightmarket_background.png */}
                {activeChannel === "nightmarket" && (
                  <div className="mt-2 max-w-[560px] space-y-2.5">
                    <div className="overflow-hidden rounded-[4px] border-l-4 border-l-[#ff4655] bg-[#2b2d31] p-3.5">
                      <div className="flex items-center gap-2">
                        <div className="flex h-5 w-5 items-center justify-center rounded-full bg-[#ff4655] text-[10px] font-bold text-white">
                          K
                        </div>
                        <span className="text-xs font-semibold text-white">
                          Night.Market for: Kairo#0404
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-[#dbdee1]">
                        Night.Market ends in <strong className="text-white">12 days 6 hours</strong>
                      </p>

                      {/* Authentic rendered Night.Market PNG from NightmarketDesign.js */}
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
                          className="block w-full select-none rounded-md transition-transform duration-200 group-hover:scale-[1.01]"
                        />
                        <span className="pointer-events-none absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-md bg-black/70 px-2 py-1 text-[10px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100">
                          <ZoomIn className="h-3 w-3" /> Expand
                        </span>
                      </button>

                      <p className="mt-2.5 text-[11px] text-[#949ba4]">
                        VAL-13T · Today at 07:01 AM
                      </p>
                    </div>

                    <div className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#248046] px-3.5 py-1.5 text-xs font-medium text-white">
                      <RefreshCw className="h-3.5 w-3.5" />
                      Switch Account
                    </div>
                  </div>
                )}

                {/* Channel 3: /vp-calculator (Live interactive Components V2) */}
                {activeChannel === "vp" && (
                  <div className="mt-2 max-w-[520px] space-y-2.5">
                    <div className="rounded-lg border border-white/[0.08] border-l-4 border-l-[#ff4655] bg-[#2b2d31] p-4">
                      <p className="text-sm font-semibold text-white">
                        VP Calculator · 2,175 VP ({selectedCurrency.flag} {selectedCurrency.code})
                      </p>
                      <div className="my-3 h-[1px] bg-white/[0.07]" />
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <div className="rounded-md bg-[#232428] p-3">
                          <p className="text-[11px] text-[#949ba4]">Estimated Value</p>
                          <p className="mt-0.5 text-lg font-bold text-white">
                            {selectedCurrency.estimated}
                          </p>
                        </div>
                        <div className="rounded-md bg-[#232428] p-3">
                          <div className="flex items-center justify-between gap-1">
                            <p className="text-[11px] text-[#949ba4]">Cheapest Top-Up</p>
                            <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-400">
                              {selectedCurrency.leftover}
                            </span>
                          </div>
                          <p className="mt-0.5 text-lg font-bold text-white">
                            {selectedCurrency.totalPackPrice}
                          </p>
                          <p className="mt-0.5 text-[10px] text-[#b5bac1]">{selectedCurrency.packs}</p>
                        </div>
                      </div>
                      <div className="my-3 h-[1px] bg-white/[0.07]" />
                      <div className="flex flex-wrap items-center gap-1.5">
                        {VP_DEMO_CURRENCIES.map((cur) => {
                          const active = cur.code === selectedCurrency.code;
                          return (
                            <button
                              key={cur.code}
                              type="button"
                              onClick={() => setSelectedCurrency(cur)}
                              className={`cursor-pointer inline-flex items-center gap-1 rounded-[4px] px-2.5 py-1 text-xs font-medium transition-colors ${
                                active
                                  ? "bg-[#5865f2] text-white"
                                  : "bg-[#1e1f22] text-[#dbdee1] hover:bg-[#383a40]"
                              }`}
                            >
                              <span>{cur.flag}</span>
                              <span>{cur.code}</span>
                            </button>
                          );
                        })}
                        <span className="ml-1 text-[11px] text-[#949ba4]">+16 regions</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Channel 4: /wishlist 07:00 AM Auto-DM */}
                {activeChannel === "wishlist" && (
                  <div className="mt-2 max-w-[490px]">
                    <div className="rounded-[4px] border-l-4 border-l-[#23a55a] bg-[#2b2d31] p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#23a55a]">
                            <Bell className="h-3.5 w-3.5" />
                            07:00 AM Wishlist Match
                          </div>
                          <h4 className="mt-1 text-sm font-semibold text-white">
                            Kuronami Vandal is in your Daily Store!
                          </h4>
                          <p className="mt-1 text-xs text-[#dbdee1]">
                            Account: <strong className="text-white">Kairo#0404 (AP)</strong>
                          </p>
                          <p className="mt-0.5 text-xs text-[#dbdee1]">
                            Price: <strong className="font-mono text-white">2,375 VP</strong>
                          </p>
                        </div>
                        <img
                          src={SKIN_ASSETS.kuronamiVandal}
                          alt="Kuronami Vandal"
                          className="h-14 w-24 shrink-0 rounded bg-[#1e1f22] object-contain p-2"
                        />
                      </div>
                      <p className="mt-3 text-[11px] text-[#949ba4]">
                        Automatic Daily Store DM · VAL-13T
                      </p>
                    </div>
                  </div>
                )}

                {/* Channel 5: /skin lookup */}
                {activeChannel === "skin" && (
                  <div className="mt-2 max-w-[500px] space-y-2.5">
                    <div className="rounded-[4px] border-l-4 border-l-[#ff4655] bg-[#2b2d31] p-4">
                      <p className="text-sm font-semibold text-white">
                        Kuronami Vandal ({CHROMAS[selectedChroma].name})
                      </p>
                      <p className="mt-1 text-xs text-[#b5bac1]">
                        Exclusive Edition · <strong className="text-white">2,375 VP</strong> · 4 Levels
                      </p>
                      <div className="mt-3 flex items-center justify-center rounded-md bg-[#1e1f22] p-5">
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
                          className={`cursor-pointer inline-flex items-center gap-1.5 rounded-[4px] px-2.5 py-1.5 text-xs font-medium transition-colors ${
                            selectedChroma === idx
                              ? "bg-[#5865f2] text-white"
                              : "bg-[#4e5058] text-white hover:bg-[#5c5f69]"
                          }`}
                        >
                          <span className={`h-2 w-2 rounded-full ${c.dot}`} />
                          {c.name}
                        </button>
                      ))}
                      <span className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#248046] px-3 py-1.5 text-xs font-medium text-white">
                        <Heart className="h-3.5 w-3.5" />
                        Add to Wishlist
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-[4px] bg-[#4e5058] px-3 py-1.5 text-xs font-medium text-white">
                        <Play className="h-3 w-3 fill-white" />
                        Level 4 Video
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Authentic Discord Message Input Bar */}
          <div className="px-4 pb-4">
            <div className="flex items-center justify-between rounded-lg bg-[#383a40] px-3.5 py-2.5 text-sm text-[#949ba4]">
              <div className="flex items-center gap-3">
                <PlusCircle className="h-5 w-5 text-[#b5bac1]" />
                <span className="text-xs sm:text-sm">Message #{current.name}</span>
              </div>
              <div className="flex items-center gap-3 text-[#b5bac1]">
                <Gift className="hidden h-5 w-5 sm:block" />
                <Smile className="h-5 w-5" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    {/* Discord-style Fullscreen Image Lightbox Modal */}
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
