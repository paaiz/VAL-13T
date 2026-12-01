export type Lang = "en" | "id";

export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";

export const assetPath = (src: string) => `${BASE_PATH}${src}`;

export const SKIN_ASSETS = {
  kuronamiVandal:
    "https://media.valorant-api.com/weaponskinlevels/636c1f83-44f7-6bc4-0b24-88a1beb66c2d/displayicon.png",
  reaverKarambit:
    "https://media.valorant-api.com/weaponskinlevels/5ac106cd-45ef-a26f-2058-f382f20c64db/displayicon.png",
  primePhantom:
    "https://media.valorant-api.com/weaponskinlevels/9dc0bdd7-4d88-9360-38d6-3ea62b1daaca/displayicon.png",
  ionOperator:
    "https://media.valorant-api.com/weaponskinlevels/24c73c29-443c-2440-d6db-838086f2451a/displayicon.png",
  preludeVandal:
    "https://media.valorant-api.com/weaponskinlevels/1010fb40-4344-6ec8-2a8a-33bf076339b6/displayicon.png",
  reconPhantom:
    "https://media.valorant-api.com/weaponskinlevels/5be0b43b-4e66-ab8a-91d9-be9137e2e1c2/displayicon.png",
  xenohunterKnife:
    "https://media.valorant-api.com/weaponskinlevels/8e9f610a-41ea-ff48-d102-c7a0e5614c84/displayicon.png",
};

export const LINKS = {
  installUniversal: "https://discord.com/oauth2/authorize?client_id=957297626204766239",
  installUser:
    "https://discord.com/oauth2/authorize?client_id=957297626204766239&integration_type=1&scope=applications.commands",
  installServer:
    "https://discord.com/oauth2/authorize?client_id=957297626204766239&integration_type=0&scope=bot%20applications.commands&permissions=380096",
  supportServer: "https://discord.com/invite/TXHK3ceJgh",
  donate: "https://sociabuzz.com/val13t",
  github: "https://github.com/paaiz/VAL-13T",
};

export interface CommandItem {
  name: string;
  options?: string;
  category: "shop" | "alerts" | "public";
  requiresLogin: boolean;
  en: string;
  id: string;
}

export const COMMANDS: CommandItem[] = [
  {
    name: "/store",
    category: "shop",
    requiresLogin: true,
    en: "View your 4 daily skins, watch upgrade videos, and switch accounts.",
    id: "Lihat 4 skin harian, tonton video upgrade, dan ganti akun.",
  },
  {
    name: "/nightmarket",
    category: "shop",
    requiresLogin: true,
    en: "Reveal your 6 discounted Night.Market skins.",
    id: "Buka 6 skin diskon Night.Market kamu.",
  },
  {
    name: "/accessories",
    category: "shop",
    requiresLogin: true,
    en: "View your weekly Kingdom Credits Accessory Store.",
    id: "Cek rotasi mingguan Accessory Store Kingdom Credits.",
  },
  {
    name: "/balances",
    options: "[hide]",
    category: "shop",
    requiresLogin: true,
    en: "Check your VP, Radianite Points, and Kingdom Credits.",
    id: "Cek saldo VP, Radianite Points, dan Kingdom Credits.",
  },
  {
    name: "/accounts",
    category: "shop",
    requiresLogin: true,
    en: "Manage up to 5 linked Riot accounts.",
    id: "Kelola hingga 5 akun Riot yang tertaut.",
  },
  {
    name: "/login",
    category: "shop",
    requiresLogin: false,
    en: "Sign in with official Riot Games OAuth. No password required.",
    id: "Login lewat Riot Games OAuth resmi tanpa password.",
  },
  {
    name: "/logout",
    category: "shop",
    requiresLogin: true,
    en: "Unlink your Riot account and delete your session.",
    id: "Putuskan akun Riot dan hapus sesi kamu.",
  },
  {
    name: "/wishlist",
    options: "[skin]",
    category: "alerts",
    requiresLogin: true,
    en: "Track up to 10 skins for automatic DM alerts.",
    id: "Simpan hingga 10 skin untuk notifikasi DM otomatis.",
  },
  {
    name: "/notification",
    category: "alerts",
    requiresLogin: true,
    en: "Manage 07:00 AM Daily Store DMs and send a test DM.",
    id: "Atur Auto-DM Daily Store 07:00 WIB dan kirim test DM.",
  },
  {
    name: "/bundles",
    category: "public",
    requiresLogin: false,
    en: "View active Featured Bundles, items, and video previews.",
    id: "Lihat Featured Bundle aktif, item, dan video preview.",
  },
  {
    name: "/skin",
    options: "<name>",
    category: "public",
    requiresLogin: false,
    en: "Search any skin for VP price, tier, chromas, and level videos.",
    id: "Cari skin apa saja untuk cek harga VP, tier, chroma, dan video.",
  },
  {
    name: "/vp-calculator",
    options: "<amount> [currency]",
    category: "public",
    requiresLogin: false,
    en: "Convert VP to 21 regional currencies with cheapest top-up packs.",
    id: "Konversi VP ke 21 mata uang regional dan paket top-up termurah.",
  },
  {
    name: "/season",
    category: "public",
    requiresLogin: false,
    en: "Check the current Season / Act progress and reset countdown.",
    id: "Cek progress Season / Act aktif dan hitung mundur reset.",
  },
  {
    name: "/feedback",
    category: "public",
    requiresLogin: false,
    en: "Send suggestions or bug reports to the developer.",
    id: "Kirim saran atau laporan bug ke developer.",
  },
  {
    name: "/help",
    category: "public",
    requiresLogin: false,
    en: "Open the command guide and useful links.",
    id: "Buka panduan command dan link penting.",
  },
  {
    name: "/status",
    category: "public",
    requiresLogin: false,
    en: "View bot uptime, ping, and server count.",
    id: "Lihat uptime bot, ping, dan jumlah server.",
  },
];

