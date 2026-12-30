// Owner-requested temporary pause of new website reservations only.
export const WEB_BOOKING_RESUMES_AT = "2027-01-02T21:12:00+07:00";
const RESUMES_AT_MS = Date.parse(WEB_BOOKING_RESUMES_AT);

export function webBookingPause(now = Date.now()) {
  if (now >= RESUMES_AT_MS) return null;
  return {
    paused: true as const,
    resumeAt: WEB_BOOKING_RESUMES_AT,
    error: "ระบบจองโต๊ะออนไลน์ปิดชั่วคราว เปิดอีกครั้งวันที่ 2 ม.ค. 2570 เวลา 21:12 น.",
  };
}
