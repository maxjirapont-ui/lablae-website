import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";
import BookPortraits from "./BookPortraits";
import { menuDescription, menuPrice } from "@/lib/menu-display";
import { SHOP_PRODUCT, SHOP_PROMOTION } from "@/lib/shop";
import { shopIsPublic } from "@/lib/shop-orders";
import type { MenuItem } from "@/lib/data";
import "./family-book.css";

type Story = { photos?: { url: string }[] };
type BookProps = {
  reviewsUrl?: string;
  menu?: React.ReactNode;
  cover: string;
  stories?: Record<string, Story>;
  portrait?: string;
  cook?: string;
  house?: MenuItem;
  intro: boolean;
  hours: string;
  title: string;
  subtitle: string;
  menuHref: string;
  aboutHref: string;
};

// Only reference photographs still present in the site's curated albums.
function albumPhoto(story: Story | undefined, filename: string) {
  return story?.photos?.find(p => p.url?.endsWith("/" + filename))?.url;
}

function Delivery() {
  const {quantity, priceBaht, freeShippingMinPacks} = SHOP_PROMOTION;
  return <section className="book-delivery" aria-labelledby="delivery-title">
    <Image src={SHOP_PRODUCT.image} alt={SHOP_PRODUCT.imageAlt} width={1122} height={1402}
      loading="lazy" sizes="(max-width: 600px) 35vw, 240px" />
    <div>
      <h2 id="delivery-title">{SHOP_PRODUCT.name}</h2>
      <p>แพ็กละ 500 กรัม · ปรุงสุก · ซีลสูญญากาศ</p>
      <p className="delivery-price"><strong>{`${quantity} แพ็ก`}</strong> <strong>{`${priceBaht} บาท`}</strong>
        {quantity >= freeShippingMinPacks && <span>ส่งฟรี</span>}
      </p>
      <Link href="/shop" prefetch={false}>สั่งไส้อั่วส่งถึงบ้าน <ArrowRight size={17} aria-hidden/></Link>
    </div>
  </section>;
}

function SetContents({description}: {description: string}) {
  const text = menuDescription(description).trim();
  // The menu also accepts free-form notes. Only lay out a comma-separated dish list.
  const dishes = text
    .replace(/^กับข้าวบ้านครบในสำรับเดียว แบบที่บ้านเรากินกันมา:\s*/, "")
    .replace(/\s*· มาสองคน ชุดนี้ชุดเดียวพอ$/, "")
    .split(",").map(name => name.trim());
  if (dishes.length < 3 || dishes.some(name => !name || name.length > 30 || /[:·\n]/.test(name))) {
    return <p>{text}</p>;
  }
  return <ul>{dishes.map((dish, index) => <li key={index}>{dish}</li>)}</ul>;
}

function Print({src, alt, sizes, shape="wide"}: {
  src: string; alt: string; sizes: string; shape?: "wide" | "tall";
}) {
  const [width,height] = shape === "wide" ? [1600,1067] : [1067,1600];
  return <Image src={src} width={width} height={height} alt={alt} sizes={sizes}
    unoptimized={!src.startsWith("/") || src.startsWith("//")} loading="lazy" fetchPriority="low"/>;
}

