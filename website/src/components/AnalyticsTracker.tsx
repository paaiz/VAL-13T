"use client";

import { useEffect } from "react";

export function trackWebsiteEvent(
  event: "pageview" | "click_user_install" | "click_server_install" | "click_universal_install",
) {
  if (typeof window === "undefined") return;
  if (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") {
    return;
  }

  const payload = JSON.stringify({ event, path: window.location.pathname });

  try {
    if (navigator.sendBeacon) {
      const blob = new Blob([payload], { type: "application/json" });
      navigator.sendBeacon("/api/track", blob);
      return;
    }
  } catch {
    // Fallback to fetch below
  }

  fetch("/api/track", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: payload,
    keepalive: true,
  }).catch(() => null);
}

export default function AnalyticsTracker() {
  useEffect(() => {
    trackWebsiteEvent("pageview");
  }, []);

  return null;
}
