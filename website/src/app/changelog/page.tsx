import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";

export const revalidate = 600;

export const metadata = {
  title: "Changelog",
  description:
    "Latest updates, new commands, and improvements for the VAL-13T VALORANT Discord Bot.",
  alternates: {
    canonical: "/changelog",
  },
};

interface ChangelogItem {
  title: string;
  description?: string;
}

interface ParsedSection {
  heading?: string;
  items: ChangelogItem[];
}

interface ReleaseEntry {
  version: string;
  date: string;
  badge?: string;
  url?: string;
  sections: ParsedSection[];
}

interface GitHubRelease {
  tag_name: string;
  name: string | null;
  body: string | null;
  published_at: string | null;
  html_url: string;
  draft: boolean;
  prerelease: boolean;
}

const FALLBACK_RELEASES: ReleaseEntry[] = [
  {
    version: "v2.2",
    date: "December 2026",
    badge: "Latest",
    sections: [
      {
        heading: "Features",
        items: [
          {
            title: "Discord User Install",
            description:
              "Use VAL-13T anywhere in DMs, group chats, or any server via Add to My Apps.",
          },
          {
            title: "Official VAL-13T Website",
            description:
              "Added dedicated /guide, /faq, and /changelog pages with live bot stats and a 1:1 Discord simulator.",
          },
        ],
      },
      {
        heading: "Fixes",
        items: [
          {
            title: "Fix Switch Account in DMs",
            description:
              "Resolved Missing Access errors when switching accounts inside private channels or User Install.",
          },
          {
            title: "Fix `/bundles` early release fallback",
            description:
              "Added smart name and banner fallbacks when Riot pushes new bundles before API assets update.",
          },
        ],
      },
    ],
  },
  {
    version: "v2.1",
    date: "November 2026",
    sections: [
      {
        heading: "Features",
        items: [
          {
            title: "`/vp-calculator`",
            description:
              "Calculate VP prices across 21 official Riot Client regions with cheapest top-up packs and leftover VP.",
          },
        ],
      },
      {
        heading: "Improvements",
        items: [
          {
            title: "Components V2 controls",
            description:
              "Upgraded bot mention replies and `/wishlist`, `/notification`, and `/accounts` menus to permanent Components V2.",
          },
        ],
      },
      {
        heading: "Fixes",
        items: [
          {
            title: "Fix duplicate 07:00 AM DMs",
            description:
              "Added concurrency locking and 07:02 AM startup catch-up protection to the daily notifier.",
          },
          {
            title: "Fix expired interaction crash",
            description:
              "Safely handled Discord API 10062 errors during latency spikes without crashing the bot.",
          },
        ],
      },
    ],
  },
  {
    version: "v2.0",
    date: "October 2026",
    sections: [
      {
        heading: "Features",
        items: [
          {
            title: "`/wishlist` & `/notification`",
            description:
              "Automatic 07:00 AM daily store DMs and instant alerts when a wishlisted skin appears.",
          },
          {
            title: "`/skin`",
            description:
              "Instant skin lookup with autocomplete, VP pricing, chroma variants, and upgrade level videos.",
          },
          {
            title: "`/season` & `/bundles`",
            description:
              "Added act countdown tracker and no-login featured bundle viewer with 30-minute caching.",
          },
        ],
      },
      {
        heading: "Improvements",
        items: [
          {
            title: "Native SQLite storage",
            description:
              "Migrated to zero-dependency Node.js SQLite (WAL mode) with Riot OAuth2 auto-refresh.",
          },
        ],
      },
    ],
  },
];

function splitTitleAndDescription(raw: string): ChangelogItem {
  const boldColon = raw.match(/^\*\*(.+?)\*\*\s*:\s*(.+)$/);
  if (boldColon) {
    return { title: boldColon[1].trim(), description: boldColon[2].trim() };
  }

  const plainColon = raw.match(/^([^:]{2,70}):\s+(.+)$/);
  if (plainColon && !plainColon[1].includes("http")) {
    return { title: plainColon[1].trim(), description: plainColon[2].trim() };
  }

  return { title: raw.trim() };
}

function parseReleaseBody(body: string | null): ParsedSection[] {
  if (!body) return [];
  const cleaned = body.replace(/<!--[\s\S]*?-->/g, "").trim();
  const lines = cleaned.split(/\r?\n/);

  const sections: ParsedSection[] = [];
  let current: ParsedSection = { items: [] };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    if (trimmed.startsWith("**Full Changelog**:")) continue;

    const headingMatch = trimmed.match(/^#{1,4}\s+(.+)$/);
    if (headingMatch) {
      if (current.items.length > 0 || current.heading) {
        sections.push(current);
      }
      current = { heading: headingMatch[1].replace(/\*\*/g, "").trim(), items: [] };
      continue;
    }

    const bulletMatch = rawLine.match(/^\s{0,1}[-*•]\s+(.+)$/);
    if (bulletMatch) {
      current.items.push(splitTitleAndDescription(bulletMatch[1].trim()));
      continue;
    }

    const lastItem = current.items[current.items.length - 1];
    const subBulletMatch = rawLine.match(/^\s{2,}[-*•]\s+(.+)$/);
    if (lastItem && (subBulletMatch || /^\s{2,}/.test(rawLine))) {
      const text = (subBulletMatch ? subBulletMatch[1] : trimmed).trim();
      lastItem.description = lastItem.description ? `${lastItem.description} ${text}` : text;
      continue;
    }

    current.items.push(splitTitleAndDescription(trimmed));
  }

  if (current.items.length > 0 || current.heading) {
    sections.push(current);
  }

  return sections.filter((s) => s.items.length > 0);
}

