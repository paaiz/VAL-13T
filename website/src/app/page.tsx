import LandingPage from "@/components/LandingPage";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://val-13t.vercel.app";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "VAL-13T",
  applicationCategory: "GameApplication",
  operatingSystem: "Discord, Web, Windows, macOS, iOS, Android",
  url: SITE_URL,
  description:
    "Check your VALORANT Daily Store, 07:00 AM wishlist DM alerts, Featured Bundles, Night.Market, weapon skin upgrade videos, and 21-region VP prices right inside Discord.",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
  },
  author: {
    "@type": "Person",
    name: "Paiz",
    url: "https://paiz.vercel.app",
  },
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <LandingPage />
    </>
  );
}
