import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { pageMetadata } from "@/lib/seo";
import { visitArticles } from "@/lib/visit-articles";

export const revalidate = 3600;
export const metadata = pageMetadata("แวะลับแล เรื่องกินและเรื่องน่ารู้ก่อนมาร้าน", "เรื่องกิน ที่เที่ยว และเรื่องน่ารู้ก่อนมาหาเรา อ่านเรื่องจากเพจลำลำลับแล เลือกอาหาร วางแผนเดินทาง และเตรียมมาทานกับครอบครัว", "/visit");

export default function VisitPage() {
  const lead = visitArticles.find(article => article.slug === "khantoke-for-two");
  return <div className="visit-index">
    <h1>ก่อนมาร้าน</h1>
    {lead && <Link href={`/visit/${lead.slug}`} className="visit-lead">
      <div>
        <h2>มาสองคน สั่งอะไรดี</h2>
        <p>ขันโตกบ้าน 100 ปี มีอะไรบ้าง <ArrowRight aria-hidden size={17}/></p>
      </div>
      <Image src={lead.image} alt={lead.imageAlt} width={2033} height={2125}
        sizes="(max-width: 700px) 88vw, 410px" loading="eager"/>
    </Link>}
    {visitArticles.filter(article => article !== lead).map(article =>
      <Link className="visit-question" key={article.slug} href={`/visit/${article.slug}`}>
        {article.title}<ArrowRight aria-hidden size={18}/>
      </Link>)}
    <Link className="visit-question" href="/travel">แผนที่เที่ยวลับแล <ArrowRight aria-hidden size={18}/></Link>
    <Link className="visit-question" href="/blog">เปิดตำราลับแลง <ArrowRight aria-hidden size={18}/></Link>
  </div>;
}
