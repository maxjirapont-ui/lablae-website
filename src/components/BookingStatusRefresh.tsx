"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import {useLanguage} from "./Languages";

export function BookingDate({date}:{date:string}) {
  const lang = useLanguage();
  return <time dateTime={date} translate="no">{new Intl.DateTimeFormat(lang === "th" ? "th-TH-u-nu-latn" : lang, {
    day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Bangkok",
  }).format(new Date(date + "T12:00:00+07:00"))}</time>;
}

export default function BookingStatusRefresh({ active }: { active: boolean }) {
  const router = useRouter();

  useEffect(() => {
    if (!active) return;
    const interval = window.setInterval(() => router.refresh(), 15000);
    return () => window.clearInterval(interval);
  }, [active, router]);

  return active ? <p className="mt-2 text-sm">หน้านี้จะตรวจสอบสถานะใหม่ให้อัตโนมัติ</p> : null;
}
