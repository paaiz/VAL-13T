import { ImageResponse } from "next/og";

export const alt = "VAL-13T VALORANT Store Discord Bot";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          backgroundColor: "#2C2D32",
          backgroundImage:
            "radial-gradient(circle at 85% 20%, rgba(255, 70, 85, 0.24), transparent 45%)",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top Wordmark */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", fontSize: 36, fontWeight: 800 }}>
            <span style={{ color: "#FF4655" }}>VAL</span>
            <span style={{ color: "#FFFFFF" }}>-13T</span>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "10px 22px",
              borderRadius: 999,
              backgroundColor: "#232428",
              border: "1px solid rgba(255,255,255,0.12)",
              fontSize: 20,
              color: "#DBDEE1",
            }}
          >
            Discord Bot · Free Forever
          </div>
        </div>

        {/* Center Headline */}
        <div style={{ display: "flex", flexDirection: "column", gap: 18, maxWidth: 920 }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: 68,
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
            }}
          >
            <span>Your VALORANT store,</span>
            <span style={{ color: "#FF4655" }}>right inside Discord.</span>
          </div>
          <div style={{ fontSize: 26, color: "#B5BAC1", lineHeight: 1.4 }}>
            Daily store cards, 07:00 AM wishlist alerts, Night.Market, weapon upgrade videos, and
            21-region VP pricing.
          </div>
        </div>

        {/* Bottom Feature Pills */}
        <div style={{ display: "flex", gap: 16 }}>
          {["/store", "/nightmarket", "/vp-calculator", "/wishlist", "/skin"].map((cmd) => (
            <div
              key={cmd}
              style={{
                display: "flex",
                padding: "10px 20px",
                borderRadius: 12,
                backgroundColor: "#232428",
                border: "1px solid rgba(255, 70, 85, 0.35)",
                fontSize: 22,
                fontWeight: 700,
                color: "#FFFFFF",
              }}
            >
              {cmd}
            </div>
          ))}
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
