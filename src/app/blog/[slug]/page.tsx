import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getArticleBySlug, getArticles } from "@/lib/data";
import { ArrowLeft, BookOpen, ChevronLeft, ChevronRight, Bookmark } from "lucide-react";

import type { Metadata } from "next";
import { pageMetadata, SITE_URL, SHARE_IMAGE, serializeJsonLd } from "@/lib/seo";

export const revalidate = 0; // Disable static cache

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);

  if (!article) {
    return {
      title: "ไม่พบบทความ",
      robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
    };
  }

  const title = article.title;
  const description = article.excerpt || article.content.substring(0, 160).replace(/\n/g, " ");

  return {
    ...pageMetadata(title, description, `/blog/${encodeURIComponent(article.slug)}`),
    openGraph: {
      title,
      description,
      type: "article",
      locale: "th_TH",
      url: `${SITE_URL}/blog/${encodeURIComponent(article.slug)}`,
      images: [{ url: article.image_url || SHARE_IMAGE, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [article.image_url || SHARE_IMAGE],
    },
  };
}

export default async function BlogDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);

  if (!article) {
    notFound();
  }

  // Find previous and next chapters
  const allArticles = await getArticles();
  const currentIndex = allArticles.findIndex((a) => a.slug === slug);
  const prevChapter = currentIndex > 0 ? allArticles[currentIndex - 1] : null;
  const nextChapter = currentIndex >= 0 && currentIndex < allArticles.length - 1 ? allArticles[currentIndex + 1] : null;

  // Process text paragraphs
  const renderParagraphs = (content: string) => {
    return content.split("\n").map((line, idx) => {
      const trimmed = line.trim();
      if (!trimmed) return null;

      if (trimmed.startsWith("• ") || trimmed.startsWith("- ")) {
        return (
          <li key={idx} className="font-thai text-sm sm:text-base text-[#f5ece1]/90 ml-6 list-disc mb-2 leading-relaxed">
            {trimmed.substring(2)}
          </li>
        );
      }

      if (trimmed.startsWith("“") || trimmed.startsWith("\"")) {
        return (
          <blockquote key={idx} className="font-thai text-base sm:text-lg font-bold text-primary my-4 pl-4 border-l-4 border-accent italic bg-[#1a100a]/60 p-4 rounded-r-xl">
            {trimmed}
          </blockquote>
        );
      }

      return (
        <p key={idx} className="font-thai text-sm sm:text-base text-[#f5ece1]/90 mb-4 leading-relaxed indent-4">
          {trimmed}
        </p>
      );
    });
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 sm:px-6 lg:px-8 space-y-8 font-thai">
      {/* Back button */}
      <div className="flex justify-between items-center">
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:brightness-110 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          กลับสู่สารบัญตำราลับแลง
        </Link>
        {process.env.HOME_DESIGN_PREVIEW !== "1" && <span className="text-sm text-primary/75">
          ตอนที่ {currentIndex + 1} จาก {allArticles.length}
        </span>}
      </div>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd({
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Article",
            "@id": `${SITE_URL}/blog/${encodeURIComponent(article.slug)}#article`,
            headline: article.title,
            description: article.excerpt || undefined,
            inLanguage: "th-TH",
            mainEntityOfPage: `${SITE_URL}/blog/${encodeURIComponent(article.slug)}`,
            image: new URL(article.image_url || SHARE_IMAGE, SITE_URL).href,
            publisher: { "@id": `${SITE_URL}/#restaurant` },
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "บ้าน 100 ปี ลำลำลับแล", item: SITE_URL },
              { "@type": "ListItem", position: 2, name: "เรื่องเล่าเมืองลับแล", item: `${SITE_URL}/blog` },
              { "@type": "ListItem", position: 3, name: article.title, item: `${SITE_URL}/blog/${encodeURIComponent(article.slug)}` },
            ],
          },
        ],
      }) }} />
      {/* Book Reader Card */}
      <article className="wood-card bg-[#241710] rounded-3xl p-6 sm:p-12 border border-accent/20 shadow-md space-y-8">
        {/* Chapter Header */}
        <div className="space-y-3 border-b border-accent/15 pb-6 text-center">
          {process.env.HOME_DESIGN_PREVIEW !== "1" && article.part_title && (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-accent uppercase tracking-wider">
              <Bookmark className="w-3.5 h-3.5" />
              {article.part_title}
            </span>
          )}

          <h1 className="text-2xl sm:text-4xl font-bold text-primary leading-tight">
            {article.title}
          </h1>

          <div className="text-xs text-[#f5ece1]/75 pt-1">
            หนังสือ “ลับแลง — ตำราเล่าเรื่องแห่งเมืองที่อดีตยังกินได้” · บ้าน 100 ปี ลำลำลับแล
          </div>
        </div>

        {/* Chapter Body */}
        <div className="text-justify pt-2">
          {renderParagraphs(article.content)}
        </div>

        {/* Signature Ornament */}
        <div className="text-center pt-6 pb-2 text-accent/50 text-xl tracking-widest">
          ❦
        </div>
      </article>

      <aside className="rounded-2xl border border-accent/25 bg-[#241710] p-5 font-thai space-y-3">
        <h2 className="text-lg font-bold text-primary">แวะมากินข้าวที่บ้าน 100 ปี</h2>
        <p className="text-sm leading-relaxed text-primary/80"><Link href="/" className="underline underline-offset-4">บ้าน 100 ปี ลำลำลับแล ร้านอาหารลับแล</Link> อยู่ใต้ถุนบ้านไม้ของครอบครัว ในจังหวัดอุตรดิตถ์ เสิร์ฟอาหารล้านนาผสมสุโขทัย</p>
        <div className="flex flex-wrap gap-x-5 gap-y-3 text-sm text-accent">
          <Link href="/menu" className="underline underline-offset-4">ดูเมนูและราคาอาหาร</Link>
          <Link href="/directions" className="underline underline-offset-4">ดูแผนที่มาร้าน</Link>
          <Link href="/#booking" className="underline underline-offset-4">จองโต๊ะล่วงหน้า</Link>
        </div>
      </aside>

      {/* Chapter Pagination (Next / Previous) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
        {prevChapter ? (
          <Link
            href={`/blog/${prevChapter.slug}`}
            className="p-4 rounded-2xl wood-card bg-[#241710] hover:bg-[#2d1d14] border border-accent/20 hover:border-accent/50 text-left space-y-1 transition-all group"
          >
            <span className="text-sm text-[#f5ece1]/75 flex items-center gap-1 group-hover:text-accent transition-colors">
              <ChevronLeft className="w-3 h-3" />
              บทก่อนหน้า
            </span>
            <p className="font-bold text-xs sm:text-sm text-primary group-hover:text-accent line-clamp-1">
              {prevChapter.title}
            </p>
          </Link>
        ) : (
          <div />
        )}

        {nextChapter && (
          <Link
            href={`/blog/${nextChapter.slug}`}
            className="p-4 rounded-2xl wood-card bg-[#241710] hover:bg-[#2d1d14] border border-accent/20 hover:border-accent/50 text-right space-y-1 transition-all group sm:col-start-2"
          >
            <span className="text-sm text-[#f5ece1]/75 flex items-center justify-end gap-1 group-hover:text-accent transition-colors">
              บทถัดไป
              <ChevronRight className="w-3 h-3" />
            </span>
            <p className="font-bold text-xs sm:text-sm text-primary group-hover:text-accent line-clamp-1">
              {nextChapter.title}
            </p>
          </Link>
        )}
      </div>
    </div>
  );
}
