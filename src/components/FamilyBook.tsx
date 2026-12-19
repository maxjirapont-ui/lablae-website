import {translator, type Language} from "@/lib/restaurant-labels";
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
  language: Language;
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

function Delivery({language}: {language: Language}) {
  const t = translator(language);
  const {quantity, priceBaht, freeShippingMinPacks} = SHOP_PROMOTION;
  return <section className="book-delivery" aria-labelledby="delivery-title">
    <Image src={SHOP_PRODUCT.image} alt={t(SHOP_PRODUCT.imageAlt)} width={1122} height={1402}
      loading="lazy" sizes="(max-width: 600px) 35vw, 240px" />
    <div>
      <h2 id="delivery-title">{t(SHOP_PRODUCT.name)}</h2>
      <p>{t("แพ็กละ 500 กรัม · ปรุงสุก · ซีลสูญญากาศ")}</p>
      <p className="delivery-price"><strong>{t(`${quantity} แพ็ก`)}</strong> <strong>{t(`${priceBaht} บาท`)}</strong>
        {quantity >= freeShippingMinPacks && <span>{t("ส่งฟรี")}</span>}
      </p>
      <Link href="/shop" prefetch={false}>{t("สั่งไส้อั่วส่งถึงบ้าน")} <ArrowRight size={17} aria-hidden/></Link>
    </div>
  </section>;
}

function SetContents({description, language}: {description: string; language: Language}) {
  const t = translator(language);
  const text = menuDescription(description).trim();
  // The menu also accepts free-form notes. Only lay out a comma-separated dish list.
  const dishes = text
    .replace(/^กับข้าวบ้านครบในสำรับเดียว แบบที่บ้านเรากินกันมา:\s*/, "")
    .replace(/\s*· มาสองคน ชุดนี้ชุดเดียวพอ$/, "")
    .split(",").map(name => name.trim());
  if (dishes.length < 3 || dishes.some(name => !name || name.length > 30 || /[:·\n]/.test(name))) {
    return <p>{t(text)}</p>;
  }
  return <ul>{dishes.map((dish, index) => <li key={index}>{t(dish)}</li>)}</ul>;
}

function Print({src, alt, sizes, shape="wide"}: {
  src: string; alt: string; sizes: string; shape?: "wide" | "tall";
}) {
  const [width,height] = shape === "wide" ? [1600,1067] : [1067,1600];
  return <Image src={src} width={width} height={height} alt={alt} sizes={sizes}
    unoptimized={!src.startsWith("/") || src.startsWith("//")} loading="lazy" fetchPriority="low"/>;
}

