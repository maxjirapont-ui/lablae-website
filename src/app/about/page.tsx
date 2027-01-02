import React from "react";
import Image from "next/image";
import { pageMetadata } from "@/lib/seo";
import { getSetting } from "@/lib/data";
import { HOUSE_MAP_URL, restaurantAddress } from "@/lib/restaurant-location";
import { familyPhotosFromAlbum } from "@/lib/family-photos";
import AboutClientView from "@/components/AboutClientView";
import { DEFAULT_ABOUT_DATA, type AboutCustomData } from "@/lib/about-content";

export const revalidate = 0; // Disable static cache so admin edits reflect immediately

export const metadata = pageMetadata(
  "บ้านไม้ 100 ปีและเรื่องราวอาหารเมืองลับแล",
  "รู้จักบ้าน 100 ปี ลำลำลับแล อำเภอลับแล จังหวัดอุตรดิตถ์ เรื่องราวบ้านไม้โบราณ ครอบครัว 4 รุ่น และอาหารพื้นเมืองที่ส่งต่อกันในครอบครัว",
  "/about",
);

export default async function AboutPage() {
  const rawAboutData = await getSetting("about_page_custom_data");
  let aboutData: AboutCustomData = DEFAULT_ABOUT_DATA;

  try {
    if (rawAboutData) {
      const parsed = JSON.parse(rawAboutData);
      aboutData = { ...DEFAULT_ABOUT_DATA, ...parsed };
    }
  } catch {
    aboutData = DEFAULT_ABOUT_DATA;
  }

  if (aboutData.header_title === DEFAULT_ABOUT_DATA.header_title) {
    aboutData = {
      ...aboutData,
      header_title: "บ้านไม้หลังเดียวของคนสี่รุ่น",
      header_subtitle: aboutData.header_subtitle === DEFAULT_ABOUT_DATA.header_subtitle
        ? "ทวดสร้างบ้านหลังนี้ไว้หลังวัดป่ายาง วันนี้เราทำกับข้าวของตาเงินกับยายจันให้กินกันที่ใต้ถุนบ้าน"
        : aboutData.header_subtitle,
    };
  }
  const hours = (await getSetting("hours")) || "เปิดทุกวัน 10.00 น. - 20.00 น.";
  const phone = (await getSetting("phone")) || "095-628-3125";
  const address = restaurantAddress(await getSetting("address"));
  const googleMapsUrl = (await getSetting("google_maps_url")) || HOUSE_MAP_URL;

  const {portrait, cook} = familyPhotosFromAlbum(await getSetting("custom_stories_data"));
  const house = !portrait && !cook && await getSetting("home_about_image");
  return (
    <AboutClientView
      cover={portrait || cook ? <figure className="family-cover">
        {portrait && <Image src={portrait} width={1600} height={1067} alt="คนทำครัวบ้าน 100 ปี"
          sizes="(max-width:760px) 65vw, 410px" unoptimized={!portrait.startsWith("/") || portrait.startsWith("//")}/>}
        {cook && <Image src={cook} width={1067} height={1600} alt="เตรียมกับข้าวในครัว"
          sizes="(max-width:760px) 28vw, 180px" unoptimized={!cook.startsWith("/") || cook.startsWith("//")}/>}
        {portrait && cook && <figcaption>ป้าชุมกับป้าชิด</figcaption>}
      </figure> : house ? <figure className="chapter-print">
        <Image src={house} alt="บ้าน 100 ปี ลำลำลับแล" width={1600} height={1067}
          unoptimized={!house.startsWith("/") || house.startsWith("//")}
          sizes="(max-width:760px) 90vw, 550px"/>
        <figcaption>บ้านไม้ของครอบครัวเรา หลังวัดป่ายาง</figcaption>
      </figure> : null}
      data={aboutData}
      hours={hours}
      phone={phone}
      address={address}
      googleMapsUrl={googleMapsUrl}
    />
  );
}
