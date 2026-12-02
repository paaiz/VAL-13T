import { NextRequest, NextResponse } from "next/server";

export const REDIRECT_TARGETS = {
  invite: "https://discord.com/oauth2/authorize?client_id=957297626204766239",
  inviteUser:
    "https://discord.com/oauth2/authorize?client_id=957297626204766239&integration_type=1&scope=applications.commands",
  inviteServer:
    "https://discord.com/oauth2/authorize?client_id=957297626204766239&integration_type=0&scope=bot%20applications.commands&permissions=380096",
  support: "https://discord.com/invite/TXHK3ceJgh",
  donate: "https://sociabuzz.com/val13t",
} as const;

type RedirectKey = "invite" | "support" | "donate";

function getJakartaDateString() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export async function handleBrandedRedirect(req: NextRequest, key: RedirectKey) {
  let targetUrl: string = REDIRECT_TARGETS[key];
  let clickType = "click_universal_install";

  if (key === "invite") {
    const type = req.nextUrl.searchParams.get("type");
    if (type === "user") {
      targetUrl = REDIRECT_TARGETS.inviteUser;
      clickType = "click_user_install";
    } else if (type === "server") {
      targetUrl = REDIRECT_TARGETS.inviteServer;
      clickType = "click_server_install";
    }
  }

  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  const ua = req.headers.get("user-agent") || "";

  if (
    redisUrl &&
    redisToken &&
    !/bot|crawler|spider|discordbot|headless|lighthouse/i.test(ua)
  ) {
    const today = getJakartaDateString();
    const commands: (string | number)[][] = [
      ["INCR", `val13t:redirect:${key}`],
      ["INCR", `val13t:redirect:${key}:${today}`],
    ];

    if (key === "invite") {
      commands.push(["INCR", "val13t:clicks:total"]);
      commands.push(["INCR", `val13t:clicks:${today}`]);
      commands.push(["INCR", `val13t:clicks:type:${clickType}`]);
    }

    await fetch(`${redisUrl.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${redisToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(commands),
      signal: AbortSignal.timeout(1200),
      cache: "no-store",
    }).catch(() => null);
  }

  return NextResponse.redirect(targetUrl, { status: 307 });
}
