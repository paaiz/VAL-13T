import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata = {
  title: "Privacy Policy",
  description: "How VAL-13T handles your Discord and VALORANT session data securely without storing passwords.",
  alternates: {
    canonical: "/privacy",
  },
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#2C2D32] text-white">
      <div className="mx-auto max-w-3xl px-6 py-16 sm:py-24">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-[#ff7b86] transition-opacity hover:opacity-80"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to VAL-13T
        </Link>

        <h1 className="mt-8 text-4xl font-bold tracking-[-0.03em] text-white">Privacy Policy</h1>
        <p className="mt-2 text-sm text-[#949ba4]">Last Updated: December 7, 2026</p>

        <div className="mt-10 space-y-8 text-sm leading-relaxed text-[#dbdee1] sm:text-base">
          <p>
            This Privacy Policy explains what information <strong className="text-white">VAL-13T</strong>{" "}
            collects, how it is used and stored, and how you can delete your data at any time.
          </p>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-white">1. Information We Collect</h2>
            <p>VAL-13T only collects the minimum data needed to run its VALORANT store features:</p>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong className="text-white">Discord Identifiers:</strong> Your Discord User ID and
                Discord Server (Guild) IDs where the Bot is added.
              </li>
              <li>
                <strong className="text-white">Usage &amp; Interaction Logs:</strong> Slash command
                names (such as <code className="text-white">/store</code>,{" "}
                <code className="text-white">/wishlist</code>,{" "}
                <code className="text-white">/vp-calculator</code>) and bot button or menu interaction
                IDs, along with timestamp, User ID, and Server ID. We never log chat message contents
                or private text inputs.
              </li>
              <li>
                <strong className="text-white">Profile Preferences (/settings):</strong> Your chosen
                default currency, Private Mode toggle, and Hide Riot ID preference.
              </li>
              <li>
                <strong className="text-white">Anonymized Store Statistics (/store-chance):</strong>{" "}
                Skin appearance counts from daily store rotations, deduplicated per rotation day
                using a one-way truncated SHA-256 hash so no Riot ID or raw PUUID is stored.
              </li>
              <li>
                <strong className="text-white">VALORANT Session Data (only if you use /login):</strong>{" "}
                Your Riot PUUID, Riot ID (<code className="text-white">GameName#TagLine</code>), region,
                temporary auth headers, and optional <code className="text-white">ssid</code> cookie or
                OAuth2 <code className="text-white">refresh_token</code> for auto-refresh.
              </li>
              <li>
                <strong className="text-white">Cookieless Website Analytics:</strong> Our website
                uses privacy-first, cookieless analytics (Umami Cloud and aggregated Redis counters)
                to measure pageviews and invite link clicks without setting tracking cookies or
                storing IP addresses.
              </li>
            </ul>
            <div className="rounded-2xl border border-[#ff4655]/25 bg-[#232428] p-4 text-sm text-white">
              <strong>Important:</strong> VAL-13T <strong>NEVER</strong> asks for, receives, logs, or
              stores your Riot Games username or password.
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-white">2. How We Use Your Information</h2>
            <p>
              Your data is used solely to run the commands you trigger in Discord (Daily Store, Bundles,
              Accessories, Night.Market, Balances, Wishlist, and Daily Store DMs) and monitor bot
              stability. We never sell, rent, or share your data with third parties.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-white">3. Data Storage &amp; Retention</h2>
            <ul className="list-disc space-y-2 pl-5">
              <li>Session tokens are stored only while you stay logged in.</li>
              <li>Command telemetry is purged automatically after 90 days.</li>
              <li>Guild IDs are removed when the Bot leaves a server.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-white">4. How to Delete Your Data</h2>
            <p>
              Run <code className="text-white">/logout</code> anytime in Discord to immediately and
              permanently delete your stored Riot session. For manual deletion requests, contact{" "}
              <strong className="text-white">Paiz</strong> via our Support Server or GitHub repository.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