function getSectionDotColor(heading: string): string {
  const lower = heading.toLowerCase();
  if (lower.includes("fix") || lower.includes("bug") || lower.includes("hotfix")) {
    return "bg-[#ff4655]";
  }
  if (
    lower.includes("feat") ||
    lower.includes("add") ||
    lower.includes("new") ||
    lower.includes("highlight")
  ) {
    return "bg-emerald-400";
  }
  if (
    lower.includes("improv") ||
    lower.includes("update") ||
    lower.includes("change") ||
    lower.includes("perf")
  ) {
    return "bg-sky-400";
  }
  if (lower.includes("remove") || lower.includes("deprecat") || lower.includes("break")) {
    return "bg-amber-400";
  }
  return "bg-[#949ba4]";
}

function renderInlineMarkdown(text: string) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={idx} className="rounded bg-[#1e1f22] px-1.5 py-0.5 font-mono text-xs text-white">
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

async function fetchReleases(): Promise<{
  releases: ReleaseEntry[];
  source: "github" | "fallback";
}> {
  const repo = process.env.GITHUB_REPO || "paaiz/VAL-13T";
  const token = process.env.GITHUB_TOKEN;

  try {
    const headers: Record<string, string> = {
      Accept: "application/vnd.github+json",
      "User-Agent": "VAL-13T-Website",
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=15`, {
      headers,
      next: { revalidate: 600 },
    });

    if (!res.ok) {
      return { releases: FALLBACK_RELEASES, source: "fallback" };
    }

    const raw: GitHubRelease[] = await res.json();
    const published = Array.isArray(raw) ? raw.filter((r) => !r.draft) : [];

    if (!published.length) {
      return { releases: FALLBACK_RELEASES, source: "fallback" };
    }

    const mapped: ReleaseEntry[] = published.map((rel, index) => {
      const formattedDate = rel.published_at
        ? new Intl.DateTimeFormat("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
          }).format(new Date(rel.published_at))
        : "";

      const sections = parseReleaseBody(rel.body);

      return {
        version: rel.tag_name,
        date: formattedDate,
        badge: index === 0 ? (rel.prerelease ? "Pre-release" : "Latest") : undefined,
        url: rel.html_url,
        sections: sections.length
          ? sections
          : [
              {
                heading: "Updates",
                items: [{ title: "Maintenance update and general improvements." }],
              },
            ],
      };
    });

    return { releases: mapped, source: "github" };
  } catch {
    return { releases: FALLBACK_RELEASES, source: "fallback" };
  }
}

export default async function ChangelogPage() {
  const { releases } = await fetchReleases();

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

        <h1 className="mt-8 text-4xl font-bold tracking-[-0.03em] text-white">Changelog</h1>
        <p className="mt-2 text-sm text-[#949ba4]">
          New features, improvements, and fixes shipped to VAL-13T.
        </p>

        <div className="mt-10 space-y-6">
          {releases.map((release) => (
            <article
              key={release.version}
              className="rounded-2xl border border-white/[0.08] bg-[#232428] p-6 sm:p-7"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="rounded-full bg-[#ff4655]/15 px-3 py-0.5 font-mono text-xs font-semibold text-[#ff7b86]">
                    {release.version}
                  </span>
                  {release.badge && (
                    <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-400">
                      {release.badge}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3 text-xs text-[#949ba4]">
                  {release.date && <span>{release.date}</span>}
                  {release.url && (
                    <a
                      href={release.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#b5bac1] transition-colors hover:text-white"
                    >
                      GitHub
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>

              <div className="mt-5 space-y-6">
                {release.sections.map((section, sIdx) => {
                  const dotColor = getSectionDotColor(section.heading || "Updates");
                  return (
                    <div key={sIdx}>
                      {section.heading && (
                        <h2 className="mb-3 text-lg font-bold tracking-[-0.02em] text-white">
                          {section.heading}
                        </h2>
                      )}
                      <ul className="space-y-3">
                        {section.items.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-2.5">
                            <span
                              className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full opacity-85 ${dotColor}`}
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-medium leading-snug text-white">
                                {renderInlineMarkdown(item.title)}
                              </p>
                              {item.description && (
                                <p className="mt-0.5 text-[13px] leading-relaxed text-[#949ba4]">
                                  {renderInlineMarkdown(item.description)}
                                </p>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
