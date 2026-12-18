import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { menuPrice } from "@/lib/menu-display";
import type { MenuItem } from "@/lib/data";
import "./family-book.css";

type Story = { photos?: { url: string }[] };
type BookProps = {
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

export default function FamilyBook({cover, stories, portrait, cook, house, intro, hours, phone, menuHref, aboutHref}: BookProps) {
  const room = albumPhoto(stories?.wood, "1788591739608_i63q00.jpg");
  const phoneLink = "tel:" + phone.replace(/[^0-9+]/g, "");
  return <article className="family-book">
    <header className="title-page">
      <div className="running-head">
        <span>ลับแล · อุตรดิตถ์</span>
        <span className="imprint">บันทึกจากบ้าน 100 ปี</span>
        {house?.image_url && <a href="#khantoke">ดูขันโตก <ArrowUpRight aria-hidden size={16}/></a>}
        <a href="#booking">จองโต๊ะ <ArrowUpRight aria-hidden size={16}/></a>
      </div>
      <h1>บ้านของตาเงินกับยายจัน</h1>
      <p>อาหารล้านนาผสมสุโขทัย ใต้ถุนบ้านไม้ร้อยปี</p>
      <figure>
        <div className="frontispiece">
          <Image src={cover} alt="บ้าน 100 ปี ลำลำลับแล" fill
            sizes="(max-width: 760px) 100vw, (max-width: 1580px) 92vw, 1450px"
            unoptimized={!cover.startsWith("/") || cover.startsWith("//")}
            loading="eager" fetchPriority="high"/>
        </div>
        <figcaption><span>บ้านไม้ของครอบครัวเรา หลังวัดป่ายาง</span><i aria-hidden>๑</i></figcaption>
      </figure>
    </header>

    <nav className="book-visit" aria-label="ข้อมูลร้าน">
      <span id="home-opening-hours">{hours}</span>
      <Link prefetch={false} href={menuHref}>ดูเมนูอาหาร</Link>
      <Link prefetch={false} href="/directions">แผนที่และที่จอดรถ</Link>
      <a href={phoneLink}>{phone}</a>
    </nav>

    {intro && <section className="book-memory" id="family">
      <div className="book-prose">
        <p>ตอนเด็ก ๆ พวกเรากินข้าวที่ตาเงินกับยายจันทำแทบทุกวัน</p>
        <p>พอตากับยายไม่อยู่ บ้านก็เงียบลง พวกเราเลยช่วยกันซ่อมบ้าน แล้วเปิดใต้ถุนเป็นร้านอาหาร</p>
      </div>
      {(portrait || cook) && <figure>
        <div className="book-portraits">
          {portrait && <Print src={portrait} alt="คนทำครัวบ้าน 100 ปี" sizes="(max-width:700px) 92vw, (max-width:1440px) 61vw, 875px"/>}
          {cook && <Print src={cook} alt="เตรียมกับข้าวในครัว" shape="tall" sizes="(max-width:700px) 65vw, (max-width:1440px) 27vw, 390px"/>}
        </div>
        <figcaption><span>ป้าชุมกับป้าชิด</span><i aria-hidden>๒</i></figcaption>
      </figure>}
      <div className="book-byline">
        <h2 id="local-restaurant-title">ลูกสาวของตากับยาย</h2>
        <div>
          <p>ทุกวันนี้ป้าชุมกับป้าชิดเป็นคนทำกับข้าวให้พวกเรากิน ป้าทั้งสองยังตำพริกแกงเองทุกวัน</p>
          <Link prefetch={false} href={aboutHref}>อ่านเรื่องครอบครัวเรา</Link>
        </div>
      </div>
    </section>}

    {house?.image_url && <section className="book-meal" id="khantoke">
      <div className="meal-leaf">
        <h2>กินข้าวด้วยกันที่ใต้ถุนบ้าน</h2>
        <p>มากันสองคน สั่งขันโตกชุดเดียวก็พอครับ มีแกงฮังเล ไส้อั่ว สามชั้นทอด ลาบหมู แล้วก็ข้าวเหนียวไว้จิ้มกับน้ำพริกหนุ่มและน้ำพริกอ่อง</p>
        {room && <figure>
          <Print src={room} alt="โต๊ะอาหารใต้ถุนบ้าน" sizes="(max-width:700px) 84vw, (max-width:1440px) 37vw, 530px"/>
          <figcaption>โต๊ะอาหารใต้ถุนบ้าน</figcaption>
        </figure>}
      </div>
      <figure>
        <Link prefetch={false} href="/visit/khantoke-for-two">
          <Print src={house.image_url} shape="tray" alt={house.name} sizes="(max-width:700px) 90vw, (max-width:1440px) 43vw, 620px"/>
        </Link>
        <figcaption><span>{house.name}</span><i aria-hidden>๓</i></figcaption>
        <div className="book-price">
          <span>สำหรับ 2 คน</span>
          <strong>{house.available ? menuPrice(house.price) : "หมดชั่วคราว"}</strong>
          <Link prefetch={false} href="/visit/khantoke-for-two">ดูรายละเอียดขันโตก</Link>
        </div>
      </figure>
    </section>}
  </article>;
}
