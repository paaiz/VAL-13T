"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

interface FaqItem {
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    question: "Is it safe to sign in with /login?",
    answer:
      "Yes. VAL-13T uses Riot Games' official passwordless OAuth flow and never asks for, receives, or stores your Riot Games password. You authenticate directly on Riot's website.",
  },
  {
    question: "Why did my session expire after a few weeks?",
    answer:
      "Riot Games periodically rotates refresh tokens or invalidates active sessions when you change your password or click 'Sign out everywhere'. Simply run /login again to reconnect in seconds.",
  },
  {
    question: "Why didn't I receive 07:00 AM Auto-DMs with Add to My Apps?",
    answer:
      "Discord only allows bots to send scheduled DMs if you share at least one mutual server with the bot. Join our Support Server (or invite VAL-13T to any server you are in) and make sure your DMs are open.",
  },
  {
    question: "How many Riot accounts and wishlist skins can I save?",
    answer:
      "You can link up to 5 Riot accounts per Discord user via /login and track up to 10 weapon skins per account using /wishlist.",
  },
  {
    question: "How do I delete all my stored account data?",
    answer:
      "Run /logout anytime in Discord to immediately and permanently delete your Riot PUUID, username, tokens, and session cookies from our database.",
  },
];

export default function FaqAccordion() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="space-y-2.5">
      {FAQ_ITEMS.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div
            key={item.question}
            className={`overflow-hidden rounded-xl border bg-[#232428] transition-colors duration-200 ${
              isOpen ? "border-[#ff4655]/40" : "border-white/[0.08] hover:border-white/[0.16]"
            }`}
          >
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              aria-expanded={isOpen}
              className="cursor-pointer flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
            >
              <span className="text-sm font-semibold text-white sm:text-base">
                {item.question}
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[#949ba4] transition-transform duration-200 ${
                  isOpen ? "rotate-180 text-[#ff7b86]" : ""
                }`}
              />
            </button>

            <div
              className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
              }`}
            >
              <div className="overflow-hidden">
                <p className="border-t border-white/[0.06] px-5 pt-3.5 pb-4 text-sm leading-relaxed text-[#b5bac1]">
                  {item.answer}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