export default function FamilyBook({reviewsUrl, menu, cover, stories, portrait, cook, house, intro, hours, title, subtitle, menuHref, aboutHref}: BookProps) {
  const room = albumPhoto(stories?.wood, "1788591739608_i63q00.jpg");
  // Use the home photograph only for the original menu image. A new upload wins.
  const useHomePhoto = house?.image_url === "/images/menu/khantoke_100years.jpg";
  const price = house && (house.available ? menuPrice(house.price) : "หมดชั่วคราว");
  const cooks = <><span>ป้าชุมกับป้าชิด ลูกสาวของตากับยาย</span> <span>ทำกับข้าวที่นี่ พริกแกงก็ตำเองทุกวัน</span></>;

  return <article className="family-book">
    <header className="title-page">
      <figure className="cover-house">
        <Image src={cover} alt="บ้าน 100 ปี ลำลำลับแล" width={1600} height={1067}
          sizes="(max-aspect-ratio: 3/4) 140svh, 100vw"
          unoptimized={!cover.startsWith("/") || cover.startsWith("//")}
          loading="eager" fetchPriority="high"/>
      </figure>
      <div className="cover-type">
        <p className="cover-visit"><span>ลับแล อุตรดิตถ์</span><span id="home-opening-hours">{hours}</span></p>
        <h1>{title}</h1>
        <p className="imprint">{subtitle === "กับข้าวของตาเงินยายจัน ใต้ถุนเรือนไม้ไร้ตะปู"
          ? <><span>กับข้าวของตาเงินยายจัน</span> <span>ใต้ถุนเรือนไม้ไร้ตะปู</span></>
          : subtitle}</p>
        <div className="cover-links">
          {house?.image_url && <a href="#khantoke">ดูขันโตก <ArrowDown size={17} aria-hidden/></a>}
          <Link className="cover-menu" prefetch={false} href={menuHref}>ดูเมนูและราคา <ArrowRight size={17} aria-hidden/></Link>
          <a className="cover-book" href="#booking">จองโต๊ะ <ArrowRight size={16} aria-hidden/></a>
        </div>
      </div>
    </header>

    {house?.image_url && <section id="khantoke" className={useHomePhoto ? "book-set book-set-feature" : "book-set"} aria-labelledby="set-title">
      <header className="set-heading">
        <h2 id="set-title">{house.name}</h2>
        <p className="set-cost"><b>{price}</b><span className="set-serving">สำหรับ 2 คน</span></p>
        {house.description && <a href="#set-contents">ดูของในชุด <ArrowDown size={16} aria-hidden/></a>}
      </header>
      <Image src={useHomePhoto ? "/images/table/khantoke-hang-le.webp" : house.image_url}
        width={useHomePhoto ? 1296 : 2033} height={useHomePhoto ? 1728 : 2125} alt={house.name}
        sizes={useHomePhoto
          ? "(max-width: 540px) 100vw, (max-width: 800px) 540px, (max-width: 1350px) 48vw, 648px"
          : "(max-width: 555px) 90vw, (max-width: 800px) 500px, (max-width: 1380px) 39vw, 540px"}
        unoptimized={!house.image_url.startsWith("/") || house.image_url.startsWith("//")}
        loading="lazy"/>
      <div id="set-contents">
        {house.description && <SetContents description={house.description}/>}
        <div className="set-actions">
          <a href="#booking">จองโต๊ะ</a>
          <Link prefetch={false} href="/visit/khantoke-for-two">ดูรายละเอียดขันโตก <ArrowRight size={16} aria-hidden/></Link>
        </div>
      </div>
    </section>}

    {intro && <section className="book-memory" id="family">
      <div className="book-prose">
        <h2 id="local-restaurant-title">ครัวของป้าชุมกับป้าชิด</h2>
        <p className="family-intro">{cooks}</p>
        <p>ตอนเด็ก ๆ ตากับยายทำกับข้าวให้พวกเรากินแทบทุกวัน <span>พอตากับยายไม่อยู่ บ้านก็เงียบลง</span></p>
        <p>พวกเราเลยช่วยกันซ่อมบ้าน แล้วเปิดใต้ถุน<span>เป็นร้านอาหาร</span> <span>ป้าทั้งสองยังทำกับข้าว</span>แบบที่ตากับยายเคยทำให้พวกเรากิน</p>
        <Link prefetch={false} href={aboutHref}>อ่านเรื่องครอบครัวเรา <ArrowRight aria-hidden size={16}/></Link>
      </div>
      {(portrait || cook) && <figure className="family-portraits">
        <BookPortraits enlarged={<>
          {portrait && <Print src={portrait} alt="คนทำครัวบ้าน 100 ปี" sizes="(max-width:800px) 94vw, 64vw"/>}
          {cook && <Print src={cook} alt="เตรียมกับข้าวในครัว" shape="tall" sizes="(max-width:800px) 94vw, 30vw"/>}
        </>}>
          {portrait && <Print src={portrait} alt="คนทำครัวบ้าน 100 ปี" sizes="(max-width:800px) 62vw, (max-width:1440px) 37vw, 540px"/>}
          {cook && <Print src={cook} alt="เตรียมกับข้าวในครัว" shape="tall" sizes="(max-width:800px) 28vw, (max-width:1440px) 17vw, 245px"/>}
        </BookPortraits>
        <figcaption>ป้าชุมกับป้าชิด</figcaption>
      </figure>}
    </section>}

    {menu}
    {shopIsPublic() && <Delivery/>}

    {reviewsUrl && <section className="guestbook chapter" aria-label="ลูกค้าที่แวะมากินข้าว">
      {room && <figure>
        <Print src={room} alt="โต๊ะอาหารใต้ถุนบ้าน" sizes="(max-width:800px) 90vw, (max-width:1440px) 43vw, 610px"/>
        <figcaption>โต๊ะอาหารใต้ถุนบ้าน</figcaption>
      </figure>}
      <figure className="guest-note">
        {/* Quoted from the restaurant's Google Business Profile notification. */}
        <blockquote>“น้ำพริกหนุ่มอร่อยจริงค่ะ”</blockquote>
        <figcaption><span translate="no">จินต์จุฑา</span> · <span>จากรีวิวบน Google Maps</span></figcaption>
        <a href={reviewsUrl} target="_blank" rel="noopener noreferrer">อ่านรีวิวบน Google Maps <ArrowRight size={16} aria-hidden/></a>
      </figure>
    </section>}
  </article>;
}
