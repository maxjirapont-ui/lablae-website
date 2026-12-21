import type { Language } from "./restaurant-labels";

export const WEBSITE_MEASUREMENT_ID = "G-8ZCYCYC7JY";

export type BookingStep = "booking_form_view" | "booking_form_start" | "booking_time_selected" | "booking_contact_start"
  | "booking_no_slots" | "booking_availability_error" | "booking_validation_error" | "booking_submit_attempt" | "booking_submit_error";

export type WebsiteAction = "menu_click" | "directions_click" | "phone_click" | "messenger_click" | "booking_click" | "booking_request_submitted" | "shop_begin_checkout" | "shop_review_order" | "shop_order_created";

const publicPaths = new Set(["/", "/en", "/zh", "/menu", "/about", "/directions", "/lablae", "/blog", "/visit", "/shop"]);

export function isPublicAnalyticsPath(path: string): boolean {
  return publicPaths.has(path) || /^\/(?:blog|visit)\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(path);
}

// Keep the travel guide outside the existing Meta pixel scope.
export function isGoogleAnalyticsPath(path: string): boolean {
  return path === "/travel" || isPublicAnalyticsPath(path);
}

export function languageFields(language: Language) {
  // GA4's built-in Language describes the browser. Content group is reportable
  // without creating a custom dimension, including on shared paths like /menu.
  const code = language === "en" || language === "zh" ? language : "th";
  return { content_group: code, site_language: code };
}

// Only our named campaign labels are retained. Never send arbitrary query strings.
export function campaignParameters(search: string): Record<string, string> {
  const params = new URLSearchParams(search);
  const allowed: Record<string, readonly string[]> = {
    utm_source: ["facebook", "line", "google", "tiktok", "chatgpt.com", "perplexity.ai", "gemini.google.com"],
    utm_medium: ["organic_social", "social", "organic", "referral", "paid_social", "cpc"],
    utm_campaign: ["website_launch", "business_profile", "restaurant_visit", "booking_test"],
    utm_content: ["pinned_menu", "menu", "website", "directions", "booking", "house_story", "khao_phan_phak"],
  };
  return Object.fromEntries(Object.entries(allowed).flatMap(([key, values]) => {
    const value = params.get(key);
    return value && values.includes(value) ? [[key, value]] : [];
  }));
}

export function websiteLinkAction(href: string, origin: string): WebsiteAction | null {
  if (href.startsWith("tel:")) return "phone_click";
  try {
    const url = new URL(href, origin);
    if (!["http:", "https:"].includes(url.protocol)) return null;
    if (url.hostname === "m.me" && url.pathname.replace(/\/$/, "") === "/lumlumlablae") return "messenger_click";
    if (url.origin === origin) {
      if (url.pathname === "/menu") return "menu_click";
      if (url.pathname === "/directions") return "directions_click";
      if (["/", "/en", "/zh"].includes(url.pathname) && url.hash === "#booking") return "booking_click";
    }
    if ((url.hostname === "maps.app.goo.gl" && ["/8xsKvMFqaAMfE3K87", "/PcogZoYFxaPPAV2J8"].includes(url.pathname)) || url.hostname === "maps.google.com" ||
      (["www.google.com", "google.com"].includes(url.hostname) && url.pathname.startsWith("/maps"))) {
      return "directions_click";
    }
  } catch { /* Invalid editable links do not affect navigation or analytics. */ }
  return null;
}

type AnalyticsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
};

export function trackWebsiteAction(action: WebsiteAction | BookingStep | "language_change", language: Language): void {
  if (typeof window === "undefined" || !["www.lablae.net", "lablae.net"].includes(window.location.hostname) ||
    !isGoogleAnalyticsPath(window.location.pathname)) return;
  const stepOnly = action.startsWith("booking_") && action !== "booking_click" && action !== "booking_request_submitted";
  if (!stepOnly && action !== "language_change" && isPublicAnalyticsPath(window.location.pathname)) {
    window.dispatchEvent(new CustomEvent("lablae:website-action", { detail: action }));
  }
  // No form values, phone numbers, booking codes, or link URLs.
  (window as AnalyticsWindow).gtag?.("event", action, {
    send_to: WEBSITE_MEASUREMENT_ID,
    ...languageFields(language),
    page_location: `${window.location.origin}${window.location.pathname}`,
  });
}
