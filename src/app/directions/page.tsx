import { Clock, MapPin, Navigation, Phone } from "lucide-react";
import { getSetting } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";
import { HOUSE_MAP_EMBED, HOUSE_MAP_URL, restaurantAddress } from "@/lib/restaurant-location";
import VisitQuestions from "@/components/VisitQuestions";

export const revalidate = 0;

export const metadata = pageMetadata(
  "แผนที่และที่จอดรถที่ลับแล อุตรดิตถ์",
  "มาบ้าน 100 ปี ลำลำลับแล ทางซุ้มวัดป่ายาง ดูคลิปทางเข้าจากซุ้มประตูเมืองลับแล เปิดหมุด Google Maps หรือโทรถามทางกับร้าน มีที่จอดรถที่ร้าน",
  "/directions",
  "/images/visit/house.jpg",
  "เรือนไม้สีแดงของร้านลำลำลับแล บ้าน 100 ปี หลังวัดป่ายาง",
);

export default async function DirectionsPage() {
  const restaurantName =
    (await getSetting("restaurant_name")) || "บ้าน 100 ปี ลำลำลับแล";
  const address = restaurantAddress(await getSetting("address"));
  const hours =
    (await getSetting("hours")) || "เปิดทุกวัน 10.00 - 20.00 น.";
  const phone = (await getSetting("phone")) || "095-628-3125";
  const googleMapsUrl = (await getSetting("google_maps_url")) || HOUSE_MAP_URL;
  const phoneHref = `tel:${phone.replace(/[^\d+]/g, "")}`;

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <section className="overflow-hidden rounded-3xl border border-accent/25 bg-[#241710] shadow-2xl">
        <div className="p-6 sm:p-8">
          <div className="mb-5 flex items-start gap-3">
            <div className="rounded-2xl bg-accent/20 p-3 text-accent">
              <Navigation className="h-6 w-6" />
            </div>
            <div>
              <p className="mb-1 font-thai text-xs font-bold tracking-wide text-accent">
                เดินทางมาหาเรา
              </p>
              <h1 className="font-thai text-2xl font-bold text-primary sm:text-4xl">
                แผนที่มาร้าน
              </h1>
              <p className="mt-2 font-thai text-sm text-primary/70">
                {restaurantName} อำเภอลับแล จังหวัดอุตรดิตถ์
              </p>
            </div>
          </div>

          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mb-5 flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-4 font-thai text-sm font-bold text-[#1a100a] transition hover:brightness-110 sm:text-base"
          >
            <Navigation className="h-5 w-5" />
            เปิด Google Maps เพื่อนำทาง
          </a>

          <p className="mb-4 flex flex-wrap items-center justify-between gap-x-4 leading-8">มีที่จอดรถที่ร้าน <a className="inline-flex items-center min-h-11 underline text-accent" href="https://www.facebook.com/reel/1149917793384285/" target="_blank" rel="noopener noreferrer">ดูคลิปทางเข้าจากซุ้มประตูเมืองลับแล</a></p>
        </div>

        <div className="grid gap-px border-t border-accent/20 bg-accent/20 md:grid-cols-3">
          <div className="flex gap-3 bg-[#1f140e] p-5 sm:p-6">
            <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
            <div>
              <h2 className="font-thai text-sm font-bold text-primary">ที่อยู่ร้าน</h2>
              <p className="mt-1 font-thai text-xs leading-relaxed text-primary/75">{address}</p>
            </div>
          </div>

          <div className="flex gap-3 bg-[#1f140e] p-5 sm:p-6">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
            <div>
              <h2 className="font-thai text-sm font-bold text-primary">เวลาเปิดร้าน</h2>
              <p className="mt-1 font-thai text-xs text-primary/75">{hours}</p>
            </div>
          </div>

          <a
            href={phoneHref}
            className="flex gap-3 bg-[#1f140e] p-5 transition hover:bg-[#2b1b12] sm:p-6"
          >
            <Phone className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
            <div>
              <h2 className="font-thai text-sm font-bold text-primary">โทรสอบถามเส้นทาง</h2>
              <p className="mt-1 font-thai text-xs text-primary/75">{phone}</p>
            </div>
          </a>
        </div>
        <div className="mt-5 overflow-hidden rounded-2xl border border-accent/20">
          <iframe
            title={`แผนที่ ${restaurantName}`}
            src={HOUSE_MAP_EMBED}
            className="block h-[58vh] min-h-[420px] w-full"
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
      </section>
      <VisitQuestions kind="directions" />
    </div>
  );
}
