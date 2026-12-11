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
  Check,
  Compass,
  X,
  ZoomIn,
  Terminal,
  Eye,
  AlertTriangle,
  RotateCcw,
} from "lucide-react";
import { Lang, SKIN_ASSETS, VP_DEMO_CURRENCIES, assetPath } from "@/lib/content";

interface DiscordSimulatorProps {
  lang: Lang;
}

type ChannelId = "store" | "nightmarket" | "vp" | "wishlist" | "skin";

const VP_EMOJI = "https://cdn.discordapp.com/emojis/974611751146496020.webp?size=80";
const VAL_EMOJI = "https://cdn.discordapp.com/emojis/965476928930852864.webp?size=80";

const TIER_ICONS = {
  Select: "https://media.valorant-api.com/contenttiers/12683d76-48d7-84a3-4e09-6985794f0445/displayicon.png",
  Deluxe: "https://media.valorant-api.com/contenttiers/0cebb8be-46d7-c12a-d306-e9907bfc5a25/displayicon.png",
  Premium: "https://media.valorant-api.com/contenttiers/60bca009-4182-7998-dee7-b8a2558dc369/displayicon.png",
  Exclusive: "https://media.valorant-api.com/contenttiers/e046854e-406c-37f4-6607-19a9ba8426fc/displayicon.png",
};

const TIER_COLORS: Record<"Select" | "Deluxe" | "Premium" | "Exclusive", string> = {
  Select: "#5A9FE2",
  Deluxe: "#009587",
  Premium: "#D1548D",
  Exclusive: "#F5955B",
};

const NM_DEMO_CARDS: {
  name: string;
  tier: "Select" | "Deluxe" | "Premium" | "Exclusive";
  col: number;
  row: number;
}[] = [
  { name: "Recon Phantom", tier: "Premium", col: 0, row: 0 },
  { name: "Prime//2.0 Phantom", tier: "Premium", col: 1, row: 0 },
  { name: "Kuronami Vandal", tier: "Exclusive", col: 2, row: 0 },
  { name: "Ion Operator", tier: "Premium", col: 0, row: 1 },
  { name: "Xenohunter Knife", tier: "Exclusive", col: 1, row: 1 },
  { name: "Reaver Karambit", tier: "Exclusive", col: 2, row: 1 },
];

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
    desc: "Flip your 6 discounted Night.Market cards one by one",
    topicEn: "Flip your 6 discounted Night.Market cards one by one",
    topicId: "Buka 6 kartu diskon Night.Market kamu satu per satu",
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
    name: "wishlist",
    cmd: "/wishlist",
    desc: "Manage your 25-skin wishlist with bulk add modal",
    topicEn: "Manage your tracked skins for automatic 07:00 AM DM alerts",
    topicId: "Kelola daftar skin favorit untuk notifikasi DM otomatis 07:00 AM",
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

const CURRENCY_FLAG_URLS: Record<string, string> = {
  USD: "https://flagcdn.com/us.svg",
  IDR: "https://flagcdn.com/id.svg",
  EUR: "https://flagcdn.com/eu.svg",
  MYR: "https://flagcdn.com/my.svg",
  JPY: "https://flagcdn.com/jp.svg",
};

const CHROMAS = [
  {
    name: "Kuronami Vandal",
    image:
      "https://media.valorant-api.com/weaponskinchromas/3637a0be-4785-8841-9893-1198325185f2/fullrender.png",
  },
  {
    name: "Kuronami Vandal Level 4 (Variant 1 Purple)",
    image:
      "https://media.valorant-api.com/weaponskinchromas/9dd03547-4cd7-3b80-3d10-beaebd36d6e7/fullrender.png",
  },
  {
    name: "Kuronami Vandal Level 4 (Variant 2 White)",
    image:
      "https://media.valorant-api.com/weaponskinchromas/b0113d7e-4417-0264-b5f5-949a8379bb21/fullrender.png",
  },
  {
    name: "Kuronami Vandal Level 4 (Variant 3 Black)",
    image:
      "https://media.valorant-api.com/weaponskinchromas/b899afbc-47fc-78bf-d30b-20863c1c89f0/fullrender.png",
  },
];

