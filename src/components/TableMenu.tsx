"use client";
import Image from "next/image";
import Link from "next/link";
import {useState} from "react";
import {ArrowRight,ChevronRight} from "lucide-react";
import {menuDescription,menuPrice} from "@/lib/menu-display";
import type {MenuItem} from "@/lib/data";

export default function TableMenu({items,menuHref}:{items:MenuItem[];menuHref:string}) {
  const [index,select]=useState(0);
  const dish=items[index] ?? items[0];
  if(!dish)return null;
  return <section className="table-menu chapter">
    <div className="table-menu-index">
      <p className="table-kicker">จากครัวลำลำลับแล</p>
      <h2>กับข้าวบ้านเรา</h2>
      <div>{items.map((item,i)=>
        <button key={item.id} type="button" aria-expanded={dish.id===item.id} aria-controls="chosen-dish" onClick={()=>select(i)}>
          <span>{item.name}</span><b>{item.available ? menuPrice(item.price) : "หมดชั่วคราว"}</b><ChevronRight size={17}/>
        </button>
      )}</div>
      <Link className="table-arrow" href={menuHref}>ดูเมนูอาหารทั้งหมด <ArrowRight size={18}/></Link>
    </div>
    <figure id="chosen-dish" aria-live="polite" aria-atomic="true">
      <div>{dish.image_url && <Image src={dish.image_url} alt={dish.name} fill sizes="(max-width:760px) 95vw, 45vw" unoptimized={!dish.image_url.startsWith("/")} />}</div>
      <figcaption key={dish.id}><strong>{dish.name}</strong><p>{menuDescription(dish.description || "")}</p></figcaption>
    </figure>
  </section>;
}
