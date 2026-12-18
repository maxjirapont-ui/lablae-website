"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight, ArrowDown, MapPin, Phone } from "lucide-react";
import { useLanguage } from "./Languages";

const copy = {
  th: {
    name:"ลำลำลับแล", place:"ลับแล  ·  อุตรดิตถ์", food:"อาหารล้านนาผสมสุโขทัย ใต้ถุนบ้านไม้ร้อยปี",
    views:["หน้าบ้าน","โต๊ะใต้ถุนบ้าน","สำรับขันโตก"], previous:"ภาพก่อนหน้า", next:"ภาพถัดไป",
    menu:"ดูเมนูอาหาร", book:"จองโต๊ะ", map:"แผนที่และที่จอดรถ", more:"เลื่อนลงดูสำรับ"
  },
  en: {
    name:"Lum Lum Laplae", place:"Laplae  ·  Uttaradit", food:"Lanna and Sukhothai cooking in our century-old wooden house",
    views:["Our house","Under the house","Khantoke for two"], previous:"Previous photo", next:"Next photo",
    menu:"View menu", book:"Book a table", map:"Directions & parking", more:"Explore our food"
  },
  zh: {
    name:"Lum Lum Laplae", place:"拉普莱  ·  程逸府", food:"在百年木屋楼下，品尝兰纳与素可泰的家常菜",
    views:["木屋正面","木屋楼下","双人圆盘套餐"], previous:"上一张", next:"下一张",
    menu:"查看菜单", book:"预订餐位", map:"路线与停车", more:"往下看菜单"
  }
};

const assets = "/images/homeplace/";

// Use pre-encoded files so neither the server nor the browser needs to
// process both orientations. Only mount the additional scenes on demand.
export function HousePhoto({ scene, alt, lead=false, mealImage }: {
  scene: "home" | "room" | "meal"; alt: string; lead?: boolean; mealImage?: string;
}) {
  if (scene === "meal") {
    if (!mealImage) return null;
    return <picture>
      <Image src={mealImage} alt={alt} width={2033} height={2125}
        sizes={lead ? "(max-width:760px) 100vw, 52vw" : "(max-width:760px) 89vw, (max-width:1250px) 43vw, 520px"}
        unoptimized={!mealImage.startsWith("/") || mealImage.startsWith("//")}
        loading={lead ? "eager" : "lazy"} fetchPriority={lead ? "high" : "low"}/>
    </picture>;
  }
  const home = scene === "home";
  const widths = home ? [1280,1920] : [680,1280];
  const fallback = home ? "/images/visit/house.jpg" : "/images/table/seating.webp";
  return <picture>
    {home && <source type="image/avif" media="(max-width: 760px) and (orientation: portrait)"
      srcSet={assets+"entry-480.avif 480w, "+assets+"entry-856.avif 856w"} sizes="100vw" />}
    <source type="image/avif" srcSet={widths.map(w=>assets+scene+"-"+w+".avif "+w+"w").join(", ")}
      sizes={lead ? "100vw" : "(max-width:760px) 62vw, 33vw"}/>
    <img src={fallback} alt={alt} width="1280" height="853" loading={lead?"eager":"lazy"}
      fetchPriority={lead?"high":"low"} decoding="async"/>
  </picture>;
}

// Keep the album's space reserved, including on deep links to the menu.
export function FamilyAlbum({children}:{children:ReactNode}) {
  const node=useRef<HTMLDivElement>(null);
  const [visible, reveal]=useState(false);
  useEffect(()=>{
    if(!node.current)return;
    if(!("IntersectionObserver" in window)) {
      const handle=requestAnimationFrame(()=>reveal(true));
      return ()=>cancelAnimationFrame(handle);
    }
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting)){
        observer.disconnect();
        reveal(true);
      }
    }, {rootMargin:"300px 0px"});
    observer.observe(node.current);
    return ()=>observer.disconnect();
  },[]);
  return <div ref={node} className="family-album">
    {visible ? children : <noscript>{children}</noscript>}
  </div>;
}

type Props = {
  hours:string; phone:string; menuHref:string; bookingHref:string; mealImage?:string;
};

export default function HouseEntrance({hours,phone,menuHref,bookingHref,mealImage}:Props) {
  const t=copy[useLanguage()];
  const [index,setIndex]=useState(0);
  const start=useRef<[number,number] | null>(null);
  const count=mealImage ? 3 : 2;
  const scene=(["home","room","meal"] as const)[index];
  const move=(by:number)=>setIndex(i=>(i+by+count)%count);
  return <>
    <section className="veranda" data-scene={scene} translate="no" aria-label={t.name}
      onKeyDown={e=>{
        if (e.key==="ArrowLeft" || e.key==="ArrowRight") {
          e.preventDefault();
          move(e.key==="ArrowRight" ? 1 : -1);
        }
      }}
      onTouchStart={e=>{start.current=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null}}
      onTouchCancel={()=>{start.current=null}}
      onTouchEnd={e=>{
        if(!start.current)return;
        const dx=e.changedTouches[0].clientX-start.current[0];
        const dy=e.changedTouches[0].clientY-start.current[1];
        start.current=null;
        if(Math.abs(dx)>52 && Math.abs(dx)>1.5*Math.abs(dy))move(dx>0?-1:1);
      }}>
      <HousePhoto scene={scene} alt={t.views[index]} mealImage={mealImage} lead/>
      <div className="veranda-title">
        <p>{t.place}</p>
        <h1>{t.name}</h1>
        <p>{t.food}</p>
        <div>
          <Link prefetch={false} href={menuHref}>{t.menu}</Link>
          <Link prefetch={false} href={bookingHref}>{t.book}</Link>
        </div>
      </div>
      <div className="veranda-turn">
        <span aria-live="polite" aria-atomic="true">{t.views[index]} <i>0{index+1} / 0{count}</i></span>
        <button type="button" onClick={()=>move(-1)} aria-label={t.previous}><ArrowLeft/></button>
        <button type="button" onClick={()=>move(1)} aria-label={t.next}><ArrowRight/></button>
      </div>
      {mealImage && <a href="#khantoke" aria-label={t.more}><ArrowDown size={22}/></a>}
      <svg viewBox="0 0 1500 20" preserveAspectRatio="none" aria-hidden>
        <path fill="var(--paper)" d="M0 11L37 9 64 10 103 8 125 9 173 6 208 8 277 6 280 7 335 6 400 8 441 7 468 9 569 8 593 7 616 9 677 11 692 10 797 14 839 12 853 13 933 10 1060 8 1081 9 1106 7 1201 6 1232 7 1297 5 1322 7 1394 7 1430 9 1478 8 1500 9V20H0Z"/>
      </svg>
    </section>
    <div className="visiting">
      <p id="home-opening-hours">{hours}</p>
      <a href={"tel:"+phone.replace(/[^0-9+]/g,"")}><Phone/>{phone}</a>
      <Link prefetch={false} translate="no" href="/directions"><MapPin/>{t.map}</Link>
    </div>
  </>;
}
