"use client";
import {useEffect,useState} from "react";
export function readLanguage(){
  try {return localStorage.getItem("restaurant-language") || "th"} catch {return "th"}
}
export default function Languages({path}:{path:string}){
  const [language,setLanguage]=useState("th");
  useEffect(()=>{try{setLanguage(localStorage.getItem("restaurant-language")?readLanguage():path==="/en"||path==="/zh"?path.slice(1):"th")}catch{}},[path]);
  return <div translate="no" role="group" aria-label="Language" className="flex items-center rounded-full border border-accent/50 text-sm">
    {Object.entries({th:"ไทย",en:"EN",zh:"中文"}).map(([code,label])=>
      <button type="button" key={code} lang={code} aria-pressed={language===code}
        className={"rounded-full px-2 py-2 whitespace-nowrap "+(language===code?"bg-accent text-wood-dark":"text-cream hover:underline")}
        onClick={()=>{
          try{localStorage.setItem("restaurant-language",code)}catch{}
          setLanguage(code);
          window.dispatchEvent(new CustomEvent("restaurant-language",{detail:code}));
        }}>{label}</button>)}
  </div>
}
