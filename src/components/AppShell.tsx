"use client";

import type { ComponentProps, ReactNode } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import Languages from "./Languages";
import Localize from "./Localize";
import Navbar from "./Navbar";
import MobileQuickBar from "./MobileQuickBar";
import ShopContactButtons from "./ShopContactButtons";
import "./book-pages.css";

const chapters: Record<string, [string, string]> = {
  menu: ["๐๑","สำรับของบ้าน"], about: ["๐๒","ครอบครัวเรา"],
  lablae: ["๐๓","เมืองลับแล"], travel: ["๐๔","เที่ยวลับแล"],
  visit: ["๐๕","ก่อนแวะมาที่ร้าน"], blog: ["๐๖","ตำราลับแลง"],
  directions: ["๐๗","เส้นทางมาร้าน"], booking: ["๐๘","จองโต๊ะ"],
  shop: ["๐๙","ไส้อั่วลำลำลับแล"],
};

function RunningHead({section}: {section:string}) {
  const chapter = chapters[section];
  if (!chapter) return null;
  return <div className="page-imprint">
    <Link href="/">ลำลำลับแล</Link><span aria-hidden="true"/>
    <span>{chapter[1]}</span><b translate="no">{chapter[0]}</b>
  </div>;
}

interface AppShellProps {
  children: ReactNode;
  footer: ReactNode;
  navbar: ComponentProps<typeof Navbar>;
  phone: string;
  googleMapsUrl: string;
}

export default function AppShell({
  children,
  footer,
  navbar,
  phone,
  googleMapsUrl,
}: AppShellProps) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");
  const isShop = pathname === "/shop" || pathname.startsWith("/shop/");

  if (isAdmin) {
    return <main className="min-h-screen flex-grow">{children}</main>;
  }

  const paper = navbar.previewNavigation;
  const section = pathname.split("/")[1];
  const page = paper ? (pathname.split("/")[2] ? section+"-detail" : section) : undefined;

  const chapter = paper && page === section && !["visit", "menu", "shop", "directions"].includes(section)
    ? <RunningHead section={section}/> : null;

  if (isShop) return <div className={paper ? "public-site contents paper-site paper-shop" : "public-site contents"} data-page={page}>
    <Localize />
    <header className="sticky top-0 z-50 border-b border-accent/20 bg-[#1a100a]/95 backdrop-blur-md">
      <nav aria-label="เมนูสั่งซื้อ" className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-2 sm:min-h-16 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
        <Link href="/" className="inline-flex min-h-10 items-center text-base text-accent">← บ้าน 100 ปี ลำลำลับแล</Link>
        <Languages path={pathname} />
        <ShopContactButtons phoneHref={`tel:${phone.replace(/[^0-9+]/g, "")}`} className="w-full [&>a]:flex-1 [&>a]:px-3 sm:w-auto sm:[&>a]:flex-none" />
      </nav>
    </header>
    <main className="flex-grow pb-6">{chapter}{children}</main>
    <footer className="border-t border-accent/20 px-4 py-6 text-center text-sm text-primary/70">บ้าน 100 ปี ลำลำลับแล · <Link href="/" className="inline-flex min-h-11 items-center text-accent underline">กลับหน้าร้าน</Link></footer>
  </div>;
  return (
    <div className={paper ? "public-site restaurant-site contents paper-site" : "public-site restaurant-site contents"} data-page={page}>
      <Navbar {...navbar} />
      <Localize />
      <main className="flex-grow pb-16 md:pb-0">
        {chapter}
        {children}
      </main>
      {footer}
      {!isShop && <MobileQuickBar phone={phone} googleMapsUrl={googleMapsUrl} book={paper} onMenu={page === "menu"}/>}
    </div>
  );
}
