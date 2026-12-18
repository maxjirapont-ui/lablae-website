import React from "react";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import HouseDrawing from "@/components/HouseDrawing";
import { getArticles, Article } from "@/lib/data";
import { ChevronRight, Bookmark, ArrowUpRight } from "lucide-react";

export const revalidate = 0; // Disable static cache
export const metadata = pageMetadata(
  "เรื่องเล่าเมืองลับแล อาหารพื้นบ้าน และตำราลับแลง",
  "อ่านตำราลับแลง เรื่องเล่าเมืองลับแล อุตรดิตถ์ บันทึกครัวโบราณ อาหารพื้นบ้าน และวิถีชีวิตจากครอบครัวบ้าน 100 ปี ลำลำลับแล",
  "/blog",
);

export default async function BlogListingPage() {
  const articles = await getArticles();

  // Group chapters by part_title
  const grouped: { [key: string]: Article[] } = {};
  articles.forEach((art) => {
    const key = art.part_title || "บททั่วไป";
    if (!grouped[key]) {
      grouped[key] = [];
    }
    grouped[key].push(art);
  });

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 sm:px-6 lg:px-8 space-y-12">
      <div className="text-center space-y-3">
        {process.env.HOME_DESIGN_PREVIEW === "1" && <HouseDrawing/>}
        <h1 className="text-3xl sm:text-5xl font-bold font-thai text-primary">ตำราลับแลง</h1>
        <p className="text-base font-thai text-accent">เรื่องบ้านเรา อาหาร และเมืองลับแล</p>
        <nav aria-label="เลือกเรื่องที่อยากอ่าน" className="chapter-index flex flex-wrap items-center justify-center gap-x-6">
          {[
            {part: 5, label: "เรื่องบ้าน"},
            {part: 4, label: "อาหาร"},
            {part: 1, label: "เมืองลับแล"},
          ].map(({part,label}) => articles.some(article => article.part_number === part) && (
            <a key={part} href={`#part-${part}`} className="inline-flex min-h-11 items-center gap-2 text-accent underline underline-offset-4">
              {label}
            </a>
          ))}
        </nav>
        <p className="text-sm text-primary/75">รวมทั้งสิ้น {articles.length} บท</p>
      </div>

      {/* Chapters Grouped by Parts */}
      <div className="space-y-10">
        {Object.entries(grouped).map(([partTitle, chapterList]) => (
          <div key={partTitle} id={`part-${chapterList[0].part_number}`} tabIndex={-1} className="space-y-4 scroll-mt-24">
            {/* Part Header */}
            <div className="flex items-center gap-3 border-b border-primary/10 pb-3">
              <Bookmark className="w-4 h-4 text-accent" />
              <h2 className="text-lg sm:text-xl font-bold font-thai text-primary">
                {partTitle}
              </h2>
              <span className="text-xs font-thai text-primary/75 ml-auto">
                {chapterList.length} ตอน
              </span>
            </div>

            {/* Chapters Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {chapterList.map((chapter) => (
                <Link
                  key={chapter.id}
                  href={`/blog/${chapter.slug}`}
                  className="group wood-card bg-[#241710] hover:bg-[#2d1d14] p-5 rounded-2xl border border-accent/20 hover:border-accent/50 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex justify-between items-start gap-2">
                      <h3 className="font-thai font-bold text-sm sm:text-base text-primary group-hover:text-accent transition-colors leading-snug">
                        {chapter.title}
                      </h3>
                      <ArrowUpRight className="w-4 h-4 text-accent/60 group-hover:text-accent group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
                    </div>

                    <p className="font-thai text-xs text-primary/70 line-clamp-2 leading-relaxed">
                      {chapter.excerpt || chapter.content.substring(0, 120)}
                    </p>
                  </div>

                  <div className="pt-3 mt-3 border-t border-accent/15 flex items-center justify-between text-sm font-thai text-primary/75">
                    <span className="group-hover:text-accent font-semibold transition-colors flex items-center gap-1">
                      เปิดอ่านบทนี้
                      <ChevronRight className="w-3 h-3" />
                    </span>
                    <span>อ่าน ~2-3 นาที</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
