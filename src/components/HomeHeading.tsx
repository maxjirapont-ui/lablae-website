"use client";
import {useLanguage, type Language} from "./Languages";
import {menuTranslations} from "@/lib/menu-translations";
import {menuPrice} from "@/lib/menu-display";

type SetInfo = {price:number; available:number; description:string};

// Only shorten the familiar introduction when the full recipe still matches.
export default function HomeHeading({entry, dish, fallback, subtitle}:{
  entry: Language; dish?: SetInfo; fallback: string; subtitle: string
}) {
  const language = useLanguage(entry);
  if (!dish) return <><h1>{fallback}</h1><p className="intro-line">{subtitle}</p></>;
  const line = {
    th: ["ขันโตก", "บ้าน 100 ปี", "สำหรับ 2 คน", "หมดชั่วคราว","ลับแล · อุตรดิตถ์","สอบถามราคาจากร้าน"],
    en: ["House khantoke", "for two", "Price per set", "Sold out","Laplae · Uttaradit","Ask for today's price"],
    zh: ["百年木屋", "双人圆盘套餐", "每套", "暂时售罄","拉普莱 · 程逸府","请向餐厅询价"],
  }[language];
  const [, source, en, zh] = menuTranslations[12];
  const known = dish.description.trim() === source;
  const summary = {
    th: "กับข้าวของตาเงินยายจัน ทั้งแกงฮังเล ไส้อั่ว ลาบหมู สามชั้นทอด น้ำพริกอ่อง น้ำพริกหนุ่ม ผัก แคบหมู และข้าวเหนียว 2 ที่",
    en: en.replace(/^For two\. /,""), zh: zh.replace(/^双人份。/,"")
  }[language];
  const amount = dish.price.toLocaleString("en-US");
  const price = {th: menuPrice(dish.price), en: "฿" + amount, zh: amount + " 泰铢"}[language];
  return <>
    <div translate="no" className="rubric"><span/>{line[4]}</div>
    <h1 translate="no">{line[0]}{" "}<em>{line[1]}</em></h1>
    <div translate="no" className="offer"><strong>{!dish.available ? line[3] : dish.price > 0 ? price : line[5]}</strong><span>{line[2]}</span></div>
    <p className="intro-line" translate={known ? "no" : "yes"}>{known ? summary : dish.description || subtitle}</p>
  </>;
}
