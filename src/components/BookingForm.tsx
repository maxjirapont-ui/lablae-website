"use client";
import { translator } from "@/lib/restaurant-labels";

import type { AvailabilityDay } from "@/lib/reservations";
import { useLanguage, type Language } from "./Languages";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toArabicDigits } from "@/lib/text";
import { trackWebsiteAction } from "@/lib/website-analytics";
import { HOUSE_MAP_URL } from "@/lib/restaurant-location";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  MapPin,
  Phone,
  RotateCcw,
  Send,
  User,
  Users,
} from "lucide-react";

type AvailabilityResponse = {
  config: { maxOnlineGuests: number; durationMinutes: number };
  days: AvailabilityDay[];
};
type SubmitResult = {
  message: string;
  bookingCode: string;
  statusUrl: string;
  lineConnectUrl?: string | null;
};
type BookingDetails = {
  name: string;
  phone: string;
  date: string;
  time: string;
  guests: string;
  notes: string;
};

const initialFormData: BookingDetails = {
  name: "",
  phone: "",
  date: "",
  time: "",
  guests: "2",
  notes: "",
};

// Next can remount this form when changing language or returning from the menu.
// Only keep an unsent draft in this tab's JS memory, never in storage or the URL.
const draftLifetime = 15 * 60 * 1000;
type BookingDraft = { details: BookingDetails; minimumDate: string; expires: number };
let draft: BookingDraft | undefined;
let draftTimer: number | undefined;

function clearDraft() {
  draft = undefined;
  window.clearTimeout(draftTimer);
  window.removeEventListener("pagehide", clearDraft);
}

function rememberDraft(details: BookingDetails, minimumDate: string) {
  clearDraft();
  draft = { details, minimumDate, expires: Date.now() + draftLifetime };
  draftTimer = window.setTimeout(clearDraft, draftLifetime);
  window.addEventListener("pagehide", clearDraft);
}

function canKeepTime(day: AvailabilityDay | undefined, details: BookingDetails) {
  return day?.date === details.date && day.slots.some(slot =>
    slot.time === details.time && slot.status !== "full" && slot.maxGuests >= Number(details.guests),
  );
}

function BookingAlternatives({ language, reason }: {
  language: Language;
  reason: "paused" | "no-slots" | "error";
}) {
  const labels = {
    th: { call: "โทรถามร้าน", map: "นำทางไปร้าน" },
    en: { call: "Call", map: "Get directions" },
    zh: { call: "致电餐厅", map: "导航到店" },
  }[language];
  const link = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-accent px-3 py-2 text-center text-base font-semibold text-[#29180f]! no-underline!";
  return (
    <div translate="no" data-booking-fallback={reason} className="mt-3 grid w-full gap-2 sm:grid-cols-2">
      <a href="tel:0956283125" className={`${link} bg-[#f2d7ad]`}>
        <Phone size={18} aria-hidden="true" /> {labels.call} 095-628-3125
      </a>
      <a href={HOUSE_MAP_URL} target="_blank" rel="noopener noreferrer"
        className={`${link} bg-[#fffaf0]`}>
        <MapPin size={18} aria-hidden="true" /> {labels.map}
      </a>
    </div>
  );
}

function formatBookingDate(date: string, language: string) {
  if (!date) return "";
  return new Intl.DateTimeFormat(language === "th" ? "th-TH-u-nu-latn" : language, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Bangkok",
  }).format(new Date(`${date}T12:00:00+07:00`));
}

