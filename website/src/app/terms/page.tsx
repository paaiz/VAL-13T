import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata = {
  title: "Terms of Service",
  description: "Terms of Service for inviting and using the VAL-13T VALORANT Discord Bot.",
  alternates: {
    canonical: "/terms",
  },
};

export default function TermsPage() {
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

        <h1 className="mt-8 text-4xl font-bold tracking-[-0.03em] text-white">Terms of Service</h1>
        <p className="mt-2 text-sm text-[#949ba4]">Last Updated: October 25, 2026</p>

        <div className="mt-10 space-y-8 text-sm leading-relaxed text-[#dbdee1] sm:text-base">
          <p>
            By inviting or using <strong className="text-white">VAL-13T</strong>, you agree to these
            Terms of Service along with Discord&apos;s Terms of Service and Community Guidelines.
          </p>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-white">1. Description of Service</h2>
            <p>
              VAL-13T is a third-party Discord utility bot for checking VALORANT Daily Store rotations,
              wishlist alerts, Featured Bundles, Accessory Store, Night.Market, currency balances,
              weapon skins, season schedules, and regional VP pricing.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-white">2. Riot Games Disclaimer</h2>
            <p>
              VAL-13T isn&apos;t endorsed by Riot Games and doesn&apos;t reflect the views or opinions of
              Riot Games. Riot Games and VALORANT are trademarks or registered trademarks of Riot Games,
              Inc.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-white">3. Authentication &amp; Responsibility</h2>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong className="text-white">No Password Storage:</strong> VAL-13T never collects or
                stores your Riot password. Login uses official Riot OAuth redirect tokens via{" "}
                <code className="text-white">/login</code>.
              </li>
              <li>
                <strong className="text-white">Use at Your Own Risk:</strong> VAL-13T interacts with
                Riot&apos;s client endpoints on your behalf. By using{" "}
                <code className="text-white">/login</code>, you accept any risks of third-party tools.
              </li>
              <li>
                <strong className="text-white">Session Revocation:</strong> Delete your stored session
                anytime with <code className="text-white">/logout</code>.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-white">4. Acceptable Use &amp; Liability</h2>
            <p>
              Do not abuse, spam, exploit, or use another person&apos;s auth tokens without permission.
              The Bot is provided &quot;AS IS&quot; without warranties. The developer (
              <strong className="text-white">Paiz</strong>) is not liable for downtime, data
              inaccuracies, or actions taken by Riot Games or Discord.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
