import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "VAL-13T | VALORANT Store Discord Bot",
    short_name: "VAL-13T",
    description:
      "Check your VALORANT Daily Store, wishlist alerts, Night.Market, weapon skin videos, and 21-region VP prices directly inside Discord.",
    start_url: "/",
    display: "standalone",
    background_color: "#2C2D32",
    theme_color: "#FF4655",
    icons: [
      {
        src: "/logo.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
