import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import {getSetting} from "@/lib/data";
import RestaurantHome from "@/components/RestaurantHome";
export const dynamic = "force-dynamic";
export const revalidate = 0; // Dynamic on request
const HOME_TITLE = "ร้านอาหารลับแล อุตรดิตถ์ | บ้าน 100 ปี ลำลำลับแล";
const HOME_DESCRIPTION = "บ้าน 100 ปี ลำลำลับแล ร้านอาหารลับแล จ.อุตรดิตถ์ อาหารล้านนาผสมสุโขทัยใต้ถุนบ้านไม้ของครอบครัว ดูเมนูขันโตก ราคาอาหาร แผนที่มาร้าน และจองโต๊ะล่วงหน้า";

export async function generateMetadata(): Promise<Metadata> {
  const heroImage = (await getSetting("home_hero_image")) || undefined;
  return pageMetadata(
    HOME_TITLE,
    HOME_DESCRIPTION,
    "/",
    heroImage,
    "บรรยากาศบ้าน 100 ปี ลำลำลับแล",
  );
}
export default async function Home({searchParams}: {searchParams: Promise<{view?:string}>}) {
  const view = process.env.HOME_DESIGN_PREVIEW === "1" ? (await searchParams).view || "book" : undefined;
  return <RestaurantHome entry="th" preview={view === "book" || view === "home" || view === "table" || view === "house" || view === "kitchen" || view === "meal" ? view : undefined} />;
}
