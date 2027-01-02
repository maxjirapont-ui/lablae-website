"use client";
import { translatedDescriptions } from "@/lib/menu-translations";
import {dishNames} from "@/lib/dishNames";
import React, { useState, useMemo, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { MenuItem } from "@/lib/data";
import { menuDescription, menuPrice, menuPriceLabel } from "@/lib/menu-display";
import { ArrowRight, Search, Sparkles, Utensils } from "lucide-react";

interface MenuListProps {
  initialItems: MenuItem[];
  initialCategory: string;
  layoutStyle?: string;
  showSearch?: boolean;
  categoriesOrder?: string;
}

export default function MenuList({
  initialItems,
  initialCategory,
  layoutStyle = "grid",
  showSearch = true,
  categoriesOrder = "เซตขันโตก,ของทอด/ย่าง,ลาบ/แกง,น้ำพริก / เครื่องเคียง,ส้มตำบ้าน 100 ปี,ข้าวพันผัก,เครื่องดื่มและน้ำสมุนไพร,ข้าวและเส้น,อาหารพื้นบ้าน,จานเดียว,กับข้าว,เครื่องดื่ม",
}: MenuListProps) {
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [failedPhotos, setFailedPhotos] = useState<Set<string>>(() => new Set());

  const orderedItems = useMemo(() => [...initialItems].sort((a, b) => {
    const isHouseKhantoke = (name: string) => /ขันโตก\s*บ้าน\s*100\s*ปี/.test(name);
    return Number(isHouseKhantoke(b.name)) - Number(isHouseKhantoke(a.name));
  }), [initialItems]);

  // Map database categories into user-friendly grouped categories based on user customization order
  const categoryGroups = useMemo(() => {
    const list = categoriesOrder
      .split(",")
      .map((c) => c.trim())
      .map((c) => {
        if (c === "เซทขันโตก") return "เซตขันโตก";
        if (c === "เครื่องดื่มดับแซ่บ & น้ำสมุนไพร") return "เครื่องดื่มและน้ำสมุนไพร";
        if (c === "ของหวาน & ทานเล่น") return "ของหวานและของกินเล่น";
        return c;
      })
      .filter(Boolean);
    const actual = new Set(orderedItems.map(item => getGroupForCategory(item.category)));
    return ["ทั้งหมด",
      ...(orderedItems.some(item => item.is_recommended) ? ["เมนูแนะนำ"] : []),
      ...(orderedItems.some(item => item.is_seasonal) ? ["อาหารตามฤดูกาล"] : []),
      ...new Set([...list.filter(group => actual.has(group)), ...actual]),
    ];
  }, [categoriesOrder, orderedItems]);

  function getGroupForCategory(dbCategory: string): string {
    const cat = dbCategory.trim();
    if (cat.includes("ขันโตก")) return "เซตขันโตก";
    if (cat.includes("ของทอด") || cat.includes("ย่าง")) return "ของทอด/ย่าง";
    if (cat.includes("ลาบ") || cat.includes("แกง")) return "ลาบ/แกง";
    if (cat.includes("น้ำพริก") || cat.includes("เครื่องเคียง")) return "น้ำพริก / เครื่องเคียง";
    if (cat.includes("ส้มตำ")) return "ส้มตำบ้าน 100 ปี";
    if (cat.includes("ข้าวพันผัก") || cat.includes("ข้าวแคบ")) return "ข้าวพันผัก";
    if (cat.includes("ดับแซ่บ") || cat.includes("สมุนไพร")) return "เครื่องดื่มและน้ำสมุนไพร";
    if (cat.includes("ข้าวและเส้น") || cat.includes("ท๊อปปิ้ง")) return "ข้าวและเส้น";
    if (cat.includes("อาหารพื้นบ้าน") || cat.includes("อาหารถิ่น")) return "อาหารพื้นบ้าน";
    if (cat.includes("จานเดียว") || cat.includes("จานยักษ์")) return "จานเดียว";
    if (cat.includes("กับข้าว") || cat.includes("เมนูต้ม")) return "กับข้าว";
    if (cat.includes("ทานเล่น") || cat.includes("ของกินเล่น") || cat.includes("ของฝาก")) return "ของหวานและของกินเล่น";
    if (cat.includes("เครื่องดื่ม") || cat.includes("น้ำชง")) return "เครื่องดื่ม";
    
    // Direct matches
    if (cat === "เซทขันโตก" || cat === "เซตขันโตก") return "เซตขันโตก";
    if (cat === "ของทอด/ย่าง") return "ของทอด/ย่าง";
    if (cat === "ลาบ/แกง") return "ลาบ/แกง";
    if (cat === "น้ำพริก / เครื่องเคียง") return "น้ำพริก / เครื่องเคียง";
    if (cat === "ส้มตำบ้าน 100 ปี") return "ส้มตำบ้าน 100 ปี";
    if (cat === "ข้าวพันผัก") return "ข้าวพันผัก";
    if (cat === "เครื่องดื่มดับแซ่บ & น้ำสมุนไพร" || cat === "เครื่องดื่มและน้ำสมุนไพร") return "เครื่องดื่มและน้ำสมุนไพร";
    if (cat === "ข้าวและเส้น") return "ข้าวและเส้น";
    return "กับข้าว"; // Fallback default
  };

  const results = useRef<HTMLDivElement>(null);
  const query = searchQuery.trim().toLowerCase();
  const category = categoryGroups.includes(selectedCategory) ? selectedCategory : "ทั้งหมด";
  function changeFilter(value: string, group: string) {
    const container = results.current;
    if (container && container.getBoundingClientRect().top < 0) {
      container.scrollIntoView({block:"start", behavior:"instant"});
    }
    setSearchQuery(value);
    setSelectedCategory(group);
    // Share the selected menu section, never the free text typed into search.
    if (!value && categoryGroups.includes(group)) {
      const url = new URL(window.location.href);
      url.searchParams.set("category", group);
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    }
  }

  const sections = useMemo(() => {
    // Keep the menu's order within each tier. A set mentioning a dish is never a name match.
    const groups = new Map<string, MenuItem[]>();
    const add = (label: string, item: MenuItem) => {
      const list = groups.get(label);
      if (list) list.push(item);
      else groups.set(label, [item]);
    };
    const tiers = ["ตรงกับชื่อเมนู", "ชื่อเมนูที่มีคำว่า", "พบในรายละเอียดชุด", "พบในคำอธิบาย"];
    for (const item of orderedItems) {
      const group = getGroupForCategory(item.category);
      if (query) {
        const names = [item.name, ...(dishNames[item.name.trim()] ?? [])].map(name => name.trim().toLowerCase());
        if (names.includes(query)) add(tiers[0], item);
        else if (names.some(name => name.includes(query))) add(tiers[1], item);
        else if (item.description) {
          const desc = menuDescription(item.description).trim();
          if ([desc, ...(translatedDescriptions[desc] ?? [])].some(text => text.toLowerCase().includes(query))) {
            add(group === "เซตขันโตก" ? tiers[2] : tiers[3], item);
          }
        }
      } else if (category === "ทั้งหมด") add(group, item);
      else if (category === group || (category === "เมนูแนะนำ" && item.is_recommended)
        || (category === "อาหารตามฤดูกาล" && item.is_seasonal)) add(category, item);
    }
    return (query ? tiers : categoryGroups).filter(label => groups.has(label)).map(label => {
      const items = groups.get(label)!;
      if (!query && category === "ทั้งหมด") {
        // Use the first photograph already assigned to this section. Never borrow another dish’s image.
        const first = items.findIndex(item => item.image_url?.trim());
        if (first > 0) items.unshift(...items.splice(first, 1));
      }
      return {label, items};
    });
  }, [orderedItems, category, categoryGroups, query]);
  const filteredItems = sections.flatMap(section => section.items);

  const picks = !query && category === "เมนูแนะนำ" && layoutStyle === "classic";
  const allButton = (
    <button type="button" className="menu-show-all min-h-11 text-accent underline"
      onClick={() => changeFilter("", "ทั้งหมด")}>
      ดูทั้งหมด ({initialItems.length}) <ArrowRight size={16} aria-hidden />
    </button>
  );

  // Render method for classic items
  const renderClassicItem = (item: MenuItem) => {
    const isOutOfStock = item.available === 0;
    const photo = item.image_url?.trim();
    const isFirstPick = picks && item.id === sections[0]?.items[0]?.id;
    return (
      <div
        key={item.id}
        data-set={getGroupForCategory(item.category) === "เซตขันโตก" || undefined}
        className="menu-row flex flex-col overflow-hidden rounded-2xl bg-[#241710] border border-accent/20 hover:border-accent/45 shadow-xs hover:shadow-md transition-all font-thai group"
      >
        {photo && !failedPhotos.has(photo) ? (
          <div className="relative aspect-[4/3] w-full overflow-hidden shrink-0 border-b border-accent/20 bg-[#1a100a]">
            <Image
              src={photo}
              onError={() => setFailedPhotos(previous => new Set(previous).add(photo))}
              fill sizes={picks
                ? "(max-width: 767px) 92vw, (max-width: 1240px) 46vw, 560px"
                : "(max-width: 767px) 32vw, (max-width: 1180px) 18vw, 205px"}
              unoptimized={!photo.startsWith("/") || photo.startsWith("//")}
              alt={item.name}
              loading={isFirstPick || /ขันโตก\s*บ้าน\s*100\s*ปี/.test(item.name) ? "eager" : "lazy"}
              fetchPriority={isFirstPick ? "high" : "auto"}
              decoding="async"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
            {isOutOfStock && (
              <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                <span className="text-xs md:text-[10px] text-white font-bold bg-rose-900 px-1.5 py-0.5 rounded">หมด</span>
              </div>
            )}
          </div>
        ) : null}
        <div className="flex-grow min-w-0 w-full p-4 sm:p-5">
          <div className="flex items-baseline gap-2">
            <h3 className={`font-bold text-lg sm:text-xl text-[#f7eee3] flex flex-wrap items-center gap-1.5 ${isOutOfStock ? 'opacity-50' : ''}`}>
              <span>{item.name}</span>
              {!picks && item.is_recommended === 1 && (
                <span className="inline-flex items-center gap-0.5 text-xs md:text-[9px] text-amber-300 bg-amber-950/70 border border-amber-600/40 px-1.5 py-0.5 rounded-full font-normal">
                  <Sparkles className="w-2.5 h-2.5" /> แนะนำ
                </span>
              )}
              {item.is_seasonal === 1 && (
                <span className="inline-flex items-center gap-0.5 text-xs md:text-[9px] text-emerald-300 bg-emerald-950/70 border border-emerald-600/40 px-1.5 py-0.5 rounded-full font-normal">
                  ตามฤดูกาล
                </span>
              )}
              {isOutOfStock && (
                <span className="text-xs md:text-[9px] text-rose-300 bg-rose-950/70 border border-rose-600/40 px-1.5 py-0.5 rounded font-normal">
                  หมดชั่วคราว
                </span>
              )}
            </h3>
            <div className="flex-grow border-b border-dotted border-accent/25 min-w-[12px] h-1 self-center" style={{ transform: 'translateY(4px)' }} />
            <span className="font-bold text-base sm:text-lg text-accent shrink-0">
              {menuPrice(item.price)}{getGroupForCategory(item.category) === "เซตขันโตก" && " / ชุด"}
            </span>
          </div>
          {item.description && (
            <p className="text-sm text-[#f7eee3]/85 mt-2 leading-relaxed">
              {menuDescription(item.description)}
            </p>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="menu-results space-y-4 font-thai" data-picks={picks || undefined} ref={results}>
      <div className="menu-tools">
        {showSearch && <div className="relative min-w-0">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-accent pointer-events-none" size={16} aria-hidden />
          <input type="search" aria-label="ค้นหาเมนูอาหาร" placeholder="ค้นหาอาหาร"
            value={searchQuery} onChange={e => changeFilter(e.target.value, "ทั้งหมด")}
            className="block w-full pl-9 pr-2 py-2 border border-accent/25 bg-wood-dark text-base min-h-11" />
        </div>}
        <label className="min-w-0">
          <span className="sr-only">เลือกหมวดอาหาร</span>
          <select value={query ? "" : category} onChange={e => changeFilter("", e.target.value)}
            className="block min-h-11 w-full border border-accent/30 bg-wood-dark px-2 py-2 text-base">
            {query && <option value="" disabled>ทุกหมวด</option>}
            {categoryGroups.map(group => <option key={group} value={group}>{group === "ทั้งหมด" ? (query ? "ดูทั้งหมด" : "ทุกหมวด") : group}</option>)}
          </select>
        </label>
        <Link href="/#booking" className="bg-accent text-wood-dark">จองโต๊ะ</Link>
      </div>
      {!picks && <div className="menu-count flex items-center justify-between text-sm text-primary">
        <span role="status">{String(filteredItems.length) + " รายการ"}</span>
        {(searchQuery || category !== "ทั้งหมด") && allButton}
      </div>}

      {/* Menu List/Grid Container */}
      {filteredItems.length > 0 ? (
        layoutStyle === "classic" ? (
          <div className="space-y-8">
            {sections.map(({label, items}) => (
              <div key={label} className="menu-section space-y-3">
                <div className="flex items-center gap-4">
                  <h2 className="font-bold text-lg text-accent"><span role={picks ? "status" : undefined}>{label} {query && label === "ชื่อเมนูที่มีคำว่า" && <bdi translate="no">“{searchQuery.trim()}” </bdi>}({items.length})</span></h2>
                  <div className="flex-grow h-px bg-accent/20" />
                  {picks && allButton}
                </div>
                <div className="menu-columns grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
                  {items.map(renderClassicItem)}
                </div>
                {picks && <div className="flex justify-center">{allButton}</div>}
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((item) => {
              const isOutOfStock = item.available === 0;
              return (
                <div
                  key={item.id}
                  className={`wood-card rounded-2xl overflow-hidden flex flex-col justify-between h-full bg-[#261810] border border-accent/20 relative ${
                    isOutOfStock ? "opacity-60 border-stone-700" : ""
                  }`}
                >
                  {/* Out of Stock Label */}
                  {isOutOfStock && (
                    <div className="absolute inset-0 bg-black/50 backdrop-blur-[1px] flex items-center justify-center z-10 rounded-2xl">
                      <span className="bg-[#1c120c]/95 text-white font-bold text-xs sm:text-sm px-4 py-2 rounded-full shadow-lg font-thai border border-accent/40">
                        ของหมดชั่วคราว
                      </span>
                    </div>
                  )}

                  {/* Menu Item Image or Decorative Accent Header */}
                  {item.image_url && item.image_url.trim() !== "" ? (
                    <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-accent/15">
                      <Image
                        src={item.image_url}
                        fill sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
                        unoptimized={!item.image_url.startsWith("/") || item.image_url.startsWith("//")}
                        alt={item.name}
                        loading={/ขันโตก\s*บ้าน\s*100\s*ปี/.test(item.name) ? "eager" : "lazy"}
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                      />
                    </div>
                  ) : (
                    <div className="h-12 w-full bg-gradient-to-r from-accent/10 via-accent/5 to-accent/10 border-b border-accent/15 flex items-center justify-between px-4">
                      <span className="text-[10px] font-bold text-accent tracking-wide font-thai">
                        สำรับลับแล
                      </span>
                      <Utensils className="w-3.5 h-3.5 text-accent/40" />
                    </div>
                  )}

                  <div className="p-5 flex-grow flex flex-col justify-between space-y-4">
                    <div>
                      {/* Category pill */}
                      <div className="flex items-center justify-between gap-1 flex-wrap">
                        <span className="px-2.5 py-0.5 rounded-full bg-accent/20 text-accent text-[10px] font-semibold border border-accent/25">
                          {getGroupForCategory(item.category)}
                        </span>
                        <div className="flex items-center gap-1">
                          {item.is_recommended === 1 && (
                            <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-amber-950/70 text-amber-300 border border-amber-800/50 text-xs md:text-[9px] font-bold">
                              ★ แนะนำ
                            </span>
                          )}
                          {item.is_seasonal === 1 && (
                            <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-emerald-950/70 text-emerald-300 border border-emerald-800/50 text-xs md:text-[9px] font-bold">
                              ตามฤดูกาล
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Name */}
                      <h3 className="font-bold text-base sm:text-lg text-primary mt-3 leading-tight line-clamp-2">
                        {item.name}
                      </h3>

                      {/* Description */}
                      {item.description && (
                        <p className="text-sm text-[#f5ece1]/85 mt-2 leading-relaxed">
                          {menuDescription(item.description)}
                        </p>
                      )}
                    </div>

                    {/* Price */}
                    <div className="flex items-center justify-between pt-3 border-t border-accent/15">
                      <span className="text-sm text-[#f5ece1]/80">{menuPriceLabel(item.category)}</span>
                      <span className="font-bold text-base sm:text-lg text-accent">
                        {menuPrice(item.price)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        <div
          className="text-center py-16 bg-[#261810]/60 rounded-2xl border border-dashed border-accent/20"
          aria-live="polite"
        >
          <p className="text-accent/80 font-semibold text-sm">
            {query
              ? <>ไม่พบเมนูที่ตรงกับ <b translate="no">“{searchQuery.trim()}”</b></>
              : selectedCategory === "ทั้งหมด"
                ? "ขณะนี้ยังไม่มีรายการอาหาร"
                : `หมวด “${selectedCategory}” ยังไม่มีรายการอาหาร`}
          </p>
          {(searchQuery || selectedCategory !== "ทั้งหมด") && <button type="button"
            onClick={() => changeFilter("", "ทั้งหมด")}
            className="mt-4 min-h-11 rounded-xl border border-accent/30 px-4 py-2 text-base text-accent">ดูเมนูทั้งหมด</button>}
        </div>
      )}
    </div>
  );
}