export const VP_DEMO_CURRENCIES = [
  {
    code: "USD",
    flag: "🇺🇸",
    name: "US Dollar",
    estimated: "$20.71",
    packs: "1x 2,050 VP ($19.99) + 1x 475 VP ($4.99)",
    totalPackPrice: "$24.98",
    leftover: "+350 VP leftover",
  },
  {
    code: "IDR",
    flag: "🇮🇩",
    name: "Indonesian Rupiah",
    estimated: "Rp 237.659",
    packs: "1x 2,050 VP (Rp 224.000) + 1x 475 VP (Rp 56.000)",
    totalPackPrice: "Rp 280.000",
    leftover: "+350 VP leftover",
  },
  {
    code: "EUR",
    flag: "🇪🇺",
    name: "Euro",
    estimated: "€21.21",
    packs: "1x 2,050 VP (€19.99) + 1x 475 VP (€4.99)",
    totalPackPrice: "€24.98",
    leftover: "+350 VP leftover",
  },
  {
    code: "MYR",
    flag: "🇲🇾",
    name: "Malaysian Ringgit",
    estimated: "RM 87.98",
    packs: "1x 2,050 VP (RM 82.90) + 1x 475 VP (RM 19.90)",
    totalPackPrice: "RM 102.80",
    leftover: "+350 VP leftover",
  },
  {
    code: "JPY",
    flag: "🇯🇵",
    name: "Japanese Yen",
    estimated: "¥2,824",
    packs: "1x 2,050 VP (¥2,660) + 1x 475 VP (¥640)",
    totalPackPrice: "¥3,300",
    leftover: "+350 VP leftover",
  },
];