export default function FamilyBook({language, reviewsUrl, menu, cover, stories, portrait, cook, house, intro, hours, title, subtitle, menuHref, aboutHref}: BookProps) {
  const t = translator(language);
  const room = albumPhoto(stories?.wood, "1788591739608_i63q00.jpg");
  // Use the home photograph only for the original menu image. A new upload wins.
  const useHomePhoto = house?.image_url === "/images/menu/khantoke_100years.jpg";
  const price = house && t(house.available ? menuPrice(house.price) : "หมดชั่วคราว");
  const cooks = <><span>{t("ป้าชุมกับป้าชิด ลูกสาวของตากับยาย")}</span> <span>{t("ทำกับข้าวที่นี่ พริกแกงก็ตำเองทุกวัน")}</span></>;

  return <article className="family-book">
    <header className="title-page">
      <figure className="cover-house">
        <Image src={cover} alt={t("บ้าน 100 ปี ลำลำลับแล")} width={1600} height={1067}
          sizes="(max-aspect-ratio: 3/4) 140svh, 100vw"
          unoptimized={!cover.startsWith("/") || cover.startsWith("//")}
          loading="eager" fetchPriority="high"/>
      </figure>
      <div className="cover-type">
        <p className="cover-visit"><span>{t("ลับแล อุตรดิตถ์")}</span><span id="home-opening-hours">{t(hours)}</span></p>
        <h1>{t(title)}</h1>
        <p className="imprint">{subtitle === "กับข้าวของตาเงินยายจัน ใต้ถุนเรือนไม้ไร้ตะปู"
          ? <><span>{t("กับข้าวของตาเงินยายจัน")}</span> <span>{t("ใต้ถุนเรือนไม้ไร้ตะปู")}</span></>
          : t(subtitle)}</p>
        <div className="cover-links">
          {house?.image_url && <a href="#khantoke">{t("ดูขันโตก")} <ArrowDown size={17} aria-hidden/></a>}
          <Link className="cover-menu" prefetch={false} href={menuHref}>{t("ดูเมนูและราคา")} <ArrowRight size={17} aria-hidden/></Link>
          <a className="cover-book" href="#booking">{t("จองโต๊ะ")} <ArrowRight size={16} aria-hidden/></a>
        </div>
      </div>
    </header>

    {house?.image_url && <section id="khantoke" className={useHomePhoto ? "book-set book-set-feature" : "book-set"} aria-labelledby="set-title">
      <header className="set-heading">
        <h2 id="set-title">{t(house.name)}</h2>
        <p className="set-cost"><b>{price}</b><span className="set-serving">{t("สำหรับ 2 คน")}</span></p>
        {house.description && <a href="#set-contents">{t("ดูของในชุด")} <ArrowDown size={16} aria-hidden/></a>}
      </header>
      <Image src={useHomePhoto ? "/images/table/khantoke-hang-le.webp" : house.image_url}
        width={useHomePhoto ? 1296 : 2033} height={useHomePhoto ? 1728 : 2125} alt={t(house.name)}
        sizes={useHomePhoto
          ? "(max-width: 540px) 100vw, (max-width: 800px) 540px, (max-width: 1350px) 48vw, 648px"
          : "(max-width: 555px) 90vw, (max-width: 800px) 500px, (max-width: 1380px) 39vw, 540px"}
        unoptimized={!house.image_url.startsWith("/") || house.image_url.startsWith("//")}
        loading="lazy"/>
      <div id="set-contents">
        {house.description && <SetContents language={language} description={house.description}/>}
        <div className="set-actions">
          <a href="#booking">{t("จองโต๊ะ")}</a>
          <Link prefetch={false} href="/visit/khantoke-for-two">{t("ดูรายละเอียดขันโตก")} <ArrowRight size={16} aria-hidden/></Link>
        </div>
      </div>
    </section>}

    {intro && <section className="book-memory" id="family">
      <div className="book-prose">
        <h2 id="local-restaurant-title">{t("ครัวของป้าชุมกับป้าชิด")}</h2>
        <p className="family-intro">{cooks}</p>
        <p>{t("ตอนเด็ก ๆ ตากับยายทำกับข้าวให้พวกเรากินแทบทุกวัน")} <span>{t("พอตากับยายไม่อยู่ บ้านก็เงียบลง")}</span></p>
        <p>{t("พวกเราเลยช่วยกันซ่อมบ้าน แล้วเปิดใต้ถุน")}<span>{t("เป็นร้านอาหาร")}</span> <span>{t("ป้าทั้งสองยังทำกับข้าว")}</span>{t("แบบที่ตากับยายเคยทำให้พวกเรากิน")}</p>
        <Link prefetch={false} href={aboutHref}>{t("อ่านเรื่องครอบครัวเรา")} <ArrowRight aria-hidden size={16}/></Link>
      </div>
      {(portrait || cook) && <figure className="family-portraits">
        <BookPortraits enlarged={<>
          {portrait && <Print src={portrait} alt={t("คนทำครัวบ้าน 100 ปี")} sizes="(max-width:800px) 94vw, 64vw"/>}
          {cook && <Print src={cook} alt={t("เตรียมกับข้าวในครัว")} shape="tall" sizes="(max-width:800px) 94vw, 30vw"/>}
        </>}>
          {portrait && <Print src={portrait} alt={t("คนทำครัวบ้าน 100 ปี")} sizes="(max-width:800px) 62vw, (max-width:1440px) 37vw, 540px"/>}
          {cook && <Print src={cook} alt={t("เตรียมกับข้าวในครัว")} shape="tall" sizes="(max-width:800px) 28vw, (max-width:1440px) 17vw, 245px"/>}
        </BookPortraits>
        <figcaption>{t("ป้าชุมกับป้าชิด")}</figcaption>
      </figure>}
    </section>}

    {menu}
    {shopIsPublic() && <Delivery language={language}/>}

    {reviewsUrl && <section className="guestbook chapter" aria-label={t("ลูกค้าที่แวะมากินข้าว")}>
      {room && <figure>
        <Print src={room} alt={t("โต๊ะอาหารใต้ถุนบ้าน")} sizes="(max-width:800px) 90vw, (max-width:1440px) 43vw, 610px"/>
        <figcaption>{t("โต๊ะอาหารใต้ถุนบ้าน")}</figcaption>
      </figure>}
      <figure className="guest-note">
        {/* Quoted from the restaurant's Google Business Profile notification. */}
        <blockquote>{t("“น้ำพริกหนุ่มอร่อยจริงค่ะ”")}</blockquote>
        <figcaption><span translate="no">จินต์จุฑา</span> · <span>{t("จากรีวิวบน Google Maps")}</span></figcaption>
        <a href={reviewsUrl} target="_blank" rel="noopener noreferrer">{t("อ่านรีวิวบน Google Maps")} <ArrowRight size={16} aria-hidden/></a>
      </figure>
    </section>}
  </article>;
}
