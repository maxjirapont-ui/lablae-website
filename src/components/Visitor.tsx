import Image from "next/image";
import Link from "next/link";
import Languages from "./Languages";
import {getMenuItems,getSetting} from "@/lib/data";
import {dishNames} from "@/lib/dishNames";

export default async function Visitor({zh=false}:{zh?:boolean}) {
 const t=(en:string,cn:string)=>zh?cn:en;
 const [items,hero,phone,map,hours]=await Promise.all([getMenuItems(),getSetting("home_hero_image"),getSetting("phone"),getSetting("google_maps_url"),getSetting("hours")]);
 const number=(phone||"095-628-3125").replace(/[^0-9+]/g,"").replace(/^0/,"+66");
 const button="rounded-full bg-accent px-4 py-3 text-sm font-semibold text-wood-dark";
 const featured=items.filter(i=>i.name.includes("โตก")||i.is_recommended);
 return <div className="mx-auto max-w-5xl px-4 pb-12 text-cream">
 <header className="flex items-center justify-between py-4"><span lang="th" className="font-thai text-accent">บ้าน 100 ปี ลำลำลับแล</span><Languages path={zh?"/zh":"/en"}/></header>
 <section className="relative isolate overflow-hidden rounded-3xl bg-wood-card px-6 py-12 sm:p-14">
 {hero && <Image alt="" src={hero} fill sizes="(max-width:1024px) 100vw, 1024px" unoptimized={!hero.startsWith("/")||hero.startsWith("//")} loading="eager" fetchPriority="high" className="-z-10 object-cover opacity-30"/>}
 <p>Laplae · Uttaradit · Thailand</p>
 <h1 className="my-4 text-3xl font-bold sm:text-5xl">{t("Lum Lum Laplae","百年木屋餐厅 · Lum Lum Laplae")}</h1>
 <p className="max-w-xl leading-7">{t("Join us beneath our family’s century-old wooden house for the food of Laplae. Our recipes bring together the flavours of Lanna and Sukhothai. We make our own curry pastes.","在我们家的百年木屋下，品尝融合兰纳与素可泰风味的拉普莱家常菜。咖喱酱由家人亲手制作。")}</p>
 <div className="mt-6 flex flex-wrap gap-3"><a className={button} href="#menu">{t("Menu & prices","菜单与价格")}</a><a className="rounded-full border px-4 py-3 text-sm" href="#visit">{t("Directions & reservations","路线与订位")}</a></div>
 </section>
 <section id="visit" className="py-6 leading-7">
 <h2 className="text-xl font-bold">{(hours||"เปิดทุกวัน 10.00 - 20.00 น.").replace("เปิดทุกวัน",t("Open daily","每日营业")).replace(/(\d{2})\.(\d{2})/g,"$1:$2").replace("น.","")}</h2>
 <p>{t("Si Phanom Mat, Laplae, Uttaradit. Call to reserve a table or use the Thai form. Staff will call back to confirm online requests.","位于程逸府拉普莱县 Si Phanom Mat。可致电订位，也可填写泰文表格，提交后店员会回电确认。")}</p>
 <div className="mt-4 flex flex-wrap items-center gap-4"><a className={button} href={map||"https://maps.app.goo.gl/8xsKvMFqaAMfE3K87"}>Google Maps ↗</a><a className="underline" href={"tel:"+number}>{t("Call","电话")} {number}</a><Link className="underline" href="/#booking">{t("Booking form (Thai)","订位表格（泰文）")}</Link></div>
 </section>
 <section id="menu" className="border-t border-accent/30 pt-6">
 <h2 className="text-2xl font-bold">{t("Menu · Thai baht","菜单 · 泰铢")}</h2>
 <p className="my-4">{t("Show the Thai name to order. Please check ingredients and spice levels with staff before ordering, especially if you have allergies.","点餐时可向店员出示泰文菜名。如有食物过敏，请在点餐前向店员确认食材和辣度。")}</p>
 {[featured,items.filter(i=>!featured.includes(i))].map((group,k)=><div key={k}>
 <h3 className="my-5 text-xl text-accent">{k?t("More dishes & drinks","其他菜品与饮料"):t("Sharing sets & favourites","套餐与推荐菜")}</h3>
 <div className="grid gap-3 sm:grid-cols-2">{group.map(i=><article key={i.id} className="flex items-center gap-3 rounded-2xl bg-wood-card p-3">
 {i.image_url && <Image src={i.image_url} alt="" width={88} height={88} className="size-20 shrink-0 rounded-xl object-cover" unoptimized={!i.image_url.startsWith("/")||i.image_url.startsWith("//")}/>}
 <div><h4 className="font-semibold">{dishNames[i.name.trim()]?.[zh?1:0]||t("Ask staff for details","请向店员咨询")}</h4><p lang="th" className="font-thai text-sm">{i.name}</p>
 <p className="text-accent">{i.available===0?t("Sold out","售罄"):i.price>0?"฿"+i.price:t("Ask for price","请询价")}</p></div></article>)}</div></div>)}
 </section></div>
}
