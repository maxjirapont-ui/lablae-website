import React from "react";
import {homeData} from "@/lib/home";
import {translator, type Language} from "@/lib/restaurant-labels";
import Image from "next/image";
import { menuDescription, menuPrice } from "@/lib/menu-display";
import Link from "next/link";
import { getDb } from "@/lib/db";
import { getSetting, MenuItem } from "@/lib/data";
import BookingForm from "@/components/BookingForm";
import TableMenu from "./TableMenu";
import "./home.css";
import "./table.css";
import "./homeplace.css";
import FamilyBook from "./FamilyBook";
import { familyPhotosFromAlbum } from "@/lib/family-photos";
import HouseDrawing from "./HouseDrawing";

const HOMEPAGE_FEATURED_LIMIT = 4;

// Server component fetching featured dishes
async function getFeaturedDishes(): Promise<MenuItem[]> {
  try {
    const db = await getDb();

    // Check if custom ordered list of featured menu IDs is set
    const rawFeaturedIds = await getSetting("homepage_featured_menu_ids");
    if (rawFeaturedIds) {
      try {
        const ids: number[] = JSON.parse(rawFeaturedIds);
        if (Array.isArray(ids) && ids.length > 0) {
          const placeholders = ids.map(() => "?").join(",");
          const rows = await db.all<MenuItem[]>(
            `SELECT * FROM menus WHERE id IN (${placeholders}) AND is_visible = 1`,
            ids
          );
          const dishMap = new Map(rows.map((r) => [r.id, r]));
          const sorted = ids.map((id) => dishMap.get(id)).filter((d): d is MenuItem => Boolean(d));
          if (sorted.length > 0) return sorted.slice(0, HOMEPAGE_FEATURED_LIMIT);
        }
      } catch (err) {
        console.error("Error parsing homepage_featured_menu_ids:", err);
      }
    }

    // First, try to fetch user-defined recommended dishes ordered by sort_order
    let dishes = await db.all<MenuItem[]>(
      `SELECT * FROM menus
       WHERE is_recommended = 1 AND is_visible = 1
       ORDER BY sort_order ASC, id ASC
       LIMIT ${HOMEPAGE_FEATURED_LIMIT}`
    );
    // If none are flagged, fallback to default recommended ones
    if (dishes.length === 0) {
      dishes = await db.all<MenuItem[]>(
        `SELECT * FROM menus
         WHERE name IN ('หมูทอดลับแลพริกข่า', 'อ่องมันปู', 'ไส้อั่วสมุนไพรย่าง', 'น้ำพริกหนุ่ม', 'น้ำพริกอ่อง', 'ข้าวพันผัก', 'ขันโตกบ้าน 100 ปี โตกหมูฮังเล', 'ไข่ป่าม', 'ไส้อั่วลับแล')
         AND is_visible = 1
         ORDER BY sort_order ASC, id ASC
         LIMIT ${HOMEPAGE_FEATURED_LIMIT}`
      );
    }
    return dishes;
  } catch (err) {
    console.error("Error fetching featured dishes:", err);
    return [];
  }
}

// Server component fetching seasonal dishes
async function getSeasonalDishes(): Promise<MenuItem[]> {
  try {
    const db = await getDb();
    // Try to fetch user-defined seasonal dishes ordered by sort_order
    let dishes = await db.all<MenuItem[]>(
      `SELECT * FROM menus
       WHERE is_seasonal = 1 AND is_visible = 1
       ORDER BY sort_order ASC, id ASC
       LIMIT 12`
    );
    // If none are flagged, fallback to other common items
    if (dishes.length === 0) {
      dishes = await db.all<MenuItem[]>(
        `SELECT * FROM menus
         WHERE category IN ('อาหารพื้นบ้าน', 'เซทขันโตก')
         AND is_visible = 1
         ORDER BY sort_order ASC, id ASC
         LIMIT 8`
      );
    }
    return dishes;
  } catch (err) {
    console.error("Error fetching seasonal dishes:", err);
    return [];
  }
}

