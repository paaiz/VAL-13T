import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";

export const dynamic = "force-dynamic";

const ALLOWED_EVENTS = new Set([
  "pageview",
  "click_user_install",
  "click_server_install",
  "click_universal_install",
]);

function getJakartaDateString() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export async function POST(req: NextRequest) {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!redisUrl || !redisToken) {
    return NextResponse.json({ ok: true, tracked: false });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const event = typeof body?.event === "string" ? body.event : "pageview";

    if (!ALLOWED_EVENTS.has(event)) {
      return NextResponse.json({ ok: false, error: "Invalid event" }, { status: 400 });
    }

    // Basic bot/crawler filter so metrics reflect real visitors
    const ua = req.headers.get("user-agent") || "";
    if (/bot|crawler|spider|headless|lighthouse/i.test(ua)) {
      return NextResponse.json({ ok: true, tracked: false });
    }

    const today = getJakartaDateString();
    const forwardedFor = req.headers.get("x-forwarded-for") || "";
    const ip = forwardedFor.split(",")[0]?.trim() || "unknown";
    const visitorHash = createHash("sha256")
      .update(`${today}:${ip}:${ua}`)
      .digest("hex")
      .slice(0, 16);

    const commands: (string | number)[][] = [];

    if (event === "pageview") {
      commands.push(["INCR", "val13t:pv:total"]);
      commands.push(["INCR", `val13t:pv:${today}`]);
      commands.push(["PFADD", "val13t:uv:total", visitorHash]);
      commands.push(["PFADD", `val13t:uv:${today}`, visitorHash]);
    } else {
      commands.push(["INCR", "val13t:clicks:total"]);
      commands.push(["INCR", `val13t:clicks:${today}`]);
      commands.push(["INCR", `val13t:clicks:type:${event}`]);
    }

    await fetch(`${redisUrl.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${redisToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(commands),
      cache: "no-store",
    });

    return NextResponse.json({ ok: true, tracked: true });
  } catch {
    return NextResponse.json({ ok: true, tracked: false });
  }
}
