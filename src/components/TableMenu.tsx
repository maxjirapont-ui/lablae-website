"use client";
import Image from "next/image";
import Link from "next/link";
import {useRef, useState, type CSSProperties} from "react";
import {ArrowRight,ChevronRight} from "lucide-react";
import {menuDescription,menuPrice} from "@/lib/menu-display";
import type {MenuItem} from "@/lib/data";

export default function TableMenu({items,menuHref,book=false}:{items:MenuItem[];menuHref:string;book?:boolean}) {
  const [index,select]=useState(0);
  const active = useRef<HTMLButtonElement>(null);
  const dish=items[index] ?? items[0];
  if(!dish)return null;
  const image = <figure key={dish.id} id="chosen-dish" aria-live="polite" aria-atomic="true">
      <div>{dish.image_url && <Image src={dish.image_url} alt={dish.name} fill sizes="(max-width:760px) 95vw, 45vw" unoptimized={!dish.image_url.startsWith("/")} />}</div>
      <figcaption><strong>{dish.name}</strong><p>{menuDescription(dish.description || "")}</p></figcaption>
    </figure>;
  const choose = (i:number) => {
    select(i);
    if(book && window.matchMedia("(max-width:800px)").matches) {
      requestAnimationFrame(() => {
        const row = active.current;
        if (!row) return;
        const top = row.getBoundingClientRect().top;
        if (top < 0 || top > window.innerHeight * .37) row.scrollIntoView({block:"start"});
      });
    }
  };
  return <section className="table-menu chapter" style={{"--dish-count":items.length} as CSSProperties}>
    <div className="table-menu-index">
      <p className="table-kicker">จากครัวลำลำลับแล</p>
      <h2>กับข้าวบ้านเรา</h2>
      <div>{items.map((item,i)=>
        <div key={item.id} className="dish-choice">
          <button ref={dish.id===item.id ? active : undefined} type="button" aria-expanded={dish.id===item.id} aria-controls="chosen-dish" onClick={()=>choose(i)}>
            <span>{item.name}</span><b>{item.available ? menuPrice(item.price) : "หมดชั่วคราว"}</b><ChevronRight size={17}/>
          </button>
          {book && dish.id===item.id && image}
        </div>
      )}</div>
      <Link className="table-arrow" href={book && menuHref === "/menu" ? "/menu?category=ทั้งหมด" : menuHref}>ดูเมนูอาหารทั้งหมด <ArrowRight size={18}/></Link>
    </div>
    {!book && image}
  </section>;
}
