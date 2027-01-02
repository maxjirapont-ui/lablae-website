"use client";
import { useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import {usePathname, useRouter} from "next/navigation";
import type {Language} from "@/lib/restaurant-labels";
import {trackWebsiteAction} from "@/lib/website-analytics";
import { ChevronDown, Globe } from "lucide-react";
export type {Language};
const key = "restaurant-language";
let choice: Language | undefined;
function sharedPage(path: string) {
  return path === "/menu" || path === "/directions";
}
function sharedLanguage(): Language | undefined {
  if (typeof window === "undefined" || !sharedPage(window.location.pathname)) return;
  const lang = new URLSearchParams(window.location.search).get("lang");
  return lang === "en" || lang === "zh" ? lang : undefined;
}
function updateSharedLanguage(code: Language) {
  const url = new URL(window.location.href);
  if (!sharedPage(url.pathname)) return;
  if (code === "th") url.searchParams.delete("lang");
  else url.searchParams.set("lang", code);
  if (url.href !== window.location.href) {
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
  }
}
export function readLanguage(): Language {
  if (choice) return choice;
  try {
    const saved = localStorage.getItem(key);
    if (saved === "th" || saved === "en" || saved === "zh") return saved;
  } catch { /* storage may be disabled */ }
  return sharedLanguage() ?? "th";
}
function subscribe(listener: () => void) {
  window.addEventListener(key, listener);
  return () => window.removeEventListener(key, listener);
}
function remember(code: Language) {
  choice = code;
  try { localStorage.setItem(key, code); } catch { /* keep in memory */ }
  window.dispatchEvent(new Event(key));
}

function entryLanguage(path: string) {
  return path === "/en" ? "en" : path === "/zh" ? "zh" : undefined;
}

export function useLanguage(initial: Language = "th"): Language {
  const entry = entryLanguage(usePathname());
  const saved = useSyncExternalStore(subscribe, readLanguage, () => initial);
  return entry ?? saved;
}

export function LanguageLinks() {
  const language = useLanguage();
  function choose(code: Language) {
    if (code !== language) trackWebsiteAction("language_change", code);
    if (code === "th") remember(code);
  }
  return <nav translate="no" aria-label="Languages" className="flex items-center gap-4 text-cream/80">
    <Link prefetch={false} href="/" hrefLang="th" lang="th" onNavigate={() => choose("th")} className="py-3 hover:underline">ไทย</Link>
    <Link prefetch={false} href="/en" hrefLang="en" lang="en" onNavigate={() => choose("en")} className="py-3 hover:underline">English</Link>
    <Link prefetch={false} href="/zh" hrefLang="zh-Hans" lang="zh-Hans" onNavigate={() => choose("zh")} className="py-3 hover:underline">中文</Link>
  </nav>;
}
export default function Languages({path}:{path:string}) {
  const language = useLanguage();
  const router = useRouter();
  useEffect(() => {
    const entry = entryLanguage(path);
    if (entry) remember(entry);
    else if (sharedPage(path)) {
      // A shared link supplies the initial language on a new device. Keep
      // the restaurant visitor's own preference when they already have one.
      const current = readLanguage();
      if (sharedLanguage() && !choice) remember(current);
      updateSharedLanguage(current);
    }
  }, [path]);
  return <div translate="no" className="language-switch">
    <Globe size={14} strokeWidth={1.75} aria-hidden="true" />
    <span aria-hidden="true" lang={language}>{{th:"ไทย", en:"EN", zh:"中文"}[language]}</span>
    <ChevronDown size={11} aria-hidden="true" />
    <select value={language} aria-label={{th:"เปลี่ยนภาษา", en:"Change language", zh:"切换语言"}[language]}
      onChange={event => {
        const code = event.currentTarget.value as Language;
        if (code !== language) trackWebsiteAction("language_change", code);
        remember(code);
        updateSharedLanguage(code);
        if (path === "/" || entryLanguage(path)) {
          const home = code === "th" ? "/" : "/" + code;
          router.replace(home + location.search + location.hash, {scroll: false});
        }
      }}>
      <option value="th" lang="th">ไทย</option>
      <option value="en" lang="en">English</option>
      <option value="zh" lang="zh-Hans">中文</option>
    </select>
  </div>;
}
