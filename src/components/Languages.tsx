"use client";
import { useSyncExternalStore } from "react";
import { ChevronDown, Globe } from "lucide-react";
export type Language = "th" | "en" | "zh";
const key = "restaurant-language";
let choice: Language | undefined;
export function readLanguage(): Language {
  if (choice) return choice;
  try {
    const saved = localStorage.getItem(key);
    if (saved === "th" || saved === "en" || saved === "zh") return saved;
  } catch { /* storage may be disabled */ }
  return location.pathname === "/en" ? "en" : location.pathname === "/zh" ? "zh" : "th";
}
function subscribe(listener: () => void) {
  window.addEventListener(key, listener);
  return () => window.removeEventListener(key, listener);
}
export function useLanguage(initial: Language = "th") {
  return useSyncExternalStore(subscribe, readLanguage, () => initial);
}
export default function Languages({path}:{path:string}) {
  const language = useLanguage(path === "/en" ? "en" : path === "/zh" ? "zh" : "th");
  return <div translate="no" className="language-switch">
    <Globe size={14} strokeWidth={1.75} aria-hidden="true" />
    <span aria-hidden="true" lang={language}>{{th:"ไทย", en:"EN", zh:"中文"}[language]}</span>
    <ChevronDown size={11} aria-hidden="true" />
    <select value={language} aria-label={{th:"เปลี่ยนภาษา", en:"Change language", zh:"切换语言"}[language]}
      onChange={event => {
        const code = event.currentTarget.value as Language;
        choice = code;
        try { localStorage.setItem(key, code); } catch { /* keep in memory */ }
        window.dispatchEvent(new CustomEvent(key,{detail:code}));
      }}>
      <option value="th" lang="th">ไทย</option>
      <option value="en" lang="en">English</option>
      <option value="zh" lang="zh-Hans">中文</option>
    </select>
  </div>;
}
