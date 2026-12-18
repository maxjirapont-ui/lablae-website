"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import Languages from "./Languages";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Menu, X, Calendar, ChevronDown } from "lucide-react";
import AnnouncementBanner, { AnnouncementBannerProps } from "./AnnouncementBanner";

interface NavbarProps {
  previewNavigation?: boolean;
  logoUrl?: string;
  btnText?: string;
  btnLink?: string;
  announcement?: AnnouncementBannerProps;
}

export default function Navbar({
  previewNavigation,
  logoUrl,
  btnText = "ดูเมนูอาหาร",
  btnLink = "/menu",
  announcement,
}: NavbarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();
  const menuPage = previewNavigation && pathname === "/menu";
  const bookingHref = pathname === "/" || (previewNavigation && ["/en","/zh"].includes(pathname)) ? "#booking" : "/#booking";
  const header = useRef<HTMLElement>(null);
  const headerTop = useRef<HTMLDivElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const mobileMenu = useRef<HTMLDivElement>(null);
  const desktopMenu = useRef<HTMLDivElement>(null);

  const closeMenu = useCallback((restoreFocus = false) => {
    setIsOpen(false);
    if (restoreFocus) menuButton.current?.focus();
  }, []);

  useEffect(() => {
    const updateMenuHeight = () => {
      const menuTop = headerTop.current?.getBoundingClientRect().bottom ?? 0;
      document.documentElement.style.setProperty("--restaurant-menu-top", `${menuTop}px`);
    };
    updateMenuHeight();
    const observer = new ResizeObserver(updateMenuHeight);
    if (headerTop.current) observer.observe(headerTop.current);
    window.addEventListener("resize", updateMenuHeight);
    window.visualViewport?.addEventListener("resize", updateMenuHeight);
    return () => {
      observer.disconnect();
      document.documentElement.style.removeProperty("--restaurant-menu-top");
      window.removeEventListener("resize", updateMenuHeight);
      window.visualViewport?.removeEventListener("resize", updateMenuHeight);
    };
  }, []);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => closeMenu());
    return () => window.cancelAnimationFrame(frame);
  }, [pathname, closeMenu]);

  useEffect(() => {
    if (!isOpen) return;

    const desktop = window.matchMedia("(min-width: 1280px)");
    const activeMenu = desktop.matches ? desktopMenu.current : mobileMenu.current;
    Array.from(activeMenu?.querySelectorAll("a") ?? []).find(link => link.getClientRects().length)?.focus();

    const bodyOverflow = document.body.style.overflow;
    const pageOverflow = document.documentElement.style.overflow;
    if (!desktop.matches) {
      document.body.style.overflow = "hidden";
      document.documentElement.style.overflow = "hidden";
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMenu(true);
      }
    };
    const handleOutside = (event: PointerEvent | FocusEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (
        !menuButton.current?.contains(target) &&
        !mobileMenu.current?.contains(target) &&
        !desktopMenu.current?.contains(target)
      ) {
        closeMenu();
      }
    };
    const handleBreakpoint = () => closeMenu(true);
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("focusin", handleOutside);
    desktop.addEventListener("change", handleBreakpoint);

    return () => {
      document.body.style.overflow = bodyOverflow;
      document.documentElement.style.overflow = pageOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("focusin", handleOutside);
      desktop.removeEventListener("change", handleBreakpoint);
    };
  }, [isOpen, closeMenu]);

  const navLinks = [
    { name: "หน้าแรก", href: "/" },
    { name: "เมืองลับแล", href: "/lablae" },
    { name: "รู้จักเรา", href: "/about" },
    { name: btnText, href: btnLink },
    { name: "เที่ยวลับแล", href: "/travel" },
    { name: "แวะลับแล", href: "/visit" },
    { name: "ตำราลับแลง", href: "/blog" },
  ];

  const travelLinks = [
    {name:"ประวัติเมืองลับแล", href:"/lablae"},
    {name:"แผนที่และที่เที่ยว", href:"/travel"},
    {name:"เรื่องกินและเรื่องน่ารู้", href:"/visit"},
  ];
  const menuLabel = btnLink === "/menu" && btnText === "ดูเมนูอาหาร" ? "เมนูและราคา" : btnText;
  const primaryLinks = previewNavigation ? [
    {name:"หน้าแรก",href:"/"}, {name:menuLabel,href:btnLink}, {name:"รู้จักเรา",href:"/about"},
    {name:"แผนที่และที่จอดรถ",href:"/directions"}
  ] : navLinks;

  const isActive = (href: string) => {
    if (href === "/") return ["/", "/en", "/zh"].includes(pathname);
    return pathname.startsWith(href);
  };

  const guide = previewNavigation && <details className="guide-links">
    <summary>เที่ยวเมืองลับแล <ChevronDown aria-hidden size={17}/></summary>
    {travelLinks.map(link => <Link key={link.href} href={link.href} onClick={() => closeMenu(true)}
      aria-current={isActive(link.href) ? "page" : undefined}>{link.name}</Link>)}
  </details>;

  return (
    <header ref={header} className="site-head sticky top-0 z-50">
      <div ref={headerTop}>
        {announcement?.enabled && Boolean(announcement.text) && (
          <AnnouncementBanner
            enabled={announcement.enabled}
            text={announcement.text}
            link={announcement.link}
            linkText={announcement.linkText}
            badge={announcement.badge}
          />
        )}
        <nav
          aria-label="เมนูหลัก"
          className={previewNavigation ? "site-navigation book-navigation" : "site-navigation"}
        >
          <div className="max-w-7xl mx-auto px-1 min-[360px]:px-4 sm:px-6 lg:px-8">
            <div className="site-navigation-inner">
              <div className="site-brand">
                <Link href="/" onClick={() => closeMenu()} className="flex items-center gap-3">
                  {logoUrl && (
                    <Image
                      src={logoUrl}
                      alt="บ้าน 100 ปี ลำลำลับแล"
                      aria-hidden={previewNavigation || undefined}
                      width={40}
                      height={40}
                      sizes="40px"
                      loading="eager"
                      unoptimized={!logoUrl.startsWith("/") || logoUrl.startsWith("//")}
                      className="object-contain shrink-0"
                      style={{ height: "40px", width: "40px" }}
                    />
                  )}
                  <div className="flex flex-col">
                    <span className="font-thai font-bold leading-tight">
                      ลำลำลับแล
                    </span>
                    <span className="font-thai text-accent leading-tight">
                      บ้าน 100 ปี
                    </span>
                  </div>
                </Link>
              </div>

              <div className="site-actions">
                <Languages path={pathname} />
                <div className="hidden xl:flex items-center space-x-4 whitespace-nowrap">
                  {primaryLinks.map((link) => (
                    <Link
                      key={link.name}
                      href={link.href}
                      onClick={() => closeMenu()}
                      aria-current={isActive(link.href) ? "page" : undefined}
                      className={`font-thai font-medium text-sm transition-colors duration-200 ${
                        isActive(link.href)
                          ? "text-accent border-b-2 border-accent pb-1 font-semibold"
                          : "text-[#f5ece1]/80 hover:text-accent"
                      }`}
                    >
                      {link.name}
                    </Link>
                  ))}
                  {!menuPage && <Link
                    href={bookingHref}
                    onClick={() => closeMenu()}
                    className="inline-flex items-center px-4 py-2 border border-accent/70 text-sm font-semibold rounded-full text-accent hover:bg-accent hover:text-[#1c120c] transition-all duration-300 shadow-md hover:scale-102"
                  >
                    {!previewNavigation && <Calendar aria-hidden="true" className="w-4 h-4 mr-1.5" />}
                    จองโต๊ะ
                  </Link>}
                </div>

                <div className="relative shrink-0">
                  <button
                    ref={menuButton}
                    type="button"
                    onClick={() => isOpen ? closeMenu(true) : setIsOpen(true)}
                    aria-expanded={isOpen}
                    aria-controls="restaurant-mobile-menu restaurant-desktop-menu"
                    className="inline-flex items-center justify-center min-h-11 min-w-11 p-2 rounded-xl text-accent hover:text-[#fff7ed] bg-[#241710]/80 border border-accent/30 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent cursor-pointer shadow-xs active:scale-95 transition-all"
                    aria-label={previewNavigation ? (isOpen ? "เพิ่มเติม · ปิดเมนู" : "เพิ่มเติม") : (isOpen ? "ปิดเมนู" : "เปิดเมนู")}
                  >
                    <span className="xl:hidden">
                      {isOpen ? <X aria-hidden="true" className="h-6 w-6" /> : <Menu aria-hidden="true" className="h-6 w-6" />}
                      {previewNavigation && <span className="more-label">{isOpen ? "ปิด" : "เพิ่มเติม"}</span>}
                    </span>
                    <span className="hidden xl:inline-flex items-center gap-1 font-thai text-sm font-medium">
                      เพิ่มเติม
                      <ChevronDown aria-hidden="true" className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                    </span>
                  </button>
                  <div
                    ref={desktopMenu}
                    id="restaurant-desktop-menu"
                    hidden={!isOpen}
                    className={`${isOpen ? "hidden xl:block" : "hidden"} absolute right-0 top-full mt-3 w-64 rounded-xl bg-[#261810] border border-accent/30 p-2 shadow-xl`}
                  >
                    {previewNavigation && <Link href="/blog" onClick={() => closeMenu(true)}>ตำราลับแลง</Link>}
                    {guide}
                    <Link
                      href="/shop"
                      onClick={() => closeMenu(true)}
                      aria-current={isActive("/shop") ? "page" : undefined}
                      className="block px-3 py-3 rounded-lg text-accent font-thai font-semibold hover:bg-accent/10 focus-visible:outline-2 focus-visible:outline-accent"
                    >
                      สั่งไส้อั่วส่งถึงบ้าน
                    </Link>
                  </div>
                </div>
              </div>
            </div>
            {previewNavigation && !isOpen && (
              <div className="book-shortcuts xl:hidden">
                {menuPage ? <Link href="/">หน้าแรก</Link> : (
                  <Link className="tablet-menu-link" href={btnLink}>{menuLabel}</Link>
                )}
                <Link className={menuPage ? undefined : "mobile-story-link"} href="/about" aria-current={isActive("/about") ? "page" : undefined}>รู้จักเรา</Link>
                <Link href="/directions" aria-current={isActive("/directions") ? "page" : undefined}>ทางมาร้าน</Link>
                {!menuPage && <Link href={bookingHref}>จองโต๊ะ</Link>}
              </div>
            )}
          </div>
        </nav>
      </div>

      <div
        ref={mobileMenu}
        id="restaurant-mobile-menu"
        hidden={!isOpen}
        aria-label="เมนูเว็บไซต์"
        role="navigation"
        style={{ maxHeight: "calc(100dvh - var(--restaurant-menu-top, 120px))" }}
        className="xl:hidden overflow-y-auto overscroll-contain touch-pan-y bg-[#261810] border-b border-accent/20"
      >
        <div className="px-2 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] space-y-1 sm:px-3">
          {primaryLinks.map((link) => (
            <Link
              key={link.name}
              href={link.href}
              onClick={() => closeMenu(true)}
              aria-current={isActive(link.href) ? "page" : undefined}
              className={`block px-3 py-2 rounded-md text-base font-medium font-thai focus-visible:outline-2 focus-visible:outline-accent ${
                isActive(link.href)
                  ? "bg-accent/15 text-accent font-semibold"
                  : "text-[#f5ece1]/80 hover:bg-accent/10 hover:text-accent"
              }`}
            >
              {link.name}
            </Link>
          ))}
          {previewNavigation && <Link href="/blog" onClick={() => closeMenu(true)}>ตำราลับแลง</Link>}
          {guide}
          {!menuPage && <Link
            href={bookingHref}
            onClick={() => closeMenu(true)}
            className="flex items-center justify-center w-full px-4 py-3 mt-4 text-center text-accent border border-accent/50 bg-accent/10 hover:bg-accent hover:text-[#1c120c] rounded-full font-thai font-bold transition-all shadow-md focus-visible:outline-2 focus-visible:outline-accent"
          >
            {!previewNavigation && <Calendar aria-hidden="true" className="w-4 h-4 mr-2" />}
            จองโต๊ะอาหารล่วงหน้า
          </Link>}
          <Link
            href="/shop"
            onClick={() => closeMenu(true)}
            aria-current={isActive("/shop") ? "page" : undefined}
            className="block px-4 py-3 text-center text-accent font-thai font-semibold rounded-xl hover:bg-accent/10 focus-visible:outline-2 focus-visible:outline-accent"
          >
            สั่งไส้อั่วส่งถึงบ้าน
          </Link>
        </div>
      </div>
    </header>
  );
}
