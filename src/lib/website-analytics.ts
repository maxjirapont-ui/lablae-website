import type { Language } from "./restaurant-labels";
import { isMetaAdId } from "./meta-ad-ids.mjs";

export const WEBSITE_MEASUREMENT_ID = "G-8ZCYCYC7JY";

export type BookingStep = "booking_form_view" | "booking_form_start" | "booking_time_selected" | "booking_contact_start"
  | "booking_no_slots" | "booking_availability_error" | "booking_validation_error" | "booking_submit_attempt" | "booking_submit_error";

export type WebsiteAction = "menu_click" | "directions_page_click" | "directions_click" | "phone_click" | "messenger_click" | "booking_click" | "booking_request_submitted" | "shop_begin_checkout" | "shop_review_order" | "shop_order_created";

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

const campaignLabels: Record<string, readonly string[]> = {
  utm_source: ["facebook", "instagram", "meta", "line", "google", "tiktok", "shop_queue", "shop_table", "event",
    "chatgpt.com", "perplexity.ai", "gemini.google.com"],
  utm_medium: ["organic_social", "social", "organic", "referral", "paid_social", "cpc", "qr"],
  utm_campaign: ["website_launch", "business_profile", "restaurant_visit", "booking_test", "menu", "khantoke_sri_phanommat"],
  utm_content: ["pinned_menu", "menu", "website", "directions", "booking", "house_story", "khao_phan_phak", "sai_ua",
    "profile", "guest_home", "queue_chat"],
};

// Keep only approved labels and the store's paid Meta IDs. Never pass through
// click IDs, search terms, customer data, or ambiguous duplicate tags.
export function campaignParameters(search: string): Record<string, string> {
  const params = new URLSearchParams(search);
  if (Object.keys(campaignLabels).some(key => params.getAll(key).length > 1)) return {};
  const result: Record<string, string> = {};
  for (const [key, values] of Object.entries(campaignLabels)) {
    const value = params.get(key);
    if (!value) continue;
    const metaId = (key === "utm_campaign" || key === "utm_content") &&
      params.has("utm_source") && isMetaAdId(params, value);
    if (values.includes(value) || metaId) result[key] = value;
  }
  return result;
}

// Carry the landing campaign through Next.js navigations only in this document.
// Do not append UTMs to internal links or store them in browser storage.
const campaigns = new WeakMap<Window, { fields: Record<string, string>; lastActivity: number }>();
const idleLimit = 30 * 60 * 1000;

export function pageCampaignFields(search: string, firstPage: boolean) {
  const tags = campaignParameters(search);
  if (firstPage) campaigns.delete(window);
  if (tags.utm_source && tags.utm_medium) {
    const fields: Record<string, string> = { campaign_source: tags.utm_source, campaign_medium: tags.utm_medium };
    if (tags.utm_campaign) {
      fields.campaign_name = tags.utm_campaign;
      if (/^[0-9]+$/.test(tags.utm_campaign)) fields.campaign_id = tags.utm_campaign;
    }
    if (tags.utm_content) fields.campaign_content = tags.utm_content;
    campaigns.set(window, { fields, lastActivity: Date.now() });
  }
  return { query: new URLSearchParams(tags).toString(), fields: currentCampaignFields() };
}

function currentCampaignFields() {
  const campaign = campaigns.get(window);
  if (!campaign || Date.now() - campaign.lastActivity >= idleLimit) {
    campaigns.delete(window);
    return {};
  }
  campaign.lastActivity = Date.now();
  return campaign.fields;
}

// Other Maps links include customer reviews, attractions and an obsolete
// walking route. Only count navigation links that identify the restaurant.
function isHouseMap(url: URL): boolean {
  const path = url.pathname.replace(/\/$/, "");
  if (url.hostname === "maps.app.goo.gl") return ["/8xsKvMFqaAMfE3K87", "/PcogZoYFxaPPAV2J8"].includes(path);
  if (!["www.google.com", "google.com", "maps.google.com"].includes(url.hostname)) return false;
  if (!["/maps", "/maps/dir", "/maps/search"].includes(path) && !(url.hostname === "maps.google.com" && !path)) return false;
  if (url.searchParams.has("output")) return false;
  const destination = url.searchParams.get("destination") ?? url.searchParams.get("daddr") ??
    url.searchParams.get("query") ?? url.searchParams.get("q");
  return destination === "17.6586925,100.0409076" || destination === "17.658693,100.040908" ||
    (!destination && url.searchParams.get("cid") === "9960205722087215449");
}

export function websiteLinkAction(href: string, origin: string): WebsiteAction | null {
  if (href.startsWith("tel:")) return "phone_click";
  try {
    const url = new URL(href, origin);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return null;
    if (url.hostname === "m.me" && url.pathname.replace(/\/$/, "") === "/lumlumlablae") return "messenger_click";
    if (url.origin === origin) {
      if (url.pathname === "/menu") return "menu_click";
      if (url.pathname === "/directions") return "directions_page_click";
      if (["/", "/en", "/zh"].includes(url.pathname) && url.hash === "#booking") return "booking_click";
    }
    if (isHouseMap(url)) return "directions_click";
  } catch { /* Invalid editable links do not affect navigation or analytics. */ }
  return null;
}

type AnalyticsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
};

export function trackWebsiteAction(
  action: WebsiteAction | BookingStep | "language_change", language: Language, fallback?: string | null,
): void {
  if (typeof window === "undefined" || !["www.lablae.net", "lablae.net"].includes(window.location.hostname) ||
    !isGoogleAnalyticsPath(window.location.pathname)) return;
  const stepOnly = action.startsWith("booking_") && action !== "booking_click" && action !== "booking_request_submitted";
  if (!stepOnly && action !== "language_change" && action !== "directions_page_click" &&
    isPublicAnalyticsPath(window.location.pathname)) {
    window.dispatchEvent(new CustomEvent("lablae:website-action", { detail: action }));
  }
  const bookingFallback = (action === "phone_click" || action === "directions_click") &&
    (fallback === "paused" || fallback === "no-slots" || fallback === "error");
  // No form values, phone numbers, booking codes, or link URLs.
  (window as AnalyticsWindow).gtag?.("event", action, {
    send_to: WEBSITE_MEASUREMENT_ID,
    ...languageFields(language),
    ...currentCampaignFields(),
    ...(bookingFallback ? { booking_fallback: fallback } : {}),
    page_location: `${window.location.origin}${window.location.pathname}`,
  });
}
