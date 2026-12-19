"use client";
import {useEffect} from "react";
import {useLanguage} from "./Languages";
import {phrases} from "@/lib/restaurant-labels";

const originals=new WeakMap<Node,{source:string;shown:string}>();
export default function Localize(){
 const language = useLanguage();
 useEffect(()=>{
  let active=true,version=0;
  const observer=new MutationObserver(records=>{
    for(const r of records){
      if(r.type==="childList")r.addedNodes.forEach(scan);
      else scan(r.target);
    }
  });
  let dict:Record<string,string>={},lang="th";
  function apply(n:Text|Attr){
    const value=n.nodeValue||"";
    const prev=originals.get(n);
    const source=prev?.shown===value?prev.source:value;
    if(!/[ก-๛]/.test(source))return;
    const key=source.trim().replace(/\s+/g," ");
    const packs = /^(\d+) แพ็ก$/.exec(key);
    const guests = /^(\d+) คน$/.exec(key);
    const offer = /^เพิ่มอีก (\d+) แพ็ก จ่ายเพิ่ม ([\d,]+) บาท ส่งฟรี$/.exec(key);
    const shipping = /^รวมค่าส่งแช่แข็ง ([\d,]+) บาทแล้ว$/.exec(key);
    const items = /^(\d+) รายการ$/.exec(key);
    const count = packs || guests;
    const unit = packs ? "pack" : "guest";
    // Keep the full dish description in the list and a shorter name in the category picker and heading.
    const category = lang === "en" && key === "ข้าวพันผัก" && n.parentElement?.closest(".menu-tools option, .menu-section h3");
    const dynamic = lang === "en" && key === "เมนูแนะนำ" && n.parentElement?.closest(".menu-tools option") ? "Our picks"
      : category ? "Khao phan phak · rice rolls"
      : items ? items[1] + (lang === "zh" ? " 项" : items[1] === "1" ? " item" : " items")
      : count ? count[1] + (lang === "zh" ? (packs ? "包" : "人") : " " + unit + (count[1] === "1" ? "" : "s"))
      : offer ? (lang === "zh" ? `加购 ${offer[1]} 包，只需多付 ${offer[2]} 泰铢即可包邮`
        : `Add ${offer[1]} ${offer[1] === "1" ? "pack" : "packs"} for ฿${offer[2]} more and get free delivery.`)
      : shipping ? (lang === "zh" ? "已含冷冻运费 " + shipping[1] + " 泰铢" : "Includes ฿" + shipping[1] + " frozen delivery")
      : undefined;
    const translated=dynamic??dict[key]??key.replace(/(\d[\d,.]*)\s*(บาท|คน|นาที|น\.)/g,(_,num,unit)=>num+" "+(dict[unit]??unit));
    const shown=lang==="th"?source:source.replace(source.trim(),()=>translated);
    originals.set(n,{source,shown});
    if(value!==shown)n.nodeValue=shown;
  }
  function scan(n:Node){
    const el=n instanceof Element?n:n.parentElement;
    if(!el||el.closest('script,style,[translate="no"],[contenteditable]'))return;
    if(n instanceof Text){if(!el.closest("textarea"))apply(n);return}
    for(const attr of ["title","placeholder","aria-label","alt"]){
      const a=el.getAttributeNode(attr);if(a)apply(a);
    }
    n.childNodes.forEach(scan);
  }
  async function change(code:string){
    const v=++version;
    const data=code==="en"?(await import("@/lib/en.json")).default:code==="zh"?(await import("@/lib/zh-CN.json")).default:{};
    if(!active||version!==v)return;
    lang=code;dict={...data};
    if(code!=="th")for(const [key,pair] of Object.entries(phrases))dict[key]=pair[code==="en"?0:1];
    document.documentElement.lang=code==="zh"?"zh-Hans":code;
    observer.disconnect();
    scan(document.body);
    observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:["title","placeholder","aria-label","alt"]});
  }
  void change(language);
  return ()=>{active=false;observer.disconnect()};
 },[language]);
 return null;
}