const INITIAL_WISHLIST = [
  { name: "Prime Vandal", price: "1,775" },
  { name: "Reaver Karambit", price: "4,350" },
];

export default function DiscordSimulator({ lang }: DiscordSimulatorProps) {
  const [activeChannel, setActiveChannel] = useState<ChannelId>("store");
  const [selectedCurrency, setSelectedCurrency] = useState(VP_DEMO_CURRENCIES[1] ?? VP_DEMO_CURRENCIES[0]);
  const [currencyDropdownOpen, setCurrencyDropdownOpen] = useState(false);
  const [selectedChroma, setSelectedChroma] = useState(0);
  const [chromaDropdownOpen, setChromaDropdownOpen] = useState(false);
  const [skinWishlisted, setSkinWishlisted] = useState(false);

  // Interactive Night.Market card flip state (matches v2.6.0!)
  const [revealedCards, setRevealedCards] = useState<boolean[]>([
    false,
    true,
    false,
    false,
    true,
    false,
  ]);

  // Interactive Wishlist + real Discord Modal popup state
  const [wishlistItems, setWishlistItems] = useState(INITIAL_WISHLIST);
  const [wishlistModalOpen, setWishlistModalOpen] = useState(false);
  const [wishlistInput, setWishlistInput] = useState("");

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
    if (!lightboxImage && !wishlistModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxImage(null);
        setWishlistModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxImage, wishlistModalOpen]);

  const current = CHANNELS.find((c) => c.id === activeChannel) ?? CHANNELS[0];
  const revealedCount = revealedCards.filter(Boolean).length;
  const allRevealed = revealedCount === 6;

  const flipCard = (idx: number) => {
    setRevealedCards((prev) => prev.map((v, i) => (i === idx ? true : v)));
  };

  const revealAllCards = () => {
    setRevealedCards([true, true, true, true, true, true]);
  };

  const resetCards = () => {
    setRevealedCards([false, false, false, false, false, false]);
  };

  const handleAddWishlistSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const rawNames = wishlistInput
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (rawNames.length === 0) return;

    setWishlistItems((prev) => {
      const existing = new Set(prev.map((i) => i.name.toLowerCase()));
      const next = [...prev];
      for (const name of rawNames) {
        if (next.length >= 25) break;
        if (!existing.has(name.toLowerCase())) {
          existing.add(name.toLowerCase());
          const isKnife = /knife|karambit|blade|katana|fan|dagger/i.test(name);
          next.push({ name, price: isKnife ? "4,350" : "1,775" });
        }
      }
      return next;
    });
    setWishlistInput("");
    setWishlistModalOpen(false);
  };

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
    setCurrencyDropdownOpen(false);
    setChromaDropdownOpen(false);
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
                    selectCommand(ch.id);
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
                        onClick={() => selectCommand(ch.id)}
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
                <span className="font-medium text-[#00e2ff]">Kairo</span>
                <span>used</span>
                <span className="inline-flex items-center gap-1 rounded bg-[#5865f2]/25 px-1.5 py-0.5 font-medium text-[#cdd7ff]">
                  <span className="text-[10px]">/</span>
                  <span className="text-[11px]">{current.cmd.slice(1)}</span>
                </span>
              </div>

              <div className="flex items-start gap-3.5">
                <img
                  src={assetPath("/logo.png")}
                  alt="VAL-13T"
                  className="mt-0.5 h-10 w-10 shrink-0 rounded-full border border-white/10"
                />

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-semibold text-[#ec313d]">VAL-13T</span>
                    <span className="inline-flex items-center gap-0.5 rounded bg-[#5865f2] px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-white">
                      <Check className="h-2.5 w-2.5 stroke-3" />
                      APP
                    </span>
                    <span className="text-[11px] text-[#9d9ea5]">15:43</span>
                  </div>

                  {/* 1. /store — exact 1:1 Discord embed */}
                  {activeChannel === "store" && (
                    <div className="mt-2 max-w-108 space-y-2">
                      <article className="overflow-hidden rounded-lg border border-white/6 border-l-4 border-l-[#ed4245] bg-[#2b2d31] p-3.5">
                        <div className="flex items-center gap-2">
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#ff4655] text-[10px] font-bold text-white">
                            K
                          </span>
                          <span className="text-[13px] font-semibold text-white">
                            Store information for: Kairo#0404
                          </span>
                        </div>
                        <p className="mt-1.5 text-[13px] text-[#dbdee1]">
                          This store expires{" "}
                          <span className="rounded bg-white/10 px-1 py-0.5 text-[12px] text-[#f2f3f5]">
                            in 15 hours
                          </span>
                        </p>

                        <button
                          type="button"
                          onClick={() =>
                            setLightboxImage({
                              src: assetPath("/images/store-demo.png"),
                              alt: "Store information for: Kairo#0404",
                            })
                          }
                          className="group relative mt-3 block w-full cursor-zoom-in overflow-hidden rounded text-left"
                        >
                          <img
                            src={assetPath("/images/store-demo.png")}
                            alt="Daily Store Canvas"
                            className="block w-full select-none rounded transition-transform duration-200 group-hover:scale-101"
                          />
                          <span className="pointer-events-none absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-md bg-black/75 px-2 py-1 text-[10px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100">
                            <ZoomIn className="h-3 w-3" /> Expand
                          </span>
                        </button>
                      </article>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between rounded-lg border border-white/8 bg-[#232428] px-3 py-2 text-[13px] text-[#949ba4]">
                          <span className="truncate">
                            Select a weapon skin to watch video preview!
                          </span>
                          <ChevronDown className="h-4 w-4 shrink-0 text-[#b5bac1]" />
                        </div>
                        <div>
                          <span className="inline-flex h-8 items-center rounded-md bg-[#248046] px-3.5 text-[13px] font-medium text-white">
                            Switch Account
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 2. /nightmarket — exact 1:1 Discord embed + interactive v2.6.0 card flip */}
                  {activeChannel === "nightmarket" && (
                    <div className="mt-2 max-w-108 space-y-2">
                      <article className="overflow-hidden rounded-lg border border-white/6 border-l-4 border-l-[#ed4245] bg-[#2b2d31] p-3.5">
                        <div className="flex items-center gap-2">
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#ff4655] text-[10px] font-bold text-white">
                            K
                          </span>
                          <span className="text-[13px] font-semibold text-white">
                            Nightmarket information for: Kairo#0404
                          </span>
                        </div>
                        <p className="mt-1.5 text-[13px] text-[#dbdee1]">
                          {allRevealed ? (
                            <>
                              Nightmarket ends{" "}
                              <span className="rounded bg-white/10 px-1 py-0.5 text-[12px] text-[#f2f3f5]">
                                in 18 days
                              </span>
                            </>
                          ) : (
                            <>
                              Click a card below to flip it ({revealedCount}/6 revealed) · Ends{" "}
                              <span className="rounded bg-white/10 px-1 py-0.5 text-[12px] text-[#f2f3f5]">
                                in 18 days
                              </span>
                            </>
                          )}
                        </p>

                        {/* 3x2 Interactive Night.Market Canvas (real bot canvas + Figma-matched sealed cards with staged fade-out -> fade-in) */}
                        <div className="relative mt-3 grid aspect-[1627/410] w-full grid-cols-3 grid-rows-2">
                          {NM_DEMO_CARDS.map((card, idx) => {
                            const isOpen = revealedCards[idx];
                            const borderColor = TIER_COLORS[card.tier];
                            return (
                              <button
                                key={card.name}
                                type="button"
                                onClick={() => {
                                  if (!isOpen) {
                                    flipCard(idx);
                                  } else if (allRevealed) {
                                    setLightboxImage({
                                      src: assetPath("/images/nightmarket-demo.png"),
                                      alt: "Nightmarket information for: Kairo#0404",
                                    });
                                  }
                                }}
                                className={`relative h-full w-full overflow-hidden ${
                                  isOpen
                                    ? allRevealed
                                      ? "cursor-zoom-in"
                                      : "cursor-default"
                                    : "cursor-pointer"
                                }`}
                                title={
                                  isOpen
                                    ? card.name
                                    : `Click to flip Card #${idx + 1} (${card.tier})`
                                }
                              >
                                {/* Layer 1: Revealed real bot card (fades IN after sealed overlay fades out) */}
                                <span
                                  aria-hidden={!isOpen}
                                  className={`absolute inset-0 block transition-all ease-out ${
                                    isOpen
                                      ? "scale-100 opacity-100 delay-200 duration-300"
                                      : "pointer-events-none scale-95 opacity-0 delay-0 duration-150"
                                  }`}
                                  style={{
                                    backgroundImage: `url(${assetPath("/images/nightmarket-demo.png")})`,
                                    backgroundSize: "300% 200%",
                                    backgroundPosition: `${card.col * 50}% ${card.row * 100}%`,
                                  }}
                                />

                                {/* Layer 2: Sealed Figma-matched overlay (fades OUT first on reveal) */}
                                <span
                                  aria-hidden={isOpen}
                                  className={`absolute inset-0 flex items-center justify-center rounded-[11px] bg-[#282828] transition-all ease-out hover:brightness-110 ${
                                    isOpen
                                      ? "pointer-events-none scale-95 opacity-0 delay-0 duration-200"
                                      : "scale-100 opacity-100 delay-150 duration-250"
                                  }`}
                                  style={{
                                    boxShadow: `inset 0 0 0 1.5px ${borderColor}`,
                                  }}
                                >
                                  <img
                                    src={TIER_ICONS[card.tier]}
                                    alt={card.tier}
                                    className="h-[60%] w-auto object-contain"
                                  />
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        <p className="mt-2.5 text-[11px] font-medium text-[#b5bac1]">
                          Requested by: kairo
                        </p>
                      </article>

                      {/* Emoji-only tier flip rows + Show All + Switch Account */}
                      {!allRevealed ? (
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {[0, 1, 2].map((idx) => (
                              <button
                                key={idx}
                                type="button"
                                disabled={revealedCards[idx]}
                                onClick={() => flipCard(idx)}
                                className={`inline-flex h-8 w-11 items-center justify-center rounded-md bg-[#3c3d45] transition-colors ${
                                  revealedCards[idx]
                                    ? "cursor-not-allowed opacity-45"
                                    : "cursor-pointer hover:bg-[#4e5058]"
                                }`}
                                title={`Flip Card #${idx + 1} (${NM_DEMO_CARDS[idx].tier})`}
                              >
                                <img
                                  src={TIER_ICONS[NM_DEMO_CARDS[idx].tier]}
                                  alt={NM_DEMO_CARDS[idx].tier}
                                  className="h-4 w-4 object-contain"
                                />
                              </button>
                            ))}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {[3, 4, 5].map((idx) => (
                              <button
                                key={idx}
                                type="button"
                                disabled={revealedCards[idx]}
                                onClick={() => flipCard(idx)}
                                className={`inline-flex h-8 w-11 items-center justify-center rounded-md bg-[#3c3d45] transition-colors ${
                                  revealedCards[idx]
                                    ? "cursor-not-allowed opacity-45"
                                    : "cursor-pointer hover:bg-[#4e5058]"
                                }`}
                                title={`Flip Card #${idx + 1} (${NM_DEMO_CARDS[idx].tier})`}
                              >
                                <img
                                  src={TIER_ICONS[NM_DEMO_CARDS[idx].tier]}
                                  alt={NM_DEMO_CARDS[idx].tier}
                                  className="h-4 w-4 object-contain"
                                />
                              </button>
                            ))}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={revealAllCards}
                              className="cursor-pointer inline-flex h-8 items-center rounded-md bg-[#5865f2] px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-[#4752c4]"
                            >
                              Show All
                            </button>
                            <span className="inline-flex h-8 items-center rounded-md bg-[#248046] px-3.5 text-[13px] font-medium text-white">
                              Switch Account
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex h-8 items-center rounded-md bg-[#248046] px-3.5 text-[13px] font-medium text-white">
                            Switch Account
                          </span>
                          <button
                            type="button"
                            onClick={resetCards}
                            className="cursor-pointer inline-flex h-8 items-center gap-1.5 rounded-md bg-[#3c3d45] px-3 text-xs font-medium text-[#dbdee1] transition-colors hover:bg-[#4e5058]"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Flip Again
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* 3. /vp-calculator — exact 1:1 Discord Components V2 container */}
                  {activeChannel === "vp" && (
                    <div className="mt-2 max-w-108">
                      <div className="rounded-lg border border-white/8 border-l-4 border-l-[#ff4655] bg-[#2b2d31] p-4">
                        <h4 className="text-[15px] font-bold text-white">
                          VALORANT Points (VP) Calculator
                        </h4>
                        <p className="mt-1 flex items-center gap-1.5 text-[13px] text-[#dbdee1]">
                          <img src={VP_EMOJI} alt="VP" className="h-4 w-4 object-contain" />
                          <strong className="text-white">2,175 VP</strong>
                          <span>≈</span>
                          <strong className="text-white">
                            {selectedCurrency.estimated} {selectedCurrency.code}
                          </strong>
                        </p>

                        <div className="my-3 h-px bg-white/10" />

                        <div className="text-[13px] text-[#dbdee1]">
                          <p className="font-semibold text-white">Recommended In-Game Top-Up</p>
                          <ul className="mt-1 list-disc space-y-0.5 pl-4">
                            <li>
                              Package: <strong className="text-white">{selectedCurrency.packs}</strong>
                            </li>
                            <li>
                              Total Price:{" "}
                              <strong className="text-white">
                                {selectedCurrency.totalPackPrice} {selectedCurrency.code}
                              </strong>
                            </li>
                          </ul>
                          <p className="mt-1.5 flex items-center gap-1 text-[11px] text-[#949ba4]">
                            <span>Gives</span>
                            <img src={VP_EMOJI} alt="VP" className="h-3.5 w-3.5 object-contain" />
                            <span>2,525 VP ({selectedCurrency.leftover})</span>
                          </p>
                        </div>

                        <div className="my-3 h-px bg-white/10" />

                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => setCurrencyDropdownOpen((o) => !o)}
                            className="cursor-pointer flex w-full items-center justify-between rounded-lg border border-white/10 bg-[#1e1f22] px-3 py-2 text-[13px] font-medium text-[#f2f3f5] transition-colors hover:border-white/20"
                          >
                            <span className="flex items-center gap-2 truncate">
                              {CURRENCY_FLAG_URLS[selectedCurrency.code] && (
                                <img
                                  src={CURRENCY_FLAG_URLS[selectedCurrency.code]}
                                  alt={selectedCurrency.code}
                                  className="h-3.25 w-4.5 shrink-0 rounded-[2px] object-cover"
                                />
                              )}
                              <span className="truncate">
                                {selectedCurrency.code} - {selectedCurrency.name}
                              </span>
                            </span>
                            <ChevronDown
                              className={`h-4 w-4 shrink-0 text-[#b5bac1] transition-transform ${
                                currencyDropdownOpen ? "rotate-180" : ""
                              }`}
                            />
                          </button>

                          {currencyDropdownOpen && (
                            <div className="mt-1 overflow-hidden rounded-lg border border-white/10 bg-[#1e1f22] p-1 shadow-xl">
                              {VP_DEMO_CURRENCIES.map((cur) => {
                                const active = cur.code === selectedCurrency.code;
                                return (
                                  <button
                                    key={cur.code}
                                    type="button"
                                    onClick={() => {
                                      setSelectedCurrency(cur);
                                      setCurrencyDropdownOpen(false);
                                    }}
                                    className={`cursor-pointer flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs transition-colors ${
                                      active
                                        ? "bg-white/10 font-semibold text-white"
                                        : "text-[#dbdee1] hover:bg-white/6"
                                    }`}
                                  >
                                    <span className="flex items-center gap-2">
                                      {CURRENCY_FLAG_URLS[cur.code] && (
                                        <img
                                          src={CURRENCY_FLAG_URLS[cur.code]}
                                          alt={cur.code}
                                          className="h-3.25 w-4.5 shrink-0 rounded-[2px] object-cover"
                                        />
                                      )}
                                      <span>
                                        {cur.code} - {cur.name}
                                      </span>
                                    </span>
                                    {active && <Check className="h-3.5 w-3.5 text-[#5865f2]" />}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        <div className="my-3 h-px bg-white/10" />

                        <p className="text-[11px] text-[#949ba4]">
                          VAL-13T • Based on official Riot Client store prices
                        </p>
                      </div>
                    </div>
                  )}

                  {/* 4. /wishlist — exact 1:1 Ephemeral Components V2 + Discord Modal Popup */}
                  {activeChannel === "wishlist" && (
                    <div className="mt-2 max-w-108">
                      <div className="rounded-lg border border-white/8 border-l-4 border-l-[#ff4655] bg-[#2b2d31] p-4">
                        <h4 className="text-[15px] font-bold text-white">
                          Skin Wishlist: Kairo#0404 (AP)
                        </h4>
                        <p className="mt-0.5 text-[13px] font-semibold text-white">
                          Wishlisted Skins ({wishlistItems.length}/25):
                        </p>

                        <div className="my-3 h-px bg-white/10" />

                        {wishlistItems.length === 0 ? (
                          <p className="text-[12px] text-[#949ba4]">
                            Your wishlist is currently empty. Click Add Skin below to track your
                            favorite skins.
                          </p>
                        ) : (
                          <div className="space-y-2.5">
                            {wishlistItems.map((item, idx) => (
                              <div
                                key={`${item.name}-${idx}`}
                                className="flex items-center justify-between gap-3"
                              >
                                <div className="flex min-w-0 flex-wrap items-center gap-1 text-[13px] text-[#dbdee1]">
                                  <strong className="text-white">{idx + 1}.</strong>
                                  <strong className="truncate text-white">{item.name}</strong>
                                  <span>-</span>
                                  <img
                                    src={VP_EMOJI}
                                    alt="VP"
                                    className="h-3.5 w-3.5 shrink-0 object-contain"
                                  />
                                  <strong className="text-white">{item.price}</strong>
                                  <span>VP</span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setWishlistItems((prev) => prev.filter((_, i) => i !== idx))
                                  }
                                  className="cursor-pointer inline-flex h-8 shrink-0 items-center rounded-md bg-[#da373c] px-3 text-xs font-medium text-white transition-colors hover:bg-[#a1282c]"
                                >
                                  Remove
                                </button>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="my-3 h-px bg-white/10" />

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setWishlistModalOpen(true)}
                            className="cursor-pointer inline-flex h-8 items-center rounded-md bg-[#5865f2] px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-[#4752c4]"
                          >
                            Add Skin
                          </button>
                          <span className="inline-flex h-8 items-center rounded-md bg-[#3c3d45] px-3.5 text-[13px] font-medium text-white">
                            Switch Account
                          </span>
                        </div>
                      </div>

                      <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-[#949ba4]">
                        <Eye className="h-3.5 w-3.5" />
                        <span>Only you can see this •</span>
                        <span className="text-[#00a8fc]">Dismiss message</span>
                      </div>
                    </div>
                  )}

                  {/* 5. /skin — exact 1:1 Discord Embed with 80x80 Tier Thumbnail + 3-col fields */}
                  {activeChannel === "skin" && (
                    <div className="mt-2 max-w-108 space-y-2">
                      <article className="overflow-hidden rounded-lg border border-white/6 border-l-4 border-l-[#f1b82d] bg-[#2b2d31] p-3.5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#ff4655] text-[10px] font-bold text-white">
                                K
                              </span>
                              <span className="text-[13px] font-semibold text-white">
                                Skin Information
                              </span>
                            </div>

                            <h4 className="mt-1.5 text-[15px] font-bold text-white">
                              {CHROMAS[selectedChroma].name}
                            </h4>

                            <div className="mt-2.5 grid grid-cols-3 gap-x-3 gap-y-2 text-[12px]">
                              <div>
                                <p className="font-semibold text-white">Tier</p>
                                <p className="text-[#dbdee1]">Exclusive</p>
                              </div>
                              <div className="col-span-2">
                                <p className="font-semibold text-white">Price</p>
                                <p className="flex items-center gap-1 text-[#dbdee1]">
                                  <img
                                    src={VP_EMOJI}
                                    alt="VP"
                                    className="h-3.5 w-3.5 object-contain"
                                  />
                                  <strong className="text-white">2,375</strong>
                                  <span>VP</span>
                                </p>
                              </div>
                              <div>
                                <p className="font-semibold text-white">Upgrade Levels</p>
                                <p className="text-[#dbdee1]">4</p>
                              </div>
                              <div>
                                <p className="font-semibold text-white">Chromas</p>
                                <p className="text-[#dbdee1]">4</p>
                              </div>
                              <div>
                                <p className="font-semibold text-white">Video Previews</p>
                                <p className="text-[#dbdee1]">4</p>
                              </div>
                            </div>
                          </div>

                          <img
                            src={TIER_ICONS.Exclusive}
                            alt="Exclusive Tier"
                            className="h-16 w-16 shrink-0 object-contain sm:h-20 sm:w-20"
                          />
                        </div>

                        <div className="mt-3 flex items-center justify-center rounded bg-[#232428]/70 px-4 py-4">
                          <img
                            src={CHROMAS[selectedChroma].image}
                            alt={CHROMAS[selectedChroma].name}
                            className="max-h-24 w-auto object-contain"
                          />
                        </div>

                        <div className="mt-3 flex items-center gap-2 text-[11px] font-medium text-[#b5bac1]">
                          <img
                            src={assetPath("/logo.png")}
                            alt="VAL-13T"
                            className="h-4 w-4 rounded-full object-cover"
                          />
                          <span>
                            VAL-13T was created by Paiz. Riot Games does not endorse this project.
                          </span>
                        </div>
                      </article>

                      <div className="space-y-2">
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => setChromaDropdownOpen((o) => !o)}
                            className="cursor-pointer flex w-full items-center justify-between rounded-lg border border-white/8 bg-[#232428] px-3 py-2 text-[13px] font-medium text-[#f2f3f5] transition-colors hover:border-white/20"
                          >
                            <span className="flex items-center gap-2 truncate">
                              <img
                                src={VAL_EMOJI}
                                alt="VAL"
                                className="h-4 w-4 shrink-0 object-contain"
                              />
                              <span className="truncate">{CHROMAS[selectedChroma].name}</span>
                            </span>
                            <ChevronDown
                              className={`h-4 w-4 shrink-0 text-[#b5bac1] transition-transform ${
                                chromaDropdownOpen ? "rotate-180" : ""
                              }`}
                            />
                          </button>

                          {chromaDropdownOpen && (
                            <div className="mt-1 overflow-hidden rounded-lg border border-white/10 bg-[#1e1f22] p-1 shadow-xl">
                              {CHROMAS.map((c, idx) => (
                                <button
                                  key={c.name}
                                  type="button"
                                  onClick={() => {
                                    setSelectedChroma(idx);
                                    setChromaDropdownOpen(false);
                                  }}
                                  className={`cursor-pointer flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs transition-colors ${
                                    selectedChroma === idx
                                      ? "bg-white/10 font-semibold text-white"
                                      : "text-[#dbdee1] hover:bg-white/6"
                                  }`}
                                >
                                  <span className="flex items-center gap-2">
                                    <img
                                      src={VAL_EMOJI}
                                      alt="VAL"
                                      className="h-3.5 w-3.5 object-contain"
                                    />
                                    <span>{c.name}</span>
                                  </span>
                                  {selectedChroma === idx && (
                                    <Check className="h-3.5 w-3.5 text-[#5865f2]" />
                                  )}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-between rounded-lg border border-white/8 bg-[#232428] px-3 py-2 text-[13px] text-[#949ba4]">
                          <span className="truncate">
                            Select a level to watch its video preview!
                          </span>
                          <ChevronDown className="h-4 w-4 shrink-0 text-[#b5bac1]" />
                        </div>

                        <div>
                          <button
                            type="button"
                            onClick={() => setSkinWishlisted((w) => !w)}
                            className={`cursor-pointer inline-flex h-8 items-center rounded-md px-3.5 text-[13px] font-medium text-white transition-colors ${
                              skinWishlisted
                                ? "bg-[#248046] hover:bg-[#1e6c3a]"
                                : "bg-[#5865f2] hover:bg-[#4752c4]"
                            }`}
                          >
                            {skinWishlisted ? "Added to Wishlist" : "Add to Wishlist"}
                          </button>
                        </div>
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

      {/* Exact Discord Modal Popup for /wishlist Add Skin */}
      {wishlistModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="wishlist-modal-title"
          onClick={() => setWishlistModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleAddWishlistSubmit}
            className="w-full max-w-110 overflow-hidden rounded-xl border border-white/10 bg-[#313338] shadow-2xl"
          >
            <div className="flex items-center justify-between px-4 pt-4 pb-3">
              <div className="flex items-center gap-2.5">
                <img
                  src={assetPath("/logo.png")}
                  alt="VAL-13T"
                  className="h-6 w-6 rounded-full object-cover"
                />
                <h2 id="wishlist-modal-title" className="text-base font-semibold text-white">
                  Add Skin(s) to Wishlist
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setWishlistModalOpen(false)}
                className="cursor-pointer rounded-md p-1 text-[#b5bac1] transition-colors hover:bg-white/8 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 px-4 pb-4">
              <div className="flex items-start gap-2.5 rounded-lg border border-[#f0b232]/30 bg-[#f0b232]/10 p-3 text-xs text-[#f2f3f5]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#f0b232]" />
                <p>
                  This form will be submitted to <strong className="text-white">VAL-13T</strong>.
                  Do not share passwords or other sensitive information.
                </p>
              </div>

              <div>
                <label
                  htmlFor="wishlist-skin-input"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#b5bac1]"
                >
                  Weapon Skin Name(s) <span className="text-[#f23f42]">*</span>
                </label>
                <textarea
                  id="wishlist-skin-input"
                  rows={3}
                  maxLength={400}
                  required
                  value={wishlistInput}
                  onChange={(e) => setWishlistInput(e.target.value)}
                  placeholder="Kuronami Vandal, Prime Vandal, Reaver Karambit"
                  className="w-full resize-none rounded-lg border border-white/10 bg-[#1e1f22] px-3 py-2 text-sm text-[#f2f3f5] placeholder-[#72767d] outline-none focus:border-[#5865f2]"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 bg-[#2b2d31] px-4 py-3">
              <button
                type="button"
                onClick={() => setWishlistModalOpen(false)}
                className="cursor-pointer flex-1 rounded-md bg-[#3c3d45] py-2 text-sm font-medium text-white transition-colors hover:bg-[#4e5058]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="cursor-pointer flex-1 rounded-md bg-[#5865f2] py-2 text-sm font-medium text-white transition-colors hover:bg-[#4752c4]"
              >
                Submit
              </button>
            </div>
          </form>
        </div>
      )}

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
