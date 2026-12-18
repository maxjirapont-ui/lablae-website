"use client";
import { useSyncExternalStore } from "react";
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
  return <div translate="no" role="group" aria-label="Language" className="language-switch">
    {(["th","en","zh"] as const).map((code) =>
      <button type="button" key={code} lang={code} aria-pressed={language===code}
        onClick={()=>{
          choice = code;
          try { localStorage.setItem(key, code); } catch { /* keep in memory */ }
          window.dispatchEvent(new CustomEvent(key,{detail:code}));
        }}>{({th:"ไทย", en:"EN", zh:"中文"})[code]}</button>)}
  </div>;
}
