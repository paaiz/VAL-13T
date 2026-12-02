import type { Metadata, Viewport } from "next";
import AnalyticsTracker from "@/components/AnalyticsTracker";
import "./globals.css";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://val-13t.vercel.app";

export const viewport: Viewport = {
  themeColor: "#2C2D32",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "VAL-13T | VALORANT Store Discord Bot",
    template: "%s | VAL-13T",
  },
  description:
    "Check your VALORANT Daily Store, 07:00 AM wishlist alerts, Featured Bundles, Night.Market, weapon skin upgrade videos, and 21-region VP prices right inside Discord.",
  applicationName: "VAL-13T",
  keywords: [
    "VAL-13T",
    "VALORANT Discord bot",
    "VALORANT store bot",
    "VALORANT daily store checker",
    "VALORANT Night Market Discord bot",
    "VALORANT VP calculator",
    "VALORANT wishlist Discord bot",
    "check VALORANT shop in Discord",
    "VALORANT skin lookup bot",
    "Discord User Install VALORANT bot",
  ],
  authors: [{ name: "Paiz", url: "https://paiz.vercel.app" }],
  creator: "Paiz",
  publisher: "VAL-13T",
  category: "Gaming",
  alternates: {
    canonical: "/",
  },
  icons: {
    icon: "/logo.png",
    apple: "/logo.png",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    siteName: "VAL-13T",
    title: "VAL-13T | Your VALORANT Store, Right Inside Discord",
    description:
      "Daily store cards, 07:00 AM wishlist DM alerts, Night.Market, weapon upgrade videos, and 21-region VP pricing on Discord.",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "VAL-13T VALORANT Store Discord Bot",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "VAL-13T | VALORANT Store Discord Bot",
    description:
      "Check your VALORANT Daily Store, wishlist alerts, Night.Market, skin videos, and 21-region VP prices right inside Discord.",
    images: ["/opengraph-image"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    google: "8xi7wPYCsC75uSHA_8diTeElOds5p4_TrbdorY4YBHY",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <script
          defer
          src="https://cloud.umami.is/script.js"
          data-website-id="8b3fba33-306c-4b10-9e67-517d281b730a"
        />
      </head>
      <body className="bg-[#2C2D32] text-white antialiased selection:bg-[#ff4655]/30 selection:text-white">
        <AnalyticsTracker />
        {children}
      </body>
    </html>
  );
}