export const COPY = {
  en: {
    nav: {
      features: "Features",
      commands: "Commands",
      privacy: "Privacy",
      support: "Support",
      cta: "Add to Discord",
    },
    hero: {
      kicker: "VAL-13T v2.0 · User Install & 21-Region VP Calculator",
      titleLine1: "Your VALORANT store,",
      titleLine2: "right inside Discord.",
      subtitle:
        "Daily store cards, 07:00 AM wishlist alerts, weapon upgrade videos, and regional VP pricing.",
      recommended: "Recommended",
      primaryCta: "Add to My Apps",
      secondaryCta: "Add to Server",
      seeCommands: "Explore 16 commands",
      stats: "148+ Discord servers · Free forever · No password needed",
    },
    showcase: {
      kicker: "In action",
      tabs: [
        { id: "store", label: "/store", caption: "Daily store card with upgrade video previews." },
        { id: "vp", label: "/vp-calculator", caption: "Official Riot VP prices across 21 regions." },
        { id: "wishlist", label: "/wishlist", caption: "Automatic 07:00 AM DM alerts for your favorite skins." },
        { id: "skin", label: "/skin", caption: "Inspect chromas and finisher videos with no login." },
      ],
    },
    features: {
      kicker: "Features",
      title: "Everything at a glance.",
      subtitle: "Fast, clean, and built for everyday VALORANT players.",
      cards: {
        storeTitle: "Daily Store & Night.Market",
        storeDesc: "Visual store cards with VP prices, countdown timers, and video previews.",
        vpTitle: "21-Region VP Calculator",
        vpDesc: "Official regional Riot pricing with cheapest top-up packs and leftover VP.",
        wishlistTitle: "07:00 AM Wishlist & Auto-DM",
        wishlistDesc: "Track up to 10 skins or get your daily store sent to your DMs every morning.",
        skinTitle: "Skin Lookup & Videos",
        skinDesc: "Instant autocomplete to inspect chromas, upgrade levels, and add to wishlist.",
        multiTitle: "Multi-Account & User Install",
        multiBadge: "USER INSTALL",
        multiDesc: "Link up to 5 Riot accounts or add VAL-13T to your personal apps anywhere.",
        publicTitle: "Public utilities, no login required.",
        publicDesc: "Check Featured Bundles, skins, VP prices, and Season countdowns anytime.",
      },
    },
    commands: {
      kicker: "Commands",
      title: "16 commands, zero clutter.",
      subtitle: "Modern slash commands with interactive menus and buttons.",
      filters: {
        all: "All (16)",
        shop: "Shop & Account",
        alerts: "Alerts",
        public: "No Login",
      },
      colCommand: "Command",
      colDesc: "Description",
      colAccess: "Access",
      noLogin: "No Login",
      oauth: "Riot OAuth",
    },
    privacy: {
      kicker: "Privacy",
      title: "Safe by design.",
      tiles: [
        {
          title: "Zero passwords",
          desc: "Never asks for, logs, or stores your Riot Games password.",
        },
        {
          title: "Official Riot OAuth",
          desc: "Passwordless sign-in with automatic background refresh.",
        },
        {
          title: "Instant /logout",
          desc: "Delete all stored session data anytime in one command.",
        },
      ],
      privacyLink: "Privacy Policy",
      termsLink: "Terms of Service",
    },
    cta: {
      title: "Add VAL-13T.",
      subtitle: "Use it everywhere on your account, or add it to your Discord server.",
      primary: "Add to My Apps",
      primarySub: "Use everywhere · No admin needed",
      secondary: "Add to Server",
      secondarySub: "Best for communities & Auto-DM",
      supportTitle: "Enjoying VAL-13T?",
      supportDesc:
        "Help keep VAL-13T running 24/7 on SociaBuzz. Supports international cards, PayPal, and local QRIS.",
      supportBtn: "Support on SociaBuzz",
    },
    footer: {
      copy: "© 2026 VAL-13T by Paiz · Not endorsed by Riot Games.",
      privacy: "Privacy",
      terms: "Terms",
      support: "Support",
      github: "GitHub",
    },
  },
  id: {
    nav: {
      features: "Fitur",
      commands: "Command",
      privacy: "Privasi",
      support: "Dukung",
      cta: "Tambah ke Discord",
    },
    hero: {
      kicker: "VAL-13T v2.0 · User Install & Kalkulator VP 21 Region",
      titleLine1: "Store VALORANT kamu,",
      titleLine2: "langsung di Discord.",
      subtitle:
        "Kartu Daily Store, pengingat wishlist 07:00 WIB, video upgrade skin, dan kalkulator harga VP 21 region.",
      recommended: "Direkomendasikan",
      primaryCta: "Add to My Apps",
      secondaryCta: "Tambah ke Server",
      seeCommands: "Lihat 16 command",
      stats: "148+ server Discord · Gratis selamanya · Tanpa password Riot",
    },
    showcase: {
      kicker: "Tampilan bot",
      tabs: [
        { id: "store", label: "/store", caption: "Kartu Daily Store dengan video preview upgrade." },
        { id: "vp", label: "/vp-calculator", caption: "Harga VP resmi Riot di 21 region." },
        { id: "wishlist", label: "/wishlist", caption: "Notifikasi DM otomatis jam 07:00 WIB untuk skin favorit." },
        { id: "skin", label: "/skin", caption: "Cek chroma dan video finisher tanpa perlu login." },
      ],
    },
    features: {
      kicker: "Fitur",
      title: "Semuanya dalam sekali lihat.",
      subtitle: "Cepat, bersih, dan praktis untuk pemain VALORANT.",
      cards: {
        storeTitle: "Daily Store & Night.Market",
        storeDesc: "Kartu visual store dengan harga VP, hitung mundur, dan video preview.",
        vpTitle: "Kalkulator VP 21 Region",
        vpDesc: "Harga resmi regional Riot dengan paket top-up termurah dan sisa VP.",
        wishlistTitle: "Wishlist & Auto-DM 07:00 WIB",
        wishlistDesc: "Pantau hingga 10 skin atau terima gambar store tiap pagi di DM.",
        skinTitle: "Cari Skin & Video",
        skinDesc: "Autocomplete instan untuk cek chroma, level upgrade, dan tambah wishlist.",
        multiTitle: "Multi-Akun & User Install",
        multiBadge: "USER INSTALL",
        multiDesc: "Tautkan hingga 5 akun Riot atau pasang VAL-13T di akun pribadi kamu.",
        publicTitle: "Utilitas publik, tanpa login.",
        publicDesc: "Cek Featured Bundles, skin, harga VP, dan hitung mundur Season kapan saja.",
      },
    },
    commands: {
      kicker: "Command",
      title: "16 command, tanpa ribet.",
      subtitle: "Slash command modern dengan menu dan tombol interaktif.",
      filters: {
        all: "Semua (16)",
        shop: "Store & Akun",
        alerts: "Notifikasi",
        public: "Tanpa Login",
      },
      colCommand: "Command",
      colDesc: "Deskripsi",
      colAccess: "Akses",
      noLogin: "Tanpa Login",
      oauth: "Riot OAuth",
    },
    privacy: {
      kicker: "Privasi",
      title: "Aman dan transparan.",
      tiles: [
        {
          title: "Tanpa password",
          desc: "Tidak pernah meminta, mencatat, atau menyimpan password Riot kamu.",
        },
        {
          title: "Riot OAuth Resmi",
          desc: "Login tanpa password dengan refresh otomatis di background.",
        },
        {
          title: "Hapus instan /logout",
          desc: "Hapus seluruh data sesi kamu kapan saja lewat satu command.",
        },
      ],
      privacyLink: "Kebijakan Privasi",
      termsLink: "Ketentuan Layanan",
    },
    cta: {
      title: "Tambahkan VAL-13T.",
      subtitle: "Pakai di mana saja lewat akun pribadi, atau tambahkan ke server Discord kamu.",
      primary: "Add to My Apps",
      primarySub: "Pakai di mana saja · Tanpa admin",
      secondary: "Tambah ke Server",
      secondarySub: "Cocok untuk komunitas & Auto-DM",
      supportTitle: "Suka dengan VAL-13T?",
      supportDesc:
        "Bantu biaya server VAL-13T 24/7 lewat SociaBuzz. Mendukung QRIS, e-wallet lokal, kartu internasional, dan PayPal.",
      supportBtn: "Dukung via SociaBuzz",
    },
    footer: {
      copy: "© 2026 VAL-13T oleh Paiz · Tidak berafiliasi dengan Riot Games.",
      privacy: "Privasi",
      terms: "Ketentuan",
      support: "Support",
      github: "GitHub",
    },
  },
} as const;
