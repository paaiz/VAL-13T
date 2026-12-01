import { NextResponse } from "next/server";
import { COMMANDS } from "@/lib/content";

export const revalidate = 300; // Refresh from Discord API every 5 minutes

const FALLBACK_SERVERS = 148;
const FALLBACK_USERS = 11000;

interface DiscordPartialGuild {
  id: string;
  approximate_member_count?: number;
}

interface DiscordGlobalCommand {
  name: string;
  description: string;
  type?: number;
  options?: { name: string; required?: boolean }[];
}

export async function GET() {
  const token = process.env.BOT_TOKEN;

  if (!token) {
    return NextResponse.json({
      servers: FALLBACK_SERVERS,
      users: FALLBACK_USERS,
      commands: COMMANDS.length,
      liveCommands: [],
      online: true,
      live: false,
    });
  }

  const headers = { Authorization: `Bot ${token}` };

  try {
    let totalServers = 0;
    let totalUsers = 0;
    let after: string | null = null;

    for (let page = 0; page < 10; page++) {
      const url = new URL("https://discord.com/api/v10/users/@me/guilds");
      url.searchParams.set("with_counts", "true");
      url.searchParams.set("limit", "200");
      if (after) url.searchParams.set("after", after);

      const res = await fetch(url.toString(), {
        headers,
        next: { revalidate: 300 },
      });

      if (!res.ok) {
        throw new Error(`Discord guilds API responded with ${res.status}`);
      }

      const guilds: DiscordPartialGuild[] = await res.json();
      if (!Array.isArray(guilds) || guilds.length === 0) break;

      totalServers += guilds.length;
      for (const g of guilds) {
        if (typeof g.approximate_member_count === "number") {
          totalUsers += g.approximate_member_count;
        }
      }

      if (guilds.length < 200) break;
      after = guilds[guilds.length - 1].id;
    }

    let liveCommands: { name: string; description: string; options?: string }[] = [];
    try {
      const appRes = await fetch("https://discord.com/api/v10/applications/@me", {
        headers,
        next: { revalidate: 300 },
      });
      if (appRes.ok) {
        const appData = await appRes.json();
        if (appData?.id) {
          const cmdRes = await fetch(
            `https://discord.com/api/v10/applications/${appData.id}/commands`,
            { headers, next: { revalidate: 300 } },
          );
          if (cmdRes.ok) {
            const rawCmds: DiscordGlobalCommand[] = await cmdRes.json();
            if (Array.isArray(rawCmds)) {
              liveCommands = rawCmds
                .filter((c) => !c.type || c.type === 1)
                .map((c) => ({
                  name: `/${c.name}`,
                  description: c.description || "",
                  options: c.options?.length
                    ? c.options.map((o) => (o.required ? `<${o.name}>` : `[${o.name}]`)).join(" ")
                    : undefined,
                }));
            }
          }
        }
      }
    } catch {
      // Keep fallback commands if commands endpoint fails
    }

    return NextResponse.json(
      {
        servers: totalServers || FALLBACK_SERVERS,
        users: totalUsers || FALLBACK_USERS,
        commands: liveCommands.length || COMMANDS.length,
        liveCommands,
        online: true,
        live: true,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      },
    );
  } catch {
    return NextResponse.json({
      servers: FALLBACK_SERVERS,
      users: FALLBACK_USERS,
      commands: COMMANDS.length,
      liveCommands: [],
      online: false,
      live: false,
    });
  }
}
