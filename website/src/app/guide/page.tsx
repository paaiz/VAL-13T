import Link from "next/link";
import { ArrowLeft, ShieldCheck, Sparkles, Bell, Globe, ChevronRight } from "lucide-react";
import { LINKS } from "@/lib/content";

export const metadata = {
  title: "User Guide",
  description:
    "Step-by-step guide to logging into VAL-13T safely, using User Install (Add to My Apps), setting up 07:00 AM wishlist alerts, and running public commands.",
  alternates: {
    canonical: "/guide",
  },
};

export default function GuidePage() {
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

        <h1 className="mt-8 text-4xl font-bold tracking-[-0.03em] text-white">User Guide</h1>
        <p className="mt-2 text-sm text-[#949ba4]">
          Everything you need to start checking your VALORANT store on Discord.
        </p>

        <div className="mt-10 space-y-10 text-sm leading-relaxed text-[#dbdee1] sm:text-base">
          <section className="space-y-4">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-white">
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
              1. How to Log In Safely (/login)
            </h2>
            <p>
              VAL-13T uses Riot Games&apos; official passwordless OAuth flow. It{" "}
              <strong className="text-white">never</strong> asks for or stores your Riot password.
            </p>
            <ol className="list-decimal space-y-2 pl-5">
              <li>
                Run <code className="rounded bg-[#232428] px-1.5 py-0.5 text-white">/login</code> in
                any server, DM, or via User Install.
              </li>
              <li>
                Click the official <strong className="text-white">Riot Games Sign-In</strong> link
                provided by the bot and sign in on Riot&apos;s website.
              </li>
              <li>
                After signing in, your browser redirects to a{" "}
                <code className="rounded bg-[#232428] px-1.5 py-0.5 text-white">
                  localhost/redirect?...
                </code>{" "}
                page (this page is supposed to look blank). Copy the entire URL from your address bar.
              </li>
              <li>
                Click <strong className="text-white">Submit Login URL</strong> in Discord, paste the
                copied URL, and submit. Your session will auto-refresh in the background.
              </li>
            </ol>
          </section>

          <section className="space-y-4">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-white">
              <Sparkles className="h-5 w-5 text-[#ff7b86]" />
              2. Login vs No-Login Commands
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/[0.08] bg-[#232428] p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#ff7b86]">
                  Requires /login
                </p>
                <ul className="mt-3 space-y-1.5 text-sm text-[#dbdee1]">
                  <li>
                    <code className="text-white">/store</code> Daily 4-skin rotation &amp; videos
                  </li>
                  <li>
                    <code className="text-white">/nightmarket</code> 6 discounted skins
                  </li>
                  <li>
                    <code className="text-white">/accessories</code> Weekly Kingdom Credits shop
                  </li>
                  <li>
                    <code className="text-white">/balances</code> VP, RP &amp; Kingdom Credits
                  </li>
                  <li>
                    <code className="text-white">/wishlist</code> &amp;{" "}
                    <code className="text-white">/notification</code> 07:00 AM DMs
                  </li>
                  <li>
                    <code className="text-white">/accounts</code> Switch up to 5 accounts
                  </li>
                </ul>
              </div>

              <div className="rounded-2xl border border-white/[0.08] bg-[#232428] p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  No Login Required
                </p>
                <ul className="mt-3 space-y-1.5 text-sm text-[#dbdee1]">
                  <li>
                    <code className="text-white">/bundles</code> Active Featured Bundles
                  </li>
                  <li>
                    <code className="text-white">/skin</code> Any skin price, chromas &amp; videos
                  </li>
                  <li>
                    <code className="text-white">/vp-calculator</code> 21-region VP converter
                  </li>
                  <li>
                    <code className="text-white">/season</code> Act progress &amp; reset timer
                  </li>
                  <li>
                    <code className="text-white">/feedback</code> Send ideas or bug reports
                  </li>
                  <li>
                    <code className="text-white">/help</code> &amp;{" "}
                    <code className="text-white">/status</code>
                  </li>
                </ul>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-white">
              <Globe className="h-5 w-5 text-sky-400" />
              3. Add to My Apps vs Add to Server
            </h2>
            <p>
              With Discord <strong className="text-white">User Install (Add to My Apps)</strong>,
              you can use VAL-13T slash commands anywhere on Discord, including DMs, Group DMs, and
              servers where the bot is not installed.
            </p>
            <div className="rounded-2xl border border-white/[0.08] bg-[#232428] p-4 text-sm text-[#dbdee1]">
              <strong className="text-white">Good to know for 07:00 AM Auto-DMs:</strong> Discord
              only allows bots to initiate scheduled DMs if you share at least one mutual server
              with the bot. If you use <strong className="text-white">Add to My Apps</strong> and
              want morning store or wishlist DMs, simply join our{" "}
              <a
                href={LINKS.supportServer}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#ff7b86] underline underline-offset-4"
              >
                Support Server
              </a>
              .
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-white">
              <Bell className="h-5 w-5 text-amber-300" />
              4. Wishlist Alerts &amp; Multi-Account Switching
            </h2>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                Add up to <strong className="text-white">10 skins</strong> using{" "}
                <code className="text-white">/wishlist</code> (or click{" "}
                <strong className="text-white">Add to Wishlist</strong> directly inside{" "}
                <code className="text-white">/skin</code>).
              </li>
              <li>
                Enable <strong className="text-white">Daily Store Auto-DM</strong> in{" "}
                <code className="text-white">/notification</code> to receive your full daily store
                card at <strong className="text-white">07:00 AM</strong> every morning.
              </li>
              <li>
                Link up to <strong className="text-white">5 Riot accounts</strong> via{" "}
                <code className="text-white">/login</code> and switch active accounts in one click
                using the green <strong className="text-white">Switch Account</strong> button on{" "}
                <code className="text-white">/store</code>,{" "}
                <code className="text-white">/nightmarket</code>, or{" "}
                <code className="text-white">/balances</code>.
              </li>
            </ul>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#232428] p-6">
            <div>
              <p className="text-sm font-semibold text-white">Have more questions?</p>
              <p className="mt-1 text-xs text-[#b5bac1]">
                Browse answers about login safety, session expiry, and Auto-DMs on our FAQ page.
              </p>
            </div>
            <Link
              href="/faq"
              className="inline-flex items-center gap-1 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-black transition-opacity hover:opacity-90"
            >
              Open FAQ
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
