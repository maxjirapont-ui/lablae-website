import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Inter, Sarabun, Noto_Serif_Thai } from "next/font/google";
import "./globals.css";
import Footer from "@/components/Footer";
import AppShell from "@/components/AppShell";
import MetaMeasurement from "@/components/MetaMeasurement";
import { validMetaPixelId } from "@/lib/meta-measurement";
import WebsiteAnalytics from "@/components/WebsiteAnalytics";
import { getMenuItems, getSetting } from "@/lib/data";
import { menuPriceRange } from "@/lib/menu-display";
import { SITE_URL, serializeJsonLd } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

const display = Noto_Serif_Thai({variable:"--font-display", subsets:["thai"], weight:"600", preload:false});
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const sarabun = Sarabun({
  variable: "--font-sarabun",
  // Preload Thai only; Latin glyphs load on demand without competing with the hero.
  subsets: ["thai"],
  weight: ["300", "400", "500", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.lablae.net"),
  verification: {
    other: { "msvalidate.01": "0D5FEC7249CEA094DC8EE9C9368FDB3E" },
  },
  title: {
    default: "บ้าน 100 ปี ลำลำลับแล | อาหารเมืองลับแล อุตรดิตถ์",
    template: "%s | บ้าน 100 ปี ลำลำลับแล",
  },
  description: "อาหารเหนือแบบลับแลโบราณ ส่งต่อมาสี่รุ่น รสชาติเข้มข้นผสมผสานวัฒนธรรมล้านนาและสุโขทัย ร้านอาหารเมืองลับแล ขันโตก ข้าวพันผัก ใต้ถุนเรือนไม้ไร้ตะปู 100 ปี จ.อุตรดิตถ์",
  keywords: [
    "ร้านอาหารลับแล",
    "ร้านอาหารอุตรดิตถ์",
    "ลำลำลับแล",
    "บ้าน 100 ปี ลำลำลับแล",
    "ของกินลับแล",
    "อาหารเมืองลับแล",
    "ขันโตก ลับแล",
    "ข้าวพันผัก ลับแล",
    "ร้านอร่อยลับแล",
    "ที่กินลับแล",
    "เที่ยวลับแล",
    "อาหารเหนือ อุตรดิตถ์",
    "หมูทอดลับแลพริกข่า"
  ],
  authors: [{ name: "บ้าน 100 ปี ลำลำลับแล" }],
  creator: "บ้าน 100 ปี ลำลำลับแล",
  publisher: "บ้าน 100 ปี ลำลำลับแล",
  openGraph: {
    type: "website",
    locale: "th_TH",
    url: "https://www.lablae.net",
    siteName: "บ้าน 100 ปี ลำลำลับแล",
    title: "บ้าน 100 ปี ลำลำลับแล | อาหารเมืองลับแล อุตรดิตถ์",
    description: "อาหารเหนือแบบลับแลโบราณ ส่งต่อมาสี่รุ่น รสชาติเข้มข้นผสมผสานวัฒนธรรมล้านนาและสุโขทัย ใต้ถุนเรือนไม้ไร้ตะปู 100 ปี",
    images: [
      {
        url: "/images/menu/khantoke_big.jpg",
        width: 1200,
        height: 630,
        alt: "ชุดขันโตก บ้าน 100 ปี ลำลำลับแล",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "บ้าน 100 ปี ลำลำลับแล | อาหารเมืองลับแล อุตรดิตถ์",
    description: "อาหารเหนือแบบลับแลโบราณ ส่งต่อมาสี่รุ่น ณ เมืองลับแล จ.อุตรดิตถ์",
    images: ["/images/menu/khantoke_big.jpg"],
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
};

// Helper function to dynamically adjust brightness for shades
function adjustBrightness(hex: string, percent: number): string {
  try {
    hex = hex.replace(/^\s*#|\s*$/g, "");
    if (hex.length === 3) {
      hex = hex.replace(/(.)/g, "$1$1");
    }
    let r = parseInt(hex.substring(0, 2), 16),
        g = parseInt(hex.substring(2, 4), 16),
        b = parseInt(hex.substring(4, 6), 16);

    r = Math.min(255, Math.max(0, r + (r * percent) / 100));
    g = Math.min(255, Math.max(0, g + (g * percent) / 100));
    b = Math.min(255, Math.max(0, b + (b * percent) / 100));

    const rHex = Math.round(r).toString(16).padStart(2, "0");
    const gHex = Math.round(g).toString(16).padStart(2, "0");
    const bHex = Math.round(b).toString(16).padStart(2, "0");

    return `#${rHex}${gHex}${bHex}`;
  } catch {
    return hex;
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const entry = (await headers()).get("x-public-entry");
  const lang = entry === "/zh" ? "zh-Hans" : entry === "/en" ? "en" : "th";
  // Fetch Theme Customizations from SQLite
  const primaryColor = (await getSetting("theme_primary_color")) || "#f7eee3";
  const accentColor = (await getSetting("theme_accent")) || "#d4a373";
  const warmBg = (await getSetting("theme_warm_bg")) || "#1a100a";
  const creamColor = (await getSetting("theme_cream")) || "#f7eee3";

  // Fetch Business Data for AI Search optimization (JSON-LD Schema)
  const restaurantName = (await getSetting("restaurant_name")) || "บ้าน 100 ปี ลำลำลับแล";
  const phone = (await getSetting("phone")) || "095-628-3125";
  const address = (await getSetting("address")) || "ถนนสายของกินเมืองลับแล, ต.ศรีพนมมาศ, อ.ลับแล, จ.อุตรดิตถ์";
  const facebookUrl = (await getSetting("facebook_url")) || "https://www.facebook.com/lumlumlablae/";
  const tiktokUrl = (await getSetting("tiktok_url")) || "https://www.tiktok.com/@lumlumlablae1";
  const youtubeUrl = (await getSetting("youtube_url")) || "https://www.youtube.com/@ร้านอาหารเมืองลับแล";
  const googleMapsUrl = (await getSetting("google_maps_url")) || "https://maps.app.goo.gl/8xsKvMFqaAMfE3K87";
  const heroImage = (await getSetting("home_hero_image")) || "";
  const aboutImage = (await getSetting("home_about_image")) || "";
  const brandLogo = (await getSetting("brand_logo")) || "";
  const priceRange = menuPriceRange(await getMenuItems());
  const navbarBtnText = (await getSetting("navbar_btn_text")) || "ดูเมนูอาหาร";
  const navbarBtnLink = (await getSetting("navbar_btn_link")) || "/menu";

  // Announcement Banner settings
  const announcementText = (await getSetting("announcement_text")) || "";
  const announcementEnabled = (await getSetting("announcement_enabled")) === "1" && announcementText.trim() !== "ยินดีต้อนรับสู่บ้าน 100 ปี ลำลำลับแล เปิดทุกวัน 10.00-20.00 ทุกวันครับ";
  const announcementLink = (await getSetting("announcement_link")) || "";
  const announcementLinkText = (await getSetting("announcement_link_text")) || "อ่านเพิ่มเติม";
  const announcementBadge = (await getSetting("announcement_badge")) || "ประกาศจากทางร้าน";

  // Derive light/dark shades dynamically
  const primaryDark = adjustBrightness(primaryColor, -35);
  const primaryLight = adjustBrightness(primaryColor, 35);
  const accentDark = adjustBrightness(accentColor, -15);

  // Schema.org Restaurant JSON-LD object
  const schemaJson = {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    "@id": `${SITE_URL}/#restaurant`,
    "url": SITE_URL,
    "hasMenu": `${SITE_URL}/menu`,
    "hasMap": googleMapsUrl,
    "name": restaurantName,
    "image": [
      new URL(heroImage || "/images/menu/khantoke_big.jpg", SITE_URL).href,
      new URL(aboutImage || "/images/menu/khantoke_big.jpg", SITE_URL).href
    ],
    "address": {
      "@type": "PostalAddress",
      "streetAddress": address,
      "addressLocality": "ลับแล",
      "addressRegion": "อุตรดิตถ์",
      "postalCode": "53130",
      "addressCountry": "TH"
    },
    "telephone": phone,
    "priceRange": priceRange,
    "servesCuisine": ["อาหารเหนือ", "อาหารพื้นเมืองลับแล", "อาหารล้านนา", "อาหารสุโขทัย", "ข้าวพันผัก"],
    "openingHoursSpecification": [
      {
        "@type": "OpeningHoursSpecification",
        "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
        "opens": "10:00",
        "closes": "20:00"
      }
    ],
    "sameAs": [
      facebookUrl,
      tiktokUrl,
      youtubeUrl,
      googleMapsUrl
    ]
  };

  return (
    <html
      lang={lang}
      className={`${display.variable} ${inter.variable} ${sarabun.variable} h-full antialiased`}
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(schemaJson) }}
        />
        <style
          dangerouslySetInnerHTML={{
            __html: `
            :root {
              --color-primary: ${primaryColor} !important;
              --color-primary-dark: #120904 !important;
              --color-primary-light: #fff6ed !important;
              --color-accent: ${accentColor} !important;
              --color-accent-dark: #dfa86c !important;
              --color-warm-bg: ${warmBg} !important;
              --color-cream: ${creamColor} !important;
              --background: ${warmBg} !important;
              --foreground: #f5ece1 !important;
            }
          `,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-warm-bg text-[#f5ece1] overflow-x-hidden">
        {process.env.WEBSITE_ANALYTICS_ENABLED !== "0" && <WebsiteAnalytics />}
        <AppShell
          navbar={{
            previewNavigation: process.env.HOME_DESIGN_PREVIEW === "1",
            logoUrl: brandLogo,
            btnText: navbarBtnText,
            btnLink: navbarBtnLink,
            announcement: {
              enabled: announcementEnabled,
              text: announcementText,
              link: announcementLink,
              linkText: announcementLinkText,
              badge: announcementBadge,
            },
          }}
          phone={phone}
          googleMapsUrl={googleMapsUrl}
          footer={<Footer />}
        >
          {children}
        </AppShell>
        {process.env.META_MEASUREMENT_ENABLED === "1" && <MetaMeasurement pixelId={validMetaPixelId(process.env.META_PIXEL_ID)} />}
      </body>
    </html>
  );
}
