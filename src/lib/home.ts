import {cache} from "react";
import type {Metadata} from "next";
import {getMenuItems, getSetting} from "./data";
import {SITE_URL} from "./seo";
import type {Language} from "./restaurant-labels";

// The search result and the visible set must use the same menu and display settings.
export const homeData = cache(async () => {
  const [all, cover, order, enabled] = await Promise.all([
    getMenuItems(), getSetting("home_about_image"), getSetting("homepage_sections_order"),
    getSetting("home_section_featured_show"),
  ]);
  const house = all.find(item => item.name.trim() === "ขันโตกบ้าน 100 ปี");
  const showFeatured = enabled !== "0" && (!order || order.split(",").some(key => key.trim() === "featured"));
  return {all, house, showFeatured, order, cover: cover || "/images/visit/house.jpg"};
});

export async function homeMetadata(language: Language): Promise<Metadata> {
  const {house, showFeatured, cover} = await homeData();
  const price = showFeatured && house?.image_url && house.available && Number.isFinite(house.price) && house.price > 0
    ? house.price.toLocaleString("en-US") : "";
  const copy = {
    th: {
      title: price ? `ร้านอาหารลับแล ขันโตก 2 คน ${price} บาท | ลำลำลับแล บ้าน 100 ปี`
        : "ร้านอาหารลับแล อุตรดิตถ์ | บ้าน 100 ปี ลำลำลับแล",
      description: `กินข้าวใต้ถุนบ้านไม้ 100 ปี ที่ลับแล อุตรดิตถ์ ${price ? `ขันโตกสำหรับ 2 คน ${price} บาท ` : ""}ลองแกงฮังเล ไส้อั่ว และน้ำพริกอ่อง ดูเมนู ราคา แผนที่ ที่จอดรถ และจองโต๊ะได้ที่นี่`,
      name: "บ้าน 100 ปี ลำลำลับแล", locale: "th_TH",
    },
    en: {
      title: "Lum Lum Laplae | Northern Thai Restaurant in Laplae, Uttaradit",
      description: `Dine under our family’s 100-year-old wooden house in Laplae. ${price ? `Our khantoke for two costs ฿${price}. ` : ""}See the menu, find parking and book a table.`,
      name: "Lum Lum Laplae · 100-Year House", locale: "en_US",
    },
    zh: {
      title: "程逸府拉普莱泰北餐厅｜百年木屋 Lum Lum Laplae",
      description: `在拉普莱的百年木屋楼下，尝尝我们家的泰北菜，有杭莱猪肉咖喱、泰北香肠和番茄猪肉蘸酱。${price ? `双人圆盘套餐 ${price} 泰铢。` : ""}查看菜单、营业时间、到店路线和停车信息，在线订位。`,
      name: "百年木屋 · Lum Lum Laplae", locale: "zh_CN",
    },
  }[language];
  const {title, description, name, locale} = copy;
  const canonical = language === "th" ? SITE_URL : SITE_URL + "/" + language;
  return {
    title: {absolute: title}, description,
    alternates: {canonical, languages: {th: "/", en: "/en", "zh-Hans": "/zh", "x-default": "/"}},
    openGraph: {type: "website", title, description, locale, siteName: name, url: canonical, images: [{url: cover, alt: name}]},
    twitter: {card: "summary_large_image", title, description, images: [cover]},
  };
}
