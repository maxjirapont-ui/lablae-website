import React from "react";
import Image from "next/image";
import { menuDescription, menuPrice } from "@/lib/menu-display";
import Link from "next/link";
import { getDb } from "@/lib/db";
import { getMenuItems, getSetting, MenuItem } from "@/lib/data";
import BookingForm from "@/components/BookingForm";
import QuickFactsStoryModal from "@/components/QuickFactsStoryModal";
import { Clock, Phone, MapPin, ArrowUpRight, ArrowRight } from "lucide-react";
import HomeHeading from "@/components/HomeHeading";
import type {Language} from "@/components/Languages";
import TableCover from "./TableCover";
import TableMenu from "./TableMenu";
import "./home.css";
import "./table.css";
import HouseEntrance, { HousePhoto, FamilyAlbum } from "./HouseEntrance";
import "./homeplace.css";
import FamilyBook from "./FamilyBook";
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

export default async function RestaurantHome({entry, preview}: {entry: Language; preview?: "book" | "home" | "table" | "house" | "kitchen" | "meal"}) {
  const [all, choices, seasonal] = await Promise.all([getMenuItems(), getFeaturedDishes(), getSeasonalDishes()]);
  const house = all.find(item => item.name.trim() === "ขันโตกบ้าน 100 ปี");
  const featured = choices.filter(item => item.id !== house?.id).slice(0,3);

  // Dynamic Settings
  const heroImage = await getSetting("home_hero_image") || "/images/visit/house.jpg";
  const aboutImage = await getSetting("home_about_image") || "/images/visit/house.jpg";
  const phone = await getSetting("phone") || "095-628-3125";
  const hours = await getSetting("hours") || "เปิดทุกวัน 10.00 - 20.00 น.";
  const address = await getSetting("address") || "ถนนสายของกินเมืองลับแล, ต.ศรีพนมมาศ, อ.ลับแล, จ.อุตรดิตถ์";
  const googleMapsUrl = await getSetting("google_maps_url") || "https://maps.app.goo.gl/8xsKvMFqaAMfE3K87";
  const facebookUrl = await getSetting("facebook_url") || "https://www.facebook.com/lumlumlablae/";
  const tiktokUrl = await getSetting("tiktok_url") || "https://www.tiktok.com/@lumlumlablae1";
  const googleReviewsUrl = await getSetting("google_reviews_url") || "https://maps.app.goo.gl/HQpRWVM8qFobGHxL6?g_st=ic";
  const youtubeUrl = await getSetting("youtube_url") || "https://www.youtube.com/@ร้านอาหารเมืองลับแล";

  // Dynamic Button Configurations
  const heroBtn1Text = await getSetting("hero_btn1_text") || "ดูเมนูอาหารทั้งหมด";
  const heroBtn1Link = await getSetting("hero_btn1_link") || "/menu";
  const heroBtn2Text = await getSetting("hero_btn2_text") || "รู้จักบ้านและเรื่องเล่าลับแล";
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

  const bookBadge = (await getSetting("home_book_badge")) || "บันทึกเรื่องเล่าเมืองลับแล";
  const bookTitle = (await getSetting("home_book_title")) || "ตำราลับแลง (32 ตอน)";
  const bookDescription = (await getSetting("home_book_description")) || "เรื่องเล่าของคน 4 รุ่น บันทึกครัวโบราณ ที่มาของข้าวพันผัก พริกแกงทำเอง และวิถีชีวิตคนเมืองลับแลที่เขียนส่งต่อจากใจ";
  const bookBtnText = (await getSetting("home_book_btn_text")) || "เปิดอ่านตำราลับแลง (32 ตอน)";

  // Testimonial Card
  const testimonialBtnText = (await getSetting("home_testimonial_btn_text")) || "อ่านรีวิวบน Google Maps →";

  // Hero Section Customizable Texts & Descriptions
  const heroBadge = await getSetting("hero_badge");
  const heroTitle = (await getSetting("hero_title")) || "บ้าน 100 ปี ลำลำลับแล";
  const heroSubtitle = (await getSetting("hero_subtitle")) || "กับข้าวรสมือครอบครัว ใต้ถุนเรือนไม้ไร้ตะปู";
  const heroDescription = (await getSetting("hero_description")) || "อาหารพื้นเมืองลับแลดั้งเดิม พริกแกงทำเอง ข้าวพันผัก และชุดขันโตกสูตรโบราณ 4 รุ่น แวะมากินข้าวบ้านญาตินะครับ";

  // About / Story Ambience Section Customizable Texts
  const aboutImageCaption = (await getSetting("home_about_image_caption")) || "บรรยากาศบ้าน 100 ปี ลำลำลับแล ใต้ถุนบ้านไม้ 100 ปี";
  const aboutBadge = (await getSetting("about_badge")) || "เรื่องเล่าจากบ้าน 100 ปี";
  const aboutTitle = (await getSetting("about_title")) || "บ้านหลังนี้คือบ้านของครอบครัวเราจริง ๆ";
  const aboutQuote = await getSetting("about_quote");
  const aboutQuoteAuthor = await getSetting("about_quote_author");
  const rawAboutStory = await getSetting("about_story_text");
  let aboutParagraphs: string[] = [
    "อายุกว่าร้อยปี ทวดเราสร้างไว้โดยไม่ใช้ตะปูเลยสักตัว ไม้ทุกแผ่นเข้าเดือยกันเองแบบช่างสมัยก่อน เราโตมากับบ้านหลังนี้ กินข้าวที่ตายายทำแทบทุกวัน",
    "ลับแลเป็นเมืองที่ซ่อนตัวอยู่ในหุบเขา ทางเหนือหัวดงพูดคำเมืองแบบล้านนา ทางใต้แถบทุ่งยั้งสืบสำเนียงสุโขทัย สองสายวัฒนธรรมอยู่ร่วมกันมาหลายร้อยปี จนเกิดเป็นรสชาติที่ไม่ใช่เหนือแท้ ไม่ใช่กลางแท้ แต่เป็นของที่นี่ ของลับแลเท่านั้น",
    "จานที่คุณสั่ง ล้วนสืบมาจากครัวของตากับยาย พริกแกงป้าชุมกับป้าชิดยังทำเองทุกวัน ไม่ใช้ของสำเร็จเลยสักอย่าง สมุนไพรเราก็ช่วยกันปลูกหลังบ้านและในชุมชน แวะมากินข้าวที่นี่ เหมือนมากินข้าวบ้านญาติครับ",
  ];
  if (rawAboutStory && rawAboutStory.trim()) {
    const split = rawAboutStory.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean);
    if (split.length > 0) aboutParagraphs = split;
  }

  // Custom Stories Data for 4 Quick Facts
  const rawCustomStories = await getSetting("custom_stories_data");
  let customStoriesData = undefined;
  try {
    if (rawCustomStories) {
      customStoriesData = JSON.parse(rawCustomStories);
    }
  } catch {}

  // Web Layout & Sections customizability
  const showIntro = (await getSetting("home_section_intro_show")) !== "0";
  const showFeatured = (await getSetting("home_section_featured_show")) !== "0";
  const showSeasonal = (await getSetting("home_section_seasonal_show")) !== "0";
  const showSocial = (await getSetting("home_section_social_show")) !== "0";
  const showContact = (await getSetting("home_section_contact_show")) !== "0";
  const savedOrder = await getSetting("homepage_sections_order");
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

  const home = preview === "home";
  const book = preview === "book";
  const table = book || home || preview === "table";
  const menuPhotos:Record<string,string> = {
    "แกงฮังเล":"/images/table/curry.webp", "หมูทอดลับแลพริกข่า":"/images/table/pork.webp",
    "ลาบหมูคั่วสุก":"/images/menu/larb_moo.jpg"
  };
  const highlights = table ? Object.keys(menuPhotos).map(name => all.find(item=>item.name===name))
    .filter((item):item is MenuItem=>!!item?.image_url)
    .map(item=>home || book ? item : {...item,image_url:menuPhotos[item.name]}) : [];
  const menuIndex = table && showFeatured && sections.includes("featured") && highlights.length > 0
    ? <TableMenu key="featured" book={book} items={[...highlights, ...featured.filter(d => d.image_url && !menuPhotos[d.name])].slice(0,5)} menuHref={heroBtn1Link}/>
    : null;
  const mainPhoto = house?.image_url || heroImage;
  // The preview and live galleries can have different orders. Only use photos
  // still present in the restaurant’s public album, with their original framing.
  const family: {url:string}[] = customStoriesData?.family?.photos ?? [];
  const portrait = family.find(p => p.url?.endsWith("/1788592002037_zb5jkf.jpg"))?.url;
  const cook = family.find(p => p.url?.endsWith("/1788592023714_iolkch.jpg"))?.url;
  const chili = (customStoriesData?.kitchen?.photos as {url:string}[] | undefined)
    ?.find(p=>p.url?.endsWith("/1788593112009_sukue8.jpg"))?.url;
  const front = aboutImage;
  const kitchen = preview === "kitchen" && !!portrait;
  const alternate = preview === "house" || kitchen;
  const bookingHref = preview ? "/?view=" + preview + "#booking" : "/#booking";
  const mealLinks = <div className="dining-links">
    <Link className="menu-link" href={heroBtn1Link}>{heroBtn1Text}<ArrowRight aria-hidden size={21}/></Link>
    <Link href={bookingHref}>จองโต๊ะ</Link>
  </div>;
  const phoneLink = "tel:" + phone.replace(/[^0-9+]/g, "");
  const price = (item:MenuItem) => item.available === 0 ? "หมดชั่วคราว" : menuPrice(item.price);
  function photo(src:string, alt:string, lead=false, fullWidth=false) {
    return <Image src={src} alt={alt} fill sizes={fullWidth ? "100vw" : lead ? "(max-width: 760px) 100vw, 56vw" : "(max-width: 760px) 100vw, 36vw"}
      unoptimized={!src.startsWith("/") || src.startsWith("//")}
      loading={lead ? "eager" : "lazy"} fetchPriority={lead ? "high" : "auto"}
      className="object-cover object-center"/>;
  }
  const familyPhotos = <>
    <div>{photo(!kitchen && portrait ? portrait : heroImage, !kitchen && portrait ? "คนทำครัวบ้าน 100 ปี" : heroTitle)}</div>
    {cook && <div>{photo(cook,"คนทำครัวบ้าน 100 ปี")}</div>}
  </>;
  const options = preview && <nav className="design-options" aria-label="ตัวอย่างหน้าแรก">
      {([["meal","ขันโตก"],["house","บ้านไม้"],["kitchen","ครัวป้า"],["table","ใต้ถุนบ้าน"],["home","หน้าบ้าน"],["book","สารคดี"]] as const).map(([id,title]) =>
        <Link key={id} prefetch={false} href={"/?view="+id} aria-current={id===preview ? "page" : undefined}>{title}</Link>)}
    </nav>;
  const mealImage = showFeatured && sections.includes("featured") ? house?.image_url : undefined;
  const sequence = ["intro","featured","seasonal","contact","booking","book","social"];
  const orderedSections = book
    ? ["featured","seasonal","book","contact","social","booking"].filter(key=>sections.includes(key))
    : home ? sequence.filter(key=>sections.includes(key)) : sections;
  return (
    <div className={book ? "restaurant-home table-edition book-edition" : home ? "restaurant-home table-edition homeplace" : table ? "restaurant-home table-edition" : "restaurant-home"}>
    {!home && !book && options}
    {book && <FamilyBook reviewsUrl={showSocial ? googleReviewsUrl : undefined} menu={menuIndex} cover={aboutImage} stories={customStoriesData} portrait={portrait} cook={cook}
      house={mealImage ? house : undefined} intro={showIntro && sections.includes("intro")}
      hours={hours} title={heroTitle} subtitle={heroSubtitle} menuHref={heroBtn1Link} aboutHref={heroBtn2Link}/>}
    {home && <HouseEntrance hours={hours} phone={phone} menuHref={heroBtn1Link} bookingHref={bookingHref} mealImage={mealImage}/>}
    {home && house && mealImage && <section id="khantoke" className="chapter shared-meal">
      <Link prefetch={false} href="/visit/khantoke-for-two"><HousePhoto scene="meal" mealImage={mealImage} alt={house.name}/></Link>
      <div>
        <p className="rubric">สำรับของบ้าน</p>
        <h2>ขันโตกบ้าน 100 ปี</h2>
        <p className="set-price"><span>สำหรับ 2 คน</span><b>{price(house)}</b></p>
        <p>น้ำพริกหนุ่ม น้ำพริกอ่อง ผักกับแคบหมู ลาบหมู ไส้อั่ว สามชั้นทอด แกงฮังเล และข้าวเหนียว 2 ที่</p>
        <Link prefetch={false} href="/visit/khantoke-for-two">ดูรายละเอียดขันโตก <ArrowRight size={18} aria-hidden/></Link>
      </div>
    </section>}
    {home || book ? null : table ? <TableCover set={house && {price:house.price,available:house.available}} hours={hours}
      portrait={showIntro && sections.includes("intro") ? portrait : undefined} menuHref={heroBtn1Link} bookingHref={bookingHref}/> :
    alternate ? <>
      <section className={kitchen ? "cook-opening" : "house-opening"}>
        <div className="opening-scene">
          {photo(kitchen && portrait ? portrait : front, kitchen ? "คนทำครัวบ้าน 100 ปี" : "บ้าน 100 ปี ลำลำลับแล",true,!kitchen)}
        </div>
        <div className="scene-copy">
          <p>{kitchen ? "ครัวลำลำลับแล" : "ลับแล · อุตรดิตถ์"}</p>
          <h1>{kitchen ? <>กับข้าวของ<br/>{" "}ตาเงินยายจัน</> : <>ลำลำลับแล<br/><span>บ้าน 100 ปี</span></>}</h1>
          <p>{kitchen ? "ป้าชุมกับป้าชิดยังตำพริกแกงเองทุกวัน เหมือนที่ตากับยายเคยทำให้พวกเรากิน" : "มากินข้าวใต้ถุนบ้านไม้ของเราที่ลับแลครับ"}</p>
          {kitchen ? (showIntro && sections.includes("intro") && <Link href="#family">รู้จักคนทำครัว ↓</Link>) : mealLinks}
        </div>
      </section>
      {house && <section className="meal-detail">
        <Link href="/visit/khantoke-for-two" className="meal-square">{photo(mainPhoto,house.name)}</Link>
        <div className="meal-name">
          <h2>ขันโตกบ้าน 100 ปี</h2>
          <p><b>{price(house)}</b><span>สำหรับ 2 คน</span></p>
        </div>
        {kitchen ? mealLinks : <Link className="meal-contents" href="/visit/khantoke-for-two">ดูในชุดว่ามีอะไรบ้าง <ArrowRight aria-hidden size={18}/></Link>}
      </section>}
      {!house && kitchen && <div className="chapter">{mealLinks}</div>}
    </> : <section className="opening">
      <div className="platter">{photo(mainPhoto,house?.name || heroTitle,true)}</div>
      <div className="opening-copy">
        <HomeHeading entry={entry} fallback={heroTitle} subtitle={heroSubtitle}
          dish={house && {price:house.price, available:house.available, description:menuDescription(house.description || "")}}/>
        {mealLinks}
      </div>
    </section>}
    {!table && <section className="visit-strip" aria-label="ข้อมูลร้าน">
      <p id="home-opening-hours"><Clock aria-hidden size={19}/>{hours}</p>
      <Link href="/directions"><MapPin aria-hidden size={20}/>แผนที่และที่จอดรถ</Link>
      <a href={phoneLink}><Phone aria-hidden size={18}/>{phone}</a>
      {showSocial && <a href={googleReviewsUrl} target="_blank" rel="noopener noreferrer">อ่านรีวิวบน Google Maps<ArrowUpRight size={17}/></a>}
    </section>}
    {orderedSections.map(key=>{
      if (key === "featured" && menuIndex) return book ? null : menuIndex;
      const isSeasonal = key==="seasonal";
      if ((key==="featured" && showFeatured && featured.length) || (isSeasonal && showSeasonal && seasonal.length)) {
        return <section key={key} className="chapter dishes">
          <div className="chapter-heading">
            <h2>{isSeasonal ? seasonalTitle : featuredTitle}</h2>
            <Link href={isSeasonal ? seasonalBtnLink : featuredBtnLink}>{isSeasonal ? seasonalBtnText : featuredBtnText}</Link>
          </div>
          {isSeasonal && <p>{seasonalBadge}</p>}
          <div className="dish-grid">{(isSeasonal ? seasonal : featured).map(item =>
            <article key={item.id}>
              {item.image_url && <div className="dish-photo">{photo(item.image_url,item.name)}</div>}
              <div><h3>{item.name}</h3><b>{price(item)}</b></div>
              {item.description && <p>{menuDescription(item.description)}</p>}
            </article>)}</div>
        </section>;
      }
      if (key==="intro" && showIntro) return <section key={key} id="family" className="house-story">
        <div className="chapter house-pair">
          {home && portrait && cook ? <FamilyAlbum>
            {familyPhotos}
            <div>{chili ? photo(chili,"พริกย่างบนเตา") : photo("/images/table/curry.webp","แกงฮังเล")}</div>
            <div><HousePhoto scene="room" alt="โต๊ะอาหารใต้ถุนบ้าน"/></div>
          </FamilyAlbum> : <div className="portraits">{familyPhotos}</div>}
          <div className="house-copy">
            <p className="rubric">{home ? "คนทำครัวบ้าน 100 ปี" : aboutBadge}</p>
            <h2 id="local-restaurant-title">{table ? "ป้าชุมกับป้าชิด" : aboutTitle}</h2>
            <p>{home ? "ป้าทั้งสองเป็นลูกสาวของตาเงินกับยายจัน ทุกวันนี้ป้ายังตำพริกแกงเอง ทำกับข้าวแบบที่ตากับยายเคยทำให้พวกเรากิน" : table ? "ป้าชุมกับป้าชิดยังตำพริกแกงเองทุกวัน เหมือนที่ตากับยายเคยทำให้พวกเรากิน" : heroSubtitle}</p>
            {!table && aboutQuote && <blockquote>{aboutQuote}<small>{aboutQuoteAuthor}</small></blockquote>}
            <Link href={heroBtn2Link}>{heroBtn2Text} ↗</Link>
            {!home && <details><summary>เรื่องบ้านและคนทำครัว</summary>
              <p>{heroBadge}</p><p>{heroDescription}</p>
              {aboutParagraphs.map((p,i)=><p key={i}>{p}</p>)}
            </details>}
          </div>
        </div>
        <div className="chapter facts"><QuickFactsStoryModal compact={table} customStoriesData={customStoriesData} /></div>
      </section>;
      if (key==="contact" && showContact) return <section key={key} id="contact" className="chapter house-pair">
        <div className="house-copy"><p className="rubric">ลำลำลับแล</p><h2>แผนที่และที่จอดรถ</h2>
          <p>{address}</p><p>เข้าซุ้มประตูเมืองลับแลแล้วเลี้ยวขวาเข้าซอยสาธารณสุข ตรงไปสุดซอย เลี้ยวขวาเข้าซุ้มวัดป่ายาง มีที่จอดรถที่ร้านครับ</p>
          <div className="dining-links"><a href={googleMapsUrl} target="_blank" rel="noopener noreferrer">{contactBtnText} ↗</a><Link href="/directions">ดูเส้นทาง</Link></div>
        </div>
        <div className="house-photo">{photo(book ? heroImage : home ? "/images/visit/house.jpg" : table ? "/images/table/house.webp" : preview === "house" ? customStoriesData?.house?.coverImage || aboutImage : aboutImage,aboutImageCaption)}</div>
      </section>;
      if(key==="booking")return <section id="booking" key={key} className="reserve">
        <div className="chapter reservation-layout">
          <div>{book && <HouseDrawing/>}{table && !home && !book && <div className="book-table">{photo("/images/table/seating.webp","โต๊ะอาหารใต้ถุนบ้าน")}</div>}<h2>จองโต๊ะ</h2>
            {book ? <p><span>มา 8 คนขึ้นไป แนะนำให้จองก่อนครับ</span> <span>เราจะได้เตรียมโต๊ะให้นั่งด้วยกัน</span></p> : <>
              <p>มากันไม่กี่คน แวะมาได้เลยครับ ถ้ามา 8 คนขึ้นไป แนะนำให้จองก่อน เราจะได้เตรียมโต๊ะให้นั่งด้วยกัน</p>
              <p>หลังส่งคำขอ ร้านจะโทรกลับเพื่อยืนยันโต๊ะครับ</p>
            </>}
            <a href={phoneLink}>โทรจอง {phone}</a>
          </div>
          <BookingForm/>
        </div>
      </section>;
      if(key==="book")return <section key={key} className="chapter journal">
        {table && !home && !book && <div className="book-tray">{photo("/images/table/tray.webp","ขันโตกบ้าน 100 ปี")}</div>}
        {book ? <div>
          <h2>ตำราลับแลง</h2>
          <p>เราเขียนเรื่องคนในบ้าน วิธีทำกับข้าว และเรื่องเมืองลับแลไว้ให้อ่านกันครับ</p>
          <Link prefetch={false} href="/blog">อ่านเรื่องจากลับแล</Link>
        </div> : <div><p className="rubric">{bookBadge}</p><h2>{bookTitle}</h2><p>{bookDescription}</p><Link href="/blog">{bookBtnText} →</Link></div>}
      </section>;
      if(key==="social" && showSocial)return <section key={key} className="chapter networks">
        {!book && <a href={googleReviewsUrl}>{testimonialBtnText}</a>}
        <a href={facebookUrl}>Facebook</a><a href={tiktokUrl}>TikTok</a><a href={youtubeUrl}>YouTube</a>
      </section>;
      return null;
    })}

      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 font-thai" aria-labelledby="visit-questions">
        <h2 id="visit-questions" className="text-2xl font-bold text-primary mb-5">ก่อนแวะมากินข้าวที่ลับแล</h2>
        <div className="divide-y divide-accent/20 rounded-2xl border border-accent/20 px-5">
          <details className="py-4">
            <summary className="cursor-pointer font-semibold text-primary">บ้าน 100 ปี ลำลำลับแล อยู่ที่ไหน?</summary>
            <p className="mt-3 text-sm leading-relaxed text-primary/80">{address} <Link href="/directions" className="text-accent underline">ดูแผนที่และเส้นทางมาร้าน</Link></p>
          </details>
          <details className="py-4">
            <summary className="cursor-pointer font-semibold text-primary">ลับแลมีอะไรน่าสนใจ?</summary>
            <p className="mt-3 text-sm leading-relaxed text-primary/80">ลับแลมีทั้งตำนานเมือง วิถีชุมชน อาหารพื้นบ้าน และรสชาติที่เชื่อมวัฒนธรรมล้านนากับสุโขทัย <Link href="/lablae" className="text-accent underline">อ่านเรื่องเมืองลับแลก่อนเดินทาง</Link></p>
          </details>
          <details className="py-4">
            <summary className="cursor-pointer font-semibold text-primary">ร้านเปิดเวลาไหน?</summary>
            <p className="mt-3 text-sm leading-relaxed text-primary/80">{hours} สอบถามเพิ่มเติมได้ที่ {phone}</p>
          </details>
          <details className="py-4">
            <summary className="cursor-pointer font-semibold text-primary">มีอาหารอะไรให้เลือกบ้าง?</summary>
            <p className="mt-3 text-sm leading-relaxed text-primary/80">อาหารล้านนาผสมสุโขทัย ทั้งชุดขันโตก น้ำพริก และกับข้าวของครอบครัว พริกแกงทำเอง <Link href="/menu" className="text-accent underline">ดูเมนูและราคาปัจจุบัน</Link></p>
          </details>
          <details className="py-4">
            <summary className="cursor-pointer font-semibold text-primary">จองโต๊ะล่วงหน้าได้อย่างไร?</summary>
            <p className="mt-3 text-sm leading-relaxed text-primary/80"><a href="#booking" className="text-accent underline">เลือกวัน เวลา และจำนวนคนในแบบฟอร์มจอง</a> แล้วรอทางร้านยืนยัน หรือโทร {phone} เพื่อสอบถามครับ</p>
          </details>
        </div>
      </section>
      {(home || book) && options}
    </div>
  );
}
