"use client";

import Script from "next/script";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { pageCampaignFields, isGoogleAnalyticsPath, languageFields, trackWebsiteAction, websiteLinkAction, WEBSITE_MEASUREMENT_ID } from "@/lib/website-analytics";
import { useLanguage } from "./Languages";

type AnalyticsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  lablaeAnalyticsInitialized?: boolean;
};

const subscribe = () => () => {};
const isProductionHost = () => ["www.lablae.net", "lablae.net"].includes(window.location.hostname);
const serverSnapshot = () => false;

export default function WebsiteAnalytics() {
  const pathname = usePathname();
  const language = useLanguage();
  const productionHost = useSyncExternalStore(subscribe, isProductionHost, serverSnapshot);
  const lastPath = useRef<string | null>(null);
  const active = productionHost && isGoogleAnalyticsPath(pathname);

  useEffect(() => {
    if (!productionHost) return;
    const analytics = window as AnalyticsWindow;
    const flags = window as unknown as Record<string, unknown>;
    flags[`ga-disable-${WEBSITE_MEASUREMENT_ID}`] = !active;
    if (!active) {
      lastPath.current = null;
      return;
    }

    analytics.dataLayer ??= [];
    analytics.gtag ??= function () {
      // Match Google's queue format; it expects the Arguments object.
      // eslint-disable-next-line prefer-rest-params
      analytics.dataLayer!.push(arguments);
    };

    if (!analytics.lablaeAnalyticsInitialized) {
      analytics.gtag("js", new Date());
      analytics.lablaeAnalyticsInitialized = true;
    }
    if (lastPath.current !== pathname) {
      const campaign = pageCampaignFields(window.location.search, lastPath.current === null);
      const page = new URL(pathname, window.location.origin);
      page.search = campaign.query;
      let referrer = "";
      if (lastPath.current) referrer = new URL(lastPath.current, window.location.origin).href;
      else if (document.referrer) {
        try {
          const url = new URL(document.referrer);
          if (["https:", "http:"].includes(url.protocol)) referrer = url.origin;
        } catch { /* No raw referrer fallback. */ }
      }
      const fields = {
        page_location: page.href,
        page_referrer: referrer,
        page_title: pathname === "/" ? "บ้าน 100 ปี ลำลำลับแล" : `ลำลำลับแล ${pathname}`,
        ...languageFields(language),
      };
      analytics.gtag("config", WEBSITE_MEASUREMENT_ID, {
        ...fields,
        send_page_view: false,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
      });
      analytics.gtag("event", "page_view", { ...fields, ...campaign.fields, send_to: WEBSITE_MEASUREMENT_ID });
      lastPath.current = pathname;
    } else {
      // Update the tag for a language switch without changing campaign/referrer or view count.
      analytics.gtag("config", WEBSITE_MEASUREMENT_ID, {
        ...languageFields(language), update: true, send_page_view: false,
      });
    }

    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a");
      if (!anchor) return;
      // The guide also has links to 18 other attractions, not directions to the restaurant.
      if (pathname === "/travel" && anchor.closest(".travel-zone") && !anchor.closest("#LPL-008")) return;
      const action = websiteLinkAction(anchor.getAttribute("href") || "", window.location.origin);
      if (action) trackWebsiteAction(action, language, anchor.closest("[data-booking-fallback]")?.getAttribute("data-booking-fallback"));
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [active, pathname, productionHost, language]);

  if (!active) return null;
  return <Script id="lablae-website-analytics" src={`https://www.googletagmanager.com/gtag/js?id=${WEBSITE_MEASUREMENT_ID}`} strategy="afterInteractive" />;
}