export default async function RestaurantHome({language}: {language: Language}) {
  const t = translator(language);
  const [{all, house, showFeatured, order: savedOrder, cover: aboutImage}, choices, seasonal] =
    await Promise.all([homeData(), getFeaturedDishes(), getSeasonalDishes()]);
  const featured = choices.filter(item => item.id !== house?.id).slice(0,3);

  // Dynamic Settings
  const heroImage = await getSetting("home_hero_image") || "/images/visit/house.jpg";
  const phone = await getSetting("phone") || "095-628-3125";
  const hours = await getSetting("hours") || "เปิดทุกวัน 10.00 - 20.00 น.";
  const address = await getSetting("address") || "ถนนสายของกินเมืองลับแล, ต.ศรีพนมมาศ, อ.ลับแล, จ.อุตรดิตถ์";
  const googleMapsUrl = await getSetting("google_maps_url") || "https://maps.app.goo.gl/8xsKvMFqaAMfE3K87";
  const facebookUrl = await getSetting("facebook_url") || "https://www.facebook.com/lumlumlablae/";
  const tiktokUrl = await getSetting("tiktok_url") || "https://www.tiktok.com/@lumlumlablae1";
  const googleReviewsUrl = await getSetting("google_reviews_url") || "https://maps.app.goo.gl/HQpRWVM8qFobGHxL6?g_st=ic";
  const youtubeUrl = await getSetting("youtube_url") || "https://www.youtube.com/@ร้านอาหารเมืองลับแล";

  // Dynamic Button Configurations
  const heroBtn1Link = await getSetting("hero_btn1_link") || "/menu";
  const heroBtn2Link = await getSetting("hero_btn2_link") || "/about";
  const featuredBtnText = await getSetting("featured_btn_text") || "ดูเมนูแนะนำทั้งหมด →";
  const featuredBtnLink = await getSetting("featured_btn_link") || "/menu?category=เมนูแนะนำ";
  const seasonalBtnText = await getSetting("seasonal_btn_text") || "ดูเมนูตามฤดูกาลทั้งหมด →";
  const seasonalBtnLink = await getSetting("seasonal_btn_link") || "/menu?category=อาหารตามฤดูกาล";
  const contactBtnText = await getSetting("contact_btn_text") || "เปิดเส้นทางใน Google Maps";

  // Section Headers & Teasers

  const featuredTitle = (await getSetting("home_featured_title")) || "กับข้าวบ้านเรา";

  const seasonalBadge = (await getSetting("home_seasonal_badge")) || "ของอร่อยตามฤดูกาล";
  const seasonalTitle = (await getSetting("home_seasonal_title")) || "วัตถุดิบสดใหม่ รสชาติตามฤดู";

  // Hero Section Customizable Texts & Descriptions
  const heroTitle = (await getSetting("hero_title")) || "บ้าน 100 ปี ลำลำลับแล";
  const heroSubtitle = (await getSetting("hero_subtitle")) || "กับข้าวรสมือครอบครัว ใต้ถุนเรือนไม้ไร้ตะปู";
  // About / Story Ambience Section Customizable Texts
  const aboutImageCaption = (await getSetting("home_about_image_caption")) || "บรรยากาศบ้าน 100 ปี ลำลำลับแล ใต้ถุนบ้านไม้ 100 ปี";

  const rawCustomStories = await getSetting("custom_stories_data");
  let customStoriesData = undefined;
  try {
    if (rawCustomStories) {
      customStoriesData = JSON.parse(rawCustomStories);
    }
  } catch {}

  // Web Layout & Sections customizability
  const showIntro = (await getSetting("home_section_intro_show")) !== "0";
  const showSeasonal = (await getSetting("home_section_seasonal_show")) !== "0";
  const showSocial = (await getSetting("home_section_social_show")) !== "0";
  const showContact = (await getSetting("home_section_contact_show")) !== "0";
  const defaultOrder = "featured,seasonal,intro,contact,booking,book,social";
  const rawOrder = !savedOrder || savedOrder.replace(/\s/g, "") === "featured,seasonal,intro,book,booking,social,contact"
    ? defaultOrder : savedOrder;
  const sections = rawOrder.split(",").map(s => s.trim()).filter(s => s && s !== "gallery");
  if (!sections.includes("book")) {
    sections.push("book");
  }
  if (!sections.includes("booking")) {
    const contactIdx = sections.indexOf("contact");
    if (contactIdx !== -1) {
      sections.splice(contactIdx, 0, "booking");
    } else {
      sections.push("booking");
    }
  }

  const highlights = ["แกงฮังเล", "หมูทอดลับแลพริกข่า", "ลาบหมูคั่วสุก"]
    .map(name => all.find(item => item.name === name))
    .filter((item):item is MenuItem => !!item?.image_url)
    .map(item => item.name === "แกงฮังเล" && item.image_url === "/uploads/1788430228958_oifzk6.JPG"
      ? {...item, image_url: "/images/table/hang-le-at-table.webp"} : item);
  const menuIndex = showFeatured && sections.includes("featured") && highlights.length > 0
    ? <TableMenu book items={[...highlights, ...featured.filter(d => d.image_url && !highlights.some(item => item.id === d.id))].slice(0,5)} menuHref={heroBtn1Link}/>
    : null;
  const {portrait, cook} = familyPhotosFromAlbum(rawCustomStories);
  const phoneLink = "tel:" + phone.replace(/[^0-9+]/g, "");
  const price = (item:MenuItem) => item.available === 0 ? "หมดชั่วคราว" : menuPrice(item.price);
  function photo(src:string, alt:string, lead=false, fullWidth=false) {
    return <Image src={src} alt={t(alt)} fill sizes={fullWidth ? "100vw" : lead ? "(max-width: 760px) 100vw, 56vw" : "(max-width: 760px) 100vw, 36vw"}
      unoptimized={!src.startsWith("/") || src.startsWith("//")}
      loading={lead ? "eager" : "lazy"} fetchPriority={lead ? "high" : "auto"}
      className="object-cover object-center"/>;
  }
  const mealImage = showFeatured && sections.includes("featured") ? house?.image_url : undefined;
  const orderedSections = ["featured","seasonal","book","contact","social","booking"].filter(key=>sections.includes(key));
  return (
    <div className="restaurant-home table-edition book-edition">
    <FamilyBook language={language} reviewsUrl={showSocial ? googleReviewsUrl : undefined} menu={menuIndex} cover={aboutImage} stories={customStoriesData} portrait={portrait} cook={cook}
      house={mealImage ? house : undefined} intro={showIntro && sections.includes("intro")}
      hours={hours} title={heroTitle} subtitle={heroSubtitle} menuHref={heroBtn1Link} aboutHref={heroBtn2Link}/>
    {orderedSections.map(key=>{
      if (key === "featured" && menuIndex) return null;
      const isSeasonal = key==="seasonal";
      if ((key==="featured" && showFeatured && featured.length) || (isSeasonal && showSeasonal && seasonal.length)) {
        return <section key={key} className="chapter dishes">
          <div className="chapter-heading">
            <h2>{t(isSeasonal ? seasonalTitle : featuredTitle)}</h2>
            <Link href={isSeasonal ? seasonalBtnLink : featuredBtnLink}>{t(isSeasonal ? seasonalBtnText : featuredBtnText)}</Link>
          </div>
          {isSeasonal && <p>{t(seasonalBadge)}</p>}
          <div className="dish-grid">{(isSeasonal ? seasonal : featured).map(item =>
            <article key={item.id}>
              {item.image_url && <div className="dish-photo">{photo(item.image_url,item.name)}</div>}
              <div><h3>{t(item.name)}</h3><b>{t(price(item))}</b></div>
              {item.description && <p>{t(menuDescription(item.description))}</p>}
            </article>)}</div>
        </section>;
      }
      if (key==="contact" && showContact) return <section key={key} id="contact" className="chapter house-pair">
        <div className="house-copy"><p className="rubric">{t("ลำลำลับแล")}</p><h2>{t("แผนที่และที่จอดรถ")}</h2>
          <p>{t(address)}</p><p>{t("เข้าซุ้มประตูเมืองลับแลแล้วเลี้ยวขวาเข้าซอยสาธารณสุข ตรงไปสุดซอย เลี้ยวขวาเข้าซุ้มวัดป่ายาง มีที่จอดรถที่ร้านครับ")}</p>
          <div className="dining-links"><a href={googleMapsUrl} target="_blank" rel="noopener noreferrer">{t(contactBtnText)} ↗</a><Link href="/directions">{t("ดูเส้นทาง")}</Link></div>
        </div>
        <div className="house-photo">{photo(heroImage,aboutImageCaption)}</div>
      </section>;
      if(key==="booking")return <section id="booking" key={key} className="reserve">
        <div className="chapter reservation-layout">
          <div><HouseDrawing/><h2>{t("จองโต๊ะ")}</h2>
            <p><span>{t("มา 2 คนก็จองได้ครับ")}</span> <span>{t("ถ้ามา 8 คนขึ้นไป แนะนำให้จองล่วงหน้า")}</span> <span>{t("เราจะได้เตรียมโต๊ะให้นั่งด้วยกัน")}</span></p>
            <a href={phoneLink}>{t("โทรจอง")} {phone}</a>
          </div>
          <BookingForm/>
        </div>
      </section>;
      if(key==="book")return <section key={key} className="chapter journal">
        <div>
          <h2>{t("ตำราลับแลง")}</h2>
          <p>{t("เราเขียนเรื่องคนในบ้าน วิธีทำกับข้าว และเรื่องเมืองลับแลไว้ให้อ่านกันครับ")}</p>
          <Link prefetch={false} href="/blog">{t("อ่านเรื่องจากลับแล")}</Link>
        </div>
      </section>;
      if(key==="social" && showSocial)return <section key={key} className="chapter networks">
        <a href={facebookUrl}>Facebook</a><a href={tiktokUrl}>TikTok</a><a href={youtubeUrl}>YouTube</a>
      </section>;
      return null;
    })}

      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 font-thai" aria-labelledby="visit-questions">
        <h2 id="visit-questions" className="text-2xl font-bold text-primary mb-5">{t("ก่อนแวะมากินข้าวที่ลับแล")}</h2>
        <div className="divide-y divide-accent/20 rounded-2xl border border-accent/20 px-5">
          <details className="py-4">
            <summary className="cursor-pointer font-semibold text-primary">{t("บ้าน 100 ปี ลำลำลับแล อยู่ที่ไหน?")}</summary>
            <p className="mt-3 text-sm leading-relaxed text-primary/80">{t(address)} <Link href="/directions" className="text-accent underline">{t("ดูแผนที่และเส้นทางมาร้าน")}</Link></p>
          </details>
          <details className="py-4">
            <summary className="cursor-pointer font-semibold text-primary">{t("ลับแลมีอะไรน่าสนใจ?")}</summary>
            <p className="mt-3 text-sm leading-relaxed text-primary/80">{t("ลับแลมีทั้งตำนานเมือง วิถีชุมชน อาหารพื้นบ้าน และรสชาติที่เชื่อมวัฒนธรรมล้านนากับสุโขทัย")} <Link href="/lablae" className="text-accent underline">{t("อ่านเรื่องเมืองลับแลก่อนเดินทาง")}</Link></p>
          </details>
          <details className="py-4">
            <summary className="cursor-pointer font-semibold text-primary">{t("ร้านเปิดเวลาไหน?")}</summary>
            <p className="mt-3 text-sm leading-relaxed text-primary/80">{t(hours)} {t("สอบถามเพิ่มเติมได้ที่")} {phone}</p>
          </details>
          <details className="py-4">
            <summary className="cursor-pointer font-semibold text-primary">{t("มีอาหารอะไรให้เลือกบ้าง?")}</summary>
            <p className="mt-3 text-sm leading-relaxed text-primary/80">{t("อาหารล้านนาผสมสุโขทัย ทั้งชุดขันโตก น้ำพริก และกับข้าวของครอบครัว พริกแกงทำเอง")} <Link href="/menu" className="text-accent underline">{t("ดูเมนูและราคาปัจจุบัน")}</Link></p>
          </details>
          <details className="py-4">
            <summary className="cursor-pointer font-semibold text-primary">{t("จองโต๊ะล่วงหน้าได้อย่างไร?")}</summary>
            <p className="mt-3 text-sm leading-relaxed text-primary/80"><a href="#booking" className="text-accent underline">{t("เลือกวัน เวลา และจำนวนคนในแบบฟอร์มจอง")}</a> {t("แล้วรอทางร้านยืนยัน หรือโทร")} {phone} {t("เพื่อสอบถามครับ")}</p>
          </details>
        </div>
      </section>
    </div>
  );
}
