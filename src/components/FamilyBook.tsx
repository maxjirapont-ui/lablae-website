import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";
import BookPortraits from "./BookPortraits";
import HouseDrawing from "./HouseDrawing";
import { menuDescription, menuPrice } from "@/lib/menu-display";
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

export default function FamilyBook({reviewsUrl, menu, cover, stories, portrait, cook, house, intro, hours, phone, menuHref, aboutHref}: BookProps) {
  const room = albumPhoto(stories?.wood, "1788591739608_i63q00.jpg");
  const price = house && (house.available ? menuPrice(house.price) : "หมดชั่วคราว");
  const phoneLink = "tel:" + phone.replace(/[^0-9+]/g, "");
  const cooks = <><span>ป้าชุมกับป้าชิด ลูกสาวของตากับยาย</span> <span>ทำกับข้าวที่นี่ พริกแกงก็ตำเองทุกวัน</span></>;

  return <article className="family-book">
    <header className="title-page">
      <div className="cover-type">
        <HouseDrawing/>
        <h1><span>บ้านของตาเงิน</span><span>กับยายจัน</span></h1>
        <p className="imprint"><span>อาหารล้านนาผสมสุโขทัย</span> <span>ใต้ถุนบ้านไม้ร้อยปี</span></p>
        {intro && <p className="cover-intro">{cooks}</p>}
        <Link className="cover-menu" prefetch={false} href={menuHref}>ดูเมนูและราคา <ArrowRight size={17} aria-hidden/></Link>
        <div className="book-visit">
          <div>
            <span id="home-opening-hours">{hours}</span>
            <span className="cover-address">หลังวัดป่ายาง ลับแล อุตรดิตถ์</span>
            <span className="cover-town">ลับแล อุตรดิตถ์</span>
          </div>
          <a href={phoneLink}>{phone}</a>
          <Link href="/directions" prefetch={false}>แผนที่และที่จอดรถ</Link>
        </div>
      </div>

      <figure className="cover-house">
        <Image src={cover} alt="บ้าน 100 ปี ลำลำลับแล" width={1600} height={1067}
          sizes="(max-width: 510px) 90vw, (max-width: 800px) 460px, (max-width: 1460px) 49vw, 710px"
          unoptimized={!cover.startsWith("/") || cover.startsWith("//")}
          loading="eager" fetchPriority="high"/>
      </figure>
    </header>

    {house?.image_url && <section id="khantoke" className="book-set" aria-labelledby="set-title">
      <header className="set-heading">
        <h2 id="set-title">{house.name}</h2>
        <p className="set-cost"><b>{price}</b><span className="set-serving">สำหรับ 2 คน</span></p>
        {house.description && <a href="#set-contents">ดูของในชุด <ArrowDown size={16} aria-hidden/></a>}
      </header>
      <Image src={house.image_url} width={2033} height={2125} alt={house.name}
        sizes="(max-width: 510px) 90vw, (max-width: 800px) 460px, (max-width: 1440px) 40vw, 540px"
        unoptimized={!house.image_url.startsWith("/") || house.image_url.startsWith("//")}
        loading="lazy"/>
      <div id="set-contents">
        {house.description && <SetContents description={house.description}/>}
        <Link prefetch={false} href="/visit/khantoke-for-two">ดูรายละเอียดขันโตก <ArrowRight size={16} aria-hidden/></Link>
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
