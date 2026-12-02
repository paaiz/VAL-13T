import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import FaqAccordion from "@/components/FaqAccordion";
import { LINKS } from "@/lib/content";

export const metadata = {
  title: "FAQ",
  description:
    "Frequently asked questions about VAL-13T: Riot OAuth safety, Add to My Apps (User Install), 07:00 AM Auto-DMs, multi-account limits, and deleting data.",
  alternates: {
    canonical: "/faq",
  },
};

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "Is it safe to sign in with /login?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Yes. VAL-13T uses Riot Games' official passwordless OAuth flow and never asks for, receives, or stores your Riot Games password.",
      },
    },
    {
      "@type": "Question",
      name: "Why did my session expire after a few weeks?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Riot Games periodically rotates refresh tokens or invalidates active sessions when you change your password or sign out everywhere. Run /login again to reconnect.",
      },
    },
    {
      "@type": "Question",
      name: "Why didn't I receive 07:00 AM Auto-DMs with Add to My Apps?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Discord only allows bots to send scheduled DMs if you share at least one mutual server with the bot. Join our Support Server or invite VAL-13T to a server you are in.",
      },
    },
    {
      "@type": "Question",
      name: "How many Riot accounts and wishlist skins can I save?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "You can link up to 5 Riot accounts per Discord user via /login and track up to 10 weapon skins per account using /wishlist.",
      },
    },
    {
      "@type": "Question",
      name: "How do I delete all my stored account data?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Run /logout anytime in Discord to immediately and permanently delete your Riot PUUID, username, tokens, and session cookies from our database.",
      },
    },
  ],
};

export default function FaqPage() {
  return (
    <div className="min-h-screen bg-[#2C2D32] text-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <div className="mx-auto max-w-3xl px-6 py-16 sm:py-24">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-[#ff7b86] transition-opacity hover:opacity-80"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to VAL-13T
        </Link>

        <h1 className="mt-8 text-4xl font-bold tracking-[-0.03em] text-white">
          Frequently Asked Questions
        </h1>
        <p className="mt-2 text-sm text-[#949ba4]">
          Quick answers about login safety, User Install, Auto-DMs, and account limits.
        </p>

        <div className="mt-10">
          <FaqAccordion />
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#232428] p-6">
          <div>
            <p className="text-sm font-semibold text-white">Still have a question?</p>
            <p className="mt-1 text-xs text-[#b5bac1]">
              Read our step-by-step setup guide or ask directly in our Support Server.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/guide"
              className="rounded-xl border border-white/[0.12] bg-[#1e1f22] px-4 py-2 text-xs font-medium text-white transition-colors hover:border-[#ff4655]/50"
            >
              Read Guide
            </Link>
            <a
              href={LINKS.supportServer}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl bg-white px-4 py-2 text-xs font-semibold text-black transition-opacity hover:opacity-90"
            >
              Support Server
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
