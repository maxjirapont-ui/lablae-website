import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowDownRight, Clock3, MapPin, Phone } from "lucide-react";
import BookPortraits from "./BookPortraits";
import HouseDrawing from "./HouseDrawing";
import { menuPrice } from "@/lib/menu-display";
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
  phone: string;
  menuHref: string;
  aboutHref: string;
};

// Only reference photographs still present in the site's curated albums.
function albumPhoto(story: Story | undefined, filename: string) {
  return story?.photos?.find(p => p.url?.endsWith("/" + filename))?.url;
}

function Print({src, alt, sizes, shape="wide"}: {
  src: string; alt: string; sizes: string; shape?: "wide" | "tall" | "tray";
}) {
  const [width,height] = shape === "wide" ? [1600,1067] :
    shape === "tall" ? [1067,1600] : [2033,2125];
  return <Image src={src} width={width} height={height} alt={alt} sizes={sizes}
    unoptimized={!src.startsWith("/") || src.startsWith("//")} loading="lazy" fetchPriority="low"/>;
}

export default function FamilyBook({reviewsUrl, menu, cover, stories, portrait, cook, house, intro, hours, phone, menuHref, aboutHref}: BookProps) {
  const room = albumPhoto(stories?.wood, "1788591739608_i63q00.jpg");
  const price = house && (house.available ? menuPrice(house.price) : "หมดชั่วคราว");
  const phoneLink = "tel:" + phone.replace(/[^0-9+]/g, "");
  return <article className="family-book">
    <header className="title-page">
      <div className="cover-type">
        <div className="imprint"><HouseDrawing/><span>ลับแล · อุตรดิตถ์</span></div>
        <h1><span>บ้านของตาเงิน</span><span>กับยายจัน</span></h1>
        <p><span>อาหารล้านนาผสมสุโขทัย</span> <span>ใต้ถุนบ้านไม้ร้อยปี</span></p>
      </div>
      <figure className="cover-house">
        <Image className="frontispiece" src={cover} alt="บ้าน 100 ปี ลำลำลับแล"
          width={1600} height={1067} sizes="(max-width: 800px) 90vw, (max-width: 1440px) 54vw, 775px"
          unoptimized={!cover.startsWith("/") || cover.startsWith("//")}
          loading="eager" fetchPriority="high"/>
        <figcaption><i aria-hidden>๑</i><span>บ้านไม้ของครอบครัวเรา หลังวัดป่ายาง</span></figcaption>
      </figure>
      {house?.image_url && <a className="cover-set" href="#khantoke">
        <Image src={house.image_url} width={2033} height={2125} alt=""
          sizes="(max-width:480px) 30vw, (max-width: 800px) 136px, (max-width: 1440px) 11.5vw, 170px"
          unoptimized={!house.image_url.startsWith("/") || house.image_url.startsWith("//")}
          loading="eager"/>
        <div>
          <strong>{house.name}</strong>
          <div className="set-cost">
            <b>{price}</b>
            <span>สำหรับ 2 คน</span>
          </div>
          <span className="set-index">ดูของในชุด <ArrowDownRight size={16} aria-hidden/></span>
        </div>
      </a>}
    </header>

    <nav className="book-visit" aria-label="ข้อมูลร้าน">
      <span id="home-opening-hours"><Clock3 size={18} aria-hidden/>{hours}</span>
      <Link prefetch={false} href="/directions"><MapPin size={18} aria-hidden/>แผนที่และที่จอดรถ</Link>
      <a href={phoneLink}><Phone size={17} aria-hidden/>{phone}</a>
      <div className="cover-links">
        <Link prefetch={false} href={menuHref}>ดูเมนูและราคา <ArrowRight size={16} aria-hidden/></Link>
        <a href="#booking">จองโต๊ะ</a>
      </div>
    </nav>

    {menu}

    {house?.image_url && <section className="book-meal" id="khantoke">
      <div className="meal-leaf">
        <h2>{house.name}</h2>
        <p>น้ำพริกหนุ่ม น้ำพริกอ่อง ผักกับแคบหมู ลาบหมู ไส้อั่ว สามชั้นทอด แกงฮังเล และข้าวเหนียว 2 ที่</p>
        <div className="book-price">
          <span>สำหรับ 2 คน</span>
          <strong>{price}</strong>
          <Link prefetch={false} href="/visit/khantoke-for-two">ดูรายละเอียดขันโตก</Link>
        </div>
        {room && <figure>
          <Print src={room} alt="โต๊ะอาหารใต้ถุนบ้าน" sizes="(max-width:800px) 90vw, (max-width:1440px) 41vw, 590px"/>
          <figcaption><i aria-hidden><span className="wide-number">๒</span><span className="small-number">๓</span></i><span>โต๊ะอาหารใต้ถุนบ้าน</span></figcaption>
        </figure>}
      </div>
      <figure>
        <Link prefetch={false} href="/visit/khantoke-for-two">
          <Print src={house.image_url} shape="tray" alt={house.name} sizes="(max-width:800px) 90vw, (max-width:1440px) 44vw, 630px"/>
        </Link>
        <figcaption><i aria-hidden>{room ? <><span className="wide-number">๓</span><span className="small-number">๒</span></> : "๒"}</i><span>สำรับของบ้าน</span></figcaption>
      </figure>
    </section>}

    {reviewsUrl && <section className="guestbook chapter" aria-labelledby="guestbook-title">
      <h2 id="guestbook-title">ลูกค้าที่แวะมากินข้าว</h2>
      <p className="guestbook-credit">บางส่วนจากรีวิวบน Google Maps</p>
      <div>
        {/* Original Thai review text from the restaurant's Google Business Profile notifications. */}
        <figure><blockquote>“น้ำพริกหนุ่มอร่อยจริงค่ะ”</blockquote><figcaption translate="no">จินต์จุฑา</figcaption></figure>
        <figure><blockquote>“สั้นๆครับอร่อย+ราคาดี”</blockquote><figcaption translate="no">Kevin De Boi</figcaption></figure>
        <figure><blockquote>“พนักงาน บริการดีมาก”</blockquote><figcaption translate="no">Champ tpn</figcaption></figure>
      </div>
      <a href={reviewsUrl} target="_blank" rel="noopener noreferrer">อ่านรีวิวบน Google Maps <ArrowRight size={16} aria-hidden/></a>
    </section>}

    {intro && <section className="book-memory" id="family">
      <div className="book-byline">
        <div>
          <h2 id="local-restaurant-title">ลูกสาวของตากับยาย</h2>
          <Link prefetch={false} href={aboutHref}>อ่านเรื่องครอบครัวเรา <ArrowRight aria-hidden size={16}/></Link>
        </div>
        <div className="book-prose">
          <p>ตอนเด็ก ๆ พวกเรากินข้าวที่ตาเงินกับยายจันทำแทบทุกวัน</p>
          <p>พอตากับยายไม่อยู่ บ้านก็เงียบลง พวกเราเลยช่วยกันซ่อมบ้าน แล้วเปิดใต้ถุนเป็นร้านอาหาร</p>
          <p>ทุกวันนี้ป้าชุมกับป้าชิดเป็นคนทำกับข้าวให้พวกเรากิน ป้าทั้งสองยังตำพริกแกงเองทุกวัน</p>
        </div>
      </div>
      {(portrait || cook) && <figure>
        <BookPortraits enlarged={<>
          {portrait && <Print src={portrait} alt="คนทำครัวบ้าน 100 ปี" sizes="(max-width:800px) 94vw, 64vw"/>}
          {cook && <Print src={cook} alt="เตรียมกับข้าวในครัว" shape="tall" sizes="(max-width:800px) 94vw, 30vw"/>}
        </>}>
          {portrait && <Print src={portrait} alt="คนทำครัวบ้าน 100 ปี" sizes="(max-width:1440px) 62vw, 890px"/>}
          {cook && <Print src={cook} alt="เตรียมกับข้าวในครัว" shape="tall" sizes="(max-width:1440px) 28vw, 400px"/>}
        </BookPortraits>
        <figcaption><i aria-hidden>{house?.image_url ? (room ? "๔" : "๓") : "๒"}</i><span>ป้าชุมกับป้าชิด</span></figcaption>
      </figure>}
    </section>}

  </article>;
}
