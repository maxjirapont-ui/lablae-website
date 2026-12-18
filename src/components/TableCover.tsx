"use client";

import {useState, type TouchEvent, useRef} from "react";
import Image from "next/image";
import Link from "next/link";
import {ArrowLeft, ArrowRight, ArrowUpRight, MapPin, Clock3} from "lucide-react";
import {useLanguage} from "./Languages";
import HouseDrawing from "./HouseDrawing";
import {menuPrice} from "@/lib/menu-display";

type Props = {
  set?: {price:number; available:number};
  hours:string;
  menuHref:string;
  bookingHref:string;
  portrait?:string;
};

const copy = {
  th: {
    title:["มากินข้าว","บ้านเราครับ"],location:"ลับแล  ·  อุตรดิตถ์",
    intro:<>ใต้ถุนบ้านไม้ร้อยปี เราทำกับข้าวแบบที่<wbr/><span>ตาเงินกับยายจัน</span>เคยทำให้กิน</>, menu:"ดูเมนูอาหาร", book:"จองโต๊ะ",
    tray:"ขันโตกบ้าน 100 ปี", portion:"สำหรับ 2 คน", decor:"บ้านไม้ของครอบครัวเรา", room:"โต๊ะกินข้าวใต้ถุนบ้าน", people:"คนทำครัวบ้าน 100 ปี",
    previous:"ภาพก่อนหน้า",next:"ภาพถัดไป",photos:"ภาพจากบ้านเรา",sold:"หมดชั่วคราว",ask:"สอบถามราคา",
  },
  en: {
    title:["Come eat","with us"],location:"Laplae  ·  Uttaradit",
    intro:"Beneath our century-old wooden house, we cook the food Grandpa Ngern and Grandma Chan used to make for us.",menu:"See the menu",book:"Book a table",
    tray:"House khantoke",portion:"For two",decor:"Our family house",room:"Dining beneath the house",people:"In our family kitchen",
    previous:"Previous photo",next:"Next photo",photos:"Photos from the house",sold:"Sold out",ask:"Ask for price",
  },
  zh: {
    title:["来家里","吃顿饭吧"], location:"拉普莱  ·  程逸府",
    intro:"在百年木屋的楼下，我们做着小时候外公外婆常做给我们吃的家常菜。", menu:"查看菜单", book:"预订餐位",
    tray:"百年木屋圆盘套餐",portion:"双人份",decor:"我们家的木屋",room:"木屋楼下的餐桌",people:"家里的掌勺人",
    previous:"上一张",next:"下一张",photos:"家里的照片",sold:"暂时售罄",ask:"请询价",
  }
};

export default function TableCover({set,hours,menuHref,bookingHref,portrait}:Props) {
  const language=useLanguage();
  const t=copy[language];
  const [index,select]=useState(0);
  const start=useRef<[number,number] | null>(null);
  const slides=[
    ...(set ? [{src:"/images/table/table.webp",label:t.tray,link:"/visit/khantoke-for-two"}] : []),
    {src:"/images/table/house.webp",label:t.decor,link:"/about"},
    ...(portrait ? [{src:portrait,label:t.people,link:"#family"}] : []),
    {src:"/images/table/seating.webp",label:t.room,link:"#booking"},
  ];
  const current=index%slides.length;
  const slide=slides[current];
  function move(dir:number) { select(i=>(i+dir+slides.length)%slides.length); }
  function swipe(event:TouchEvent) {
    if(!start.current)return;
    const finger=event.changedTouches[0];
    const dx=finger.clientX-start.current[0],dy=finger.clientY-start.current[1];
    start.current=null;
    if(Math.abs(dx)>45 && Math.abs(dx)>Math.abs(dy)*1.5)move(dx>0?-1:1);
  }
  const amount=set && (!set.available ? t.sold : set.price <= 0 ? t.ask :
    language==="th" ? menuPrice(set.price) : language==="zh" ? set.price+" 泰铢" : "฿"+set.price);
  return <section className="table-cover">
    <div className="invitation" translate="no">
      <HouseDrawing/>
      <div className="invite-title">
        <p>{t.location}</p>
        <h1>{t.title[0]}{language==="en" ? " " : ""}<span>{t.title[1]}</span></h1>
      </div>
    </div>
    <div className="invite-info">
      <p translate="no">{t.intro}</p>
      <div className="table-actions">
        <Link translate="no" href={menuHref}>{t.menu}<ArrowRight size={20}/></Link>
        <Link translate="no" href={bookingHref}>{t.book}<ArrowUpRight size={17}/></Link>
      </div>
      <div className="today-info">
        <span id="home-opening-hours"><Clock3 size={17} aria-hidden/>{hours}</span>
        <Link href="/directions"><MapPin size={17} aria-hidden/>แผนที่และที่จอดรถ</Link>
      </div>
    </div>
    <figure translate="no" className="table-gallery" aria-label={t.photos} onKeyDown={e=>{
      if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();move(e.key==="ArrowRight"?1:-1);}
    }}>
      <div className="table-shot" onTouchStart={e=>{start.current=[e.touches[0].clientX,e.touches[0].clientY]}} onTouchEnd={swipe} onTouchCancel={()=>{start.current=null}}>
        {slides.map((s,i)=><Image unoptimized={!s.src.startsWith("/")} key={s.src} src={s.src} alt={s.label} fill
          sizes="(max-width: 760px) 100vw, 59vw" loading={i===0 ? "eager" : "lazy"}
          fetchPriority={i===0 ? "high":"low"} aria-hidden={current!==i}
          className={s.src===portrait ? "full-portrait" : s.label===t.decor ? "table-house" : ""}/>)}
      </div>
      <figcaption>
        <Link href={slide.link} aria-live="polite" aria-atomic="true">
          <strong>{slide.label}</strong>
          {set && !current && <span>{t.portion} · {amount}</span>}
        </Link>
        <div className="turn-photo">
          <span aria-hidden="true">0{current+1} / 0{slides.length}</span>
          <button type="button" aria-label={t.previous} onClick={()=>move(-1)}><ArrowLeft/></button>
          <button type="button" aria-label={t.next} onClick={()=>move(1)}><ArrowRight/></button>
        </div>
      </figcaption>
    </figure>
  </section>;
}