export default function BookingForm() {
  const language = useLanguage();
  const t = translator(language);
  const [formData, setFormData] = useState<BookingDetails>(initialFormData);
  const [submittedDetails, setSubmittedDetails] = useState<BookingDetails | null>(null);
  const [availability, setAvailability] = useState<AvailabilityResponse | null>(null);
  const [availabilityError, setAvailabilityError] = useState("");
  const [bookingPaused, setBookingPaused] = useState(false);
  const [selectionNotice, setSelectionNotice] = useState("");
  const [loadingAvailability, setLoadingAvailability] = useState(true);
  const [minimumDate, setMinimumDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<SubmitResult | null>(null);
  const availabilityRequest = useRef({ id: 0 });
  const resultRef = useRef<HTMLDivElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const pendingRequest = useRef<{ payload: string; key: string } | null>(null);

  const [inView, setInView] = useState(false);
  const [allTimes, setAllTimes] = useState(false);
  const [contactError, setContactError] = useState<"name" | "phone" | null>(null);
  const started = useRef(false);
  const invalidReported = useRef(false);
  const contactStarted = useRef(false);
  const viewed = useRef(false);
  const unavailable = useRef("");
  const begin = () => {
    if (started.current) return;
    started.current = true;
    trackWebsiteAction("booking_form_start", language);
  };

  useEffect(() => {
    const form = formRef.current;
    if (!form || result) return;
    const observer = new IntersectionObserver(([entry]) => {
      setInView(entry.isIntersecting);
    }, {rootMargin: "0px 0px -60px 0px"});
    observer.observe(form);
    return () => observer.disconnect();
  }, [result, bookingPaused]);

  const loadAvailability = useCallback(async (startDate?: string, saved?: BookingDraft) => {
    const request = ++availabilityRequest.current.id;
    if (saved) {
      setMinimumDate(saved.minimumDate);
      setFormData(saved.details);
      setAllTimes(Boolean(saved.details.time));
      if (saved.details.notes) formRef.current?.querySelector("details")?.setAttribute("open", "");
    }
    setLoadingAvailability(true);
    setAvailabilityError("");
    try {
      const query = startDate
        ? `/api/reservations/availability?days=1&date=${encodeURIComponent(startDate)}`
        : "/api/reservations/availability?days=1";
      const response = await fetch(query, { cache: "no-store", signal: AbortSignal.timeout(10000) });
      const data = await response.json() as AvailabilityResponse & { error?: string; paused?: boolean };
      if (request !== availabilityRequest.current.id) return;
      if (data.paused) {
        clearDraft();
        setBookingPaused(true);
        setAvailability(null);
        return;
      }
      if (!response.ok) throw new Error(data.error || "โหลดเวลาว่างไม่สำเร็จ");
      setBookingPaused(false);
      setAvailability(data);
      const day = data.days[0];
      if (day?.date && (!startDate || startDate < day.date)) setMinimumDate(day.date);
      if (saved?.details.time && !canKeepTime(day, saved.details)) {
        setSelectionNotice("ช่วงเวลานี้ปิดรับจองแล้ว กรุณาเลือกเวลาอื่น");
      }
      setFormData(previous => ({
        ...previous,
        date: day?.date || startDate || "",
        time: canKeepTime(day, previous) ? previous.time : "",
      }));
    } catch (loadError) {
      if (request !== availabilityRequest.current.id) return;
      setAvailabilityError(loadError instanceof TypeError || (loadError instanceof Error && ["TimeoutError", "AbortError"].includes(loadError.name))
        ? "เชื่อมต่อเวลาว่างไม่สำเร็จ กรุณาลองโหลดอีกครั้งหรือโทรสอบถามร้าน"
        : loadError instanceof Error ? loadError.message : "โหลดเวลาว่างไม่สำเร็จ");
    } finally {
      if (request === availabilityRequest.current.id) setLoadingAvailability(false);
    }
  }, []);

  useEffect(() => {
    const saved = draft && draft.expires > Date.now() ? draft : undefined;
    const active = availabilityRequest.current;
    // Recheck the selected date and seats before allowing a restored booking.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadAvailability(saved?.details.date || undefined, saved);
    return () => { active.id++; };
  }, [loadAvailability]);

  useEffect(() => {
    if (started.current && !bookingPaused && !result && !pendingRequest.current) {
      rememberDraft(formData, minimumDate);
    }
  }, [formData, minimumDate, bookingPaused, result]);

  useEffect(() => {
    if (!result) return;
    window.requestAnimationFrame(() => {
      resultRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      resultRef.current?.focus({ preventScroll: true });
    });
  }, [result]);

  useEffect(() => {
    if (!error) return;
    window.requestAnimationFrame(() => {
      errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      errorRef.current?.focus({ preventScroll: true });
    });
  }, [error]);

  const selectedDay = useMemo(
    () => availability?.days.find((day) => day.date === formData.date),
    [availability, formData.date],
  );
  const guestCount = Number(formData.guests);
  const availableSlots = useMemo(
    () => selectedDay?.slots.filter(
      (slot) => slot.status !== "full" && guestCount <= slot.maxGuests,
    ) || [],
    [guestCount, selectedDay],
  );

  const noTimes = !loadingAvailability && !availabilityError && selectedDay && !availableSlots.length;
  const tomorrow = selectedDay?.tomorrow;
  const emptyMessage = selectedDay?.unavailableReason === "cutoff"
    ? "หมดเวลารับจองสำหรับวันนี้แล้วครับ"
    : selectedDay?.unavailableReason === "closed"
      ? "วันที่เลือกไม่เปิดรับจองออนไลน์ กรุณาเลือกวันอื่นครับ"
      : selectedDay?.unavailableReason === "full"
        ? "โต๊ะเต็มทุกรอบที่เปิดรับจองแล้วครับ ลองเลือกวันอื่นได้เลย"
        : "ที่นั่งไม่พอสำหรับจำนวนคนที่เลือก ลองเปลี่ยนวันหรือโทรสอบถามร้านครับ";

  useEffect(() => {
    if (!inView || result) return;
    if (!viewed.current) {
      viewed.current = true;
      trackWebsiteAction("booking_form_view", language);
    }
    const issue = availabilityError ? "booking_availability_error" : noTimes ? "booking_no_slots" : "";
    if (issue && issue !== unavailable.current) trackWebsiteAction(issue, language);
    unavailable.current = issue;
  }, [inView, language, availabilityError, noTimes, result]);

  const reportInvalid = () => {
    if (invalidReported.current) return;
    invalidReported.current = true;
    trackWebsiteAction("booking_validation_error", language);
    queueMicrotask(() => { invalidReported.current = false; });
  };

  const chooseTime = (time: string) => {
    begin();
    if (time !== formData.time) trackWebsiteAction("booking_time_selected", language);
    const contact = formRef.current?.querySelector<HTMLInputElement>('input[name="name"]');
    if (contact && contact.getBoundingClientRect().bottom > window.innerHeight - 130) {
      contact.scrollIntoView({ block: "center", behavior: "instant" });
    }
    setSelectionNotice("");
    setError("");
    setFormData(previous => ({ ...previous, time }));
  };

  const changeDate = (date: string) => {
    begin();
    setAllTimes(false);
    setSelectionNotice("");
    setError("");
    setFormData(previous => ({ ...previous, date, time: "" }));
    if (date) void loadAvailability(date);
  };

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;
    begin();
    if (name === contactError) setContactError(null);
    if ((name === "phone" || name === "name") && !contactStarted.current) {
      contactStarted.current = true;
      trackWebsiteAction("booking_contact_start", language);
    }
    setFormData((previous) => ({ ...previous, [name]: value }));
  };

  const handleGuestChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    begin();
    setError("");
    const guests = event.target.value;
    const selectedSlot = selectedDay?.slots.find((slot) => slot.time === formData.time);
    const timeStillWorks = !formData.time || Boolean(
      selectedSlot && selectedSlot.status !== "full" && Number(guests) <= selectedSlot.maxGuests,
    );
    setSelectionNotice(
      timeStillWorks ? "" : "ช่วงเวลาที่เลือกมีที่ไม่พอสำหรับจำนวนนี้ กรุณาเลือกเวลาใหม่ครับ",
    );
    setFormData((previous) => ({
      ...previous,
      guests,
      time: timeStillWorks ? previous.time : "",
    }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (loading || loadingAvailability || !formData.date || !formData.time ||
      !availableSlots.some(slot => slot.time === formData.time)) return;
    begin();
    const invalid = formData.name.trim().length < 2 ? "name" :
      !/^\+?\d{9,15}$/.test(toArabicDigits(formData.phone).replace(/[^0-9+]/g, "")) ? "phone" : null;
    setContactError(invalid);
    if (invalid) {
      reportInvalid();
      formRef.current?.querySelector<HTMLInputElement>('input[name="' + invalid + '"]')?.focus();
      return;
    }
    trackWebsiteAction("booking_submit_attempt", language);
    clearDraft();
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const payload = JSON.stringify(formData);
      // Keep the same key when retrying after a connection failure.
      if (pendingRequest.current?.payload !== payload) {
        pendingRequest.current = { payload, key: crypto.randomUUID() };
      }
      const response = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, requestKey: pendingRequest.current.key }),
        signal: AbortSignal.timeout(20000),
      });
      const data = await response.json() as SubmitResult & { error?: string; metaEventId?: string; paused?: boolean };
      if (data.paused) {
        setBookingPaused(true);
        setAvailability(null);
        return;
      }
      if (!response.ok) {
        if (data.error?.startsWith("ช่วงเวลานี้") || data.error?.startsWith("เวลานี้ใกล้เกินไป")) {
          setFormData(previous => ({ ...previous, time: "" }));
          void loadAvailability(formData.date);
        }
        throw new Error(data.error || "ส่งคำขอจองไม่สำเร็จ กรุณาลองอีกครั้ง");
      }
      setSubmittedDetails({ ...formData });
      setResult(data);
      trackWebsiteAction("booking_request_submitted", language);
      if (data.metaEventId) window.dispatchEvent(new CustomEvent("lablae:booking-request", { detail: data.metaEventId }));
      if (/^\/booking\/\d{6}$/.test(data.statusUrl)) window.location.assign(data.statusUrl);
    } catch (submitError) {
      trackWebsiteAction("booking_submit_error", language);
      setError(submitError instanceof TypeError || (submitError instanceof Error && ["TimeoutError", "AbortError"].includes(submitError.name))
        ? "ยังตรวจผลการจองไม่ได้ กรุณากดส่งอีกครั้ง ระบบจะตรวจคำขอเดิมให้โดยไม่สร้างรายการซ้ำ"
        : submitError instanceof Error ? submitError.message : "ส่งคำขอจองไม่สำเร็จ กรุณาลองอีกครั้ง");
    } finally {
      setLoading(false);
    }
  };

  const handleNewBooking = () => {
    clearDraft();
    const date = formData.date;
    setResult(null);
    setSubmittedDetails(null);
    started.current = contactStarted.current = viewed.current = false;
    setAllTimes(false);
    setError("");
    setSelectionNotice("");
    setFormData({ ...initialFormData, date });
    void loadAvailability(date || undefined);
    window.requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  if (bookingPaused && !result) {
    const notice = {
      th: { title: "ปิดรับจองโต๊ะออนไลน์ชั่วคราว", body: "เปิดรับจองอีกครั้งวันที่ 2 ม.ค. 2570 เวลา 21:12 น. (เวลาไทย) การจองเดิมยังคงอยู่ตามปกติ", refresh: "ตรวจสถานะการเปิดรับจอง" },
      en: { title: "Online reservations temporarily paused", body: "Online booking reopens on 2 January 2027 at 9:12 PM (Thailand time). Existing reservations remain unchanged.", refresh: "Check booking availability" },
      zh: { title: "暂停在线订座", body: "在线订座将于2027年1月2日21:12（泰国时间）恢复。已有预订不受影响。", refresh: "查看订座状态" },
    }[language];
    return (
      <div className="w-full max-w-2xl mx-auto wood-card bg-[#241710] border border-accent/30 rounded-3xl p-6 sm:p-8 text-center font-thai" role="status" aria-live="polite">
        <CalendarDays className="mx-auto mb-3 h-8 w-8 text-accent" aria-hidden="true" />
        <h3 className="text-xl font-bold text-cream">{notice.title}</h3>
        <p className="mt-3 text-base leading-7 text-cream/80">{notice.body}</p>
        <BookingAlternatives language={language} reason="paused" />
        <button type="button" disabled={loadingAvailability} onClick={() => void loadAvailability()} className="mt-5 min-h-11 rounded-xl border border-accent/40 px-4 py-2 text-cream disabled:opacity-50">{notice.refresh}</button>
      </div>
    );
  }

  if (result && submittedDetails) {
    return (
      <div
        ref={resultRef}
        tabIndex={-1}
        role="status"
        aria-live="polite"
        className="w-full max-w-2xl mx-auto rounded-3xl border border-emerald-500/35 bg-[#18251d] p-6 shadow-2xl outline-none sm:p-9"
      >
        <div className="text-center font-thai">
          <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-400" aria-hidden="true" />
          <h3 className="mt-4 text-2xl font-bold text-cream sm:text-3xl">ได้รับคำขอจองแล้ว</h3>
          <p className="mx-auto mt-3 max-w-lg text-base leading-7 text-cream/80">
            เจ้าหน้าที่ร้านจะโทรกลับที่ <strong className="text-cream">{submittedDetails.phone}</strong> เพื่อยืนยันโต๊ะครับ
          </p>
        </div>

        <div className="mt-7 rounded-2xl border border-white/10 bg-black/20 p-5 font-thai">
          <p className="text-sm font-bold text-emerald-300">รายละเอียดที่ส่งให้ร้าน</p>
          <dl className="mt-4 grid gap-4 text-base sm:grid-cols-2">
            <div>
              <dt className="text-sm text-cream/55">วันที่</dt>
              <dd className="mt-1 font-semibold text-cream">{formatBookingDate(submittedDetails.date, language)}</dd>
            </div>
            <div>
              <dt className="text-sm text-cream/55">เวลา</dt>
              <dd className="mt-1 font-semibold text-cream">{submittedDetails.time} น.</dd>
            </div>
            <div>
              <dt className="text-sm text-cream/55">จำนวน</dt>
              <dd className="mt-1 font-semibold text-cream">{`${submittedDetails.guests} คน`}</dd>
            </div>
            <div>
              <dt className="text-sm text-cream/55">ชื่อผู้จอง</dt>
              <dd translate="no" className="mt-1 font-semibold text-cream">{submittedDetails.name}</dd>
            </div>
          </dl>
          <p className="mt-5 border-t border-white/10 pt-4 text-xs text-cream/50">
            เลขที่การจอง {result.bookingCode}
          </p>
        </div>

        <div className="mt-6 rounded-2xl bg-emerald-500/12 px-4 py-4 text-center font-thai text-base font-bold text-emerald-200">
          เรียบร้อยครับ ตอนนี้รอรับสายจากเจ้าหน้าที่ร้านได้เลย
        </div>
        <p className="mt-5 text-center font-thai text-sm text-cream/55">ตัวเลือกเพิ่มเติม</p>
        <div className="mt-2 flex flex-wrap justify-center gap-x-6 gap-y-3 font-thai">
          <a
            href={result.statusUrl}
            className="inline-flex min-h-11 items-center justify-center gap-2 text-sm font-semibold text-cream/75 underline decoration-white/25 underline-offset-4 hover:text-cream"
          >
            <ExternalLink className="h-5 w-5" aria-hidden="true" /> เช็กสถานะการจอง
          </a>
          <button
            type="button"
            onClick={handleNewBooking}
            className="inline-flex min-h-11 items-center justify-center gap-2 text-sm font-semibold text-cream/75 underline decoration-white/25 underline-offset-4 hover:text-cream"
          >
            <RotateCcw className="h-5 w-5" aria-hidden="true" /> {t("จองโต๊ะเพิ่ม")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto wood-card bg-[#241710] border border-accent/30 rounded-3xl shadow-2xl p-5 sm:p-8">
      {availabilityError && (
        <div className="p-4 rounded-xl mb-6 font-thai text-base bg-rose-950/70 text-rose-100 border border-rose-500/30" role="alert">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <p>{t(availabilityError)}</p>
          </div>
          <button type="button" disabled={loadingAvailability || loading} onClick={() => void loadAvailability(formData.date || undefined)}
            className="mt-2 min-h-11 rounded-xl border border-rose-300/50 px-4 py-2 disabled:opacity-50">{t("โหลดเวลาว่างอีกครั้ง")}</button>
          <BookingAlternatives language={language} reason="error" />
        </div>
      )}

      <form ref={formRef} onSubmit={handleSubmit} data-booking-visible={inView}
        onInvalidCapture={reportInvalid}
        className="booking-fields space-y-6">
        <div className="visit-date grid gap-5 sm:grid-cols-2">
          <label className="block font-thai text-base font-bold text-cream">
            {t("วันที่จะมา")}
            <span className="relative block mt-2">
              <CalendarDays className="absolute left-4 top-4 w-5 h-5 text-accent pointer-events-none" aria-hidden="true" />
              <input
                type="date"
                required
                min={minimumDate || undefined}
                disabled={loadingAvailability || loading}
                value={formData.date}
                onChange={event => changeDate(event.target.value)}
                className="block min-h-14 w-full rounded-xl border border-accent/40 bg-[#1a100a] py-3 pl-12 pr-3 text-base text-cream focus:outline-none focus:ring-2 focus:ring-accent"
              />
            </span>
          </label>

          <label className="block font-thai text-base font-bold text-cream">
            {t("จำนวนคน")}
            <span className="relative block mt-2">
              <Users className="absolute left-4 top-4 w-5 h-5 text-accent pointer-events-none" aria-hidden="true" />
              <select
                name="guests" disabled={loading}
                value={formData.guests}
                onChange={handleGuestChange}
                className="block min-h-14 w-full rounded-xl border border-accent/40 bg-[#1a100a] py-3 pl-12 pr-3 text-base text-cream focus:outline-none focus:ring-2 focus:ring-accent"
              >
                {guestCount > (availability?.config.maxOnlineGuests || 20) && (
                  <option value={formData.guests} disabled>{t(`${formData.guests} คน`)}</option>
                )}
                {Array.from({ length: availability?.config.maxOnlineGuests || 20 }, (_, index) => index + 1).map((number) => (
                  <option key={number} value={number}>{t(`${number} คน`)}</option>
                ))}
              </select>
            </span>
          </label>
        </div>

        {noTimes ? (
          <div className="visit-empty flex flex-wrap items-center justify-between gap-2 text-cream" role="status">
            <span>{t(emptyMessage)}</span>
            {tomorrow && (
              <button type="button" className="min-h-11 underline underline-offset-4" onClick={() => changeDate(tomorrow)}>
                {t("ดูรอบพรุ่งนี้")}
              </button>
            )}
            <BookingAlternatives language={language} reason="no-slots" />
          </div>
        ) : (
          <fieldset className="visit-time" disabled={loadingAvailability || loading}>
            <legend>{t("เวลาที่สะดวก")}</legend>
            {loadingAvailability ? <span role="status">{t("กำลังดูเวลาว่าง...")}</span> :
              !availabilityError && !selectedDay ? <span>{t("กรุณาเลือกวันที่")}</span> : null}
            {!loadingAvailability && !availabilityError && availableSlots.length > 0 && (
              <>
                <div className="booking-times" id="booking-times">
                  {availableSlots.slice(0, allTimes ? undefined : 8).map(({ time }) => (
                    <button type="button" key={time} aria-pressed={formData.time === time}
                      onClick={() => chooseTime(time)}>{time}</button>
                  ))}
                </div>
                {availableSlots.length > 8 && !allTimes && (
                  <button type="button" className="more-times" aria-controls="booking-times"
                    onClick={() => {
                      begin();
                      setAllTimes(true);
                      requestAnimationFrame(() => {
                        const firstExtra = formRef.current?.querySelectorAll<HTMLButtonElement>(".booking-times button")[8];
                        firstExtra?.focus({ preventScroll: true });
                        firstExtra?.scrollIntoView({ block: "nearest" });
                      });
                    }}>
                    {t("ดูเวลาที่เหลือ")} ({availableSlots[8].time}{availableSlots.length > 9 && "–" + availableSlots[availableSlots.length - 1].time})
                    <ChevronDown size={16} aria-hidden />
                  </button>
                )}
              </>
            )}
            {selectionNotice && <span role="alert">{t(selectionNotice)}</span>}
          </fieldset>
        )}

        <div className="visit-contact grid gap-5 sm:grid-cols-2">
          <label className="block font-thai text-base font-bold text-cream">
            {t("ชื่อผู้จอง")}
            <span className="relative block mt-2">
              <User className="absolute left-4 top-4 w-5 h-5 text-accent" aria-hidden="true" />
              <input
                type="text"
                name="name" disabled={loading} aria-invalid={contactError === "name"} aria-describedby={contactError === "name" ? "booking-name-error" : undefined}
                required
                maxLength={120}
                autoComplete="name"
                value={formData.name}
                onChange={handleChange}
                placeholder={t("เช่น สมชาย")}
                className="block min-h-14 w-full rounded-xl border border-accent/40 bg-[#1a100a] py-3 pl-12 pr-3 text-base text-[#f5ece1] placeholder:text-[#f5ece1]/40 focus:outline-none focus:ring-2 focus:ring-accent"
              />
            </span>
            {contactError === "name" && <span id="booking-name-error" role="alert">{t("กรอกชื่ออย่างน้อย 2 ตัวอักษร")}</span>}
          </label>
          <label className="block font-thai text-base font-bold text-cream">
            {t("เบอร์โทรศัพท์")}
            <span className="relative block mt-2">
              <Phone className="absolute left-4 top-4 w-5 h-5 text-accent" aria-hidden="true" />
              <input
                type="tel"
                name="phone" disabled={loading} aria-invalid={contactError === "phone"} aria-describedby={contactError === "phone" ? "booking-phone-error" : undefined}
                required
                inputMode="tel"
                autoComplete="tel"
                value={formData.phone}
                onChange={handleChange}
                placeholder={t("เบอร์ที่ให้ร้านโทรกลับ")}
                className="block min-h-14 w-full rounded-xl border border-accent/40 bg-[#1a100a] py-3 pl-12 pr-3 text-base text-[#f5ece1] placeholder:text-[#f5ece1]/40 focus:outline-none focus:ring-2 focus:ring-accent"
              />
            </span>
            {contactError === "phone" && <span id="booking-phone-error" role="alert">{t("กรุณาตรวจสอบเบอร์โทรศัพท์")}</span>}
          </label>
        </div>

        <details className="visit-notes">
          <summary>
            {t("หมายเหตุ")} <span className="font-normal text-cream/55">{t("(ไม่ต้องกรอกก็ได้)")}</span>
          </summary>
          <textarea aria-label={t("หมายเหตุ")} disabled={loading}
            name="notes"
            rows={2}
            maxLength={300}
            value={formData.notes}
            onChange={handleChange}
            placeholder={t("เช่น มีผู้สูงอายุ ใช้รถเข็น หรือมีอาหารที่แพ้")}
            className="mt-2 block w-full resize-y rounded-xl border border-accent/40 bg-[#1a100a] px-4 py-3 text-base text-[#f5ece1] placeholder:text-[#f5ece1]/40 focus:outline-none focus:ring-2 focus:ring-accent"
          />
        </details>

        {error && (
          <div
            ref={errorRef}
            tabIndex={-1}
            className="flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-950/70 p-4 font-thai text-base text-rose-100 outline-none"
            role="alert"
          >
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{t(error)}</span>
          </div>
        )}

        <div className="booking-send">
          {formData.date && formData.time && (
            <div className="visit-summary" role="status">
              {new Intl.DateTimeFormat(language === "zh" ? "zh-CN" : language === "en" ? "en-GB" : "th-TH",
                {day:"numeric", month:"short", timeZone:"Asia/Bangkok"}).format(new Date(formData.date))}
              {" · "}{formData.time}{" · "}{t(formData.guests + " คน")}
            </div>
          )}
          {formData.time ? (
            <button type="submit" disabled={loading || loadingAvailability || Boolean(availabilityError)}>
              <Send size={17} aria-hidden />{t(loading ? "กำลังส่งข้อมูล..." : "ส่งคำขอจองโต๊ะ")}
            </button>
          ) : (
            <button type="button" className="choose-slot" disabled={loadingAvailability}
              onClick={() => {
                if (availabilityError) {
                  void loadAvailability(formData.date || undefined);
                  return;
                }
                const target = formRef.current?.querySelector<HTMLElement>(".booking-times button") ??
                  formRef.current?.querySelector<HTMLElement>("input[type=date]");
                target?.focus({preventScroll:true});
                target?.scrollIntoView({block:"center"});
              }}>
              {t(loadingAvailability ? "กำลังดูเวลาว่าง..." : availabilityError ? "โหลดเวลาว่างอีกครั้ง" : noTimes || !formData.date ? "กรุณาเลือกวันที่" : "เลือกเวลาก่อนส่งคำขอ")}
            </button>
          )}
          <p className="visit-once">{t("ร้านจะโทรกลับเพื่อยืนยันโต๊ะ")}</p>
        </div>
      </form>
    </div>
  );
}
