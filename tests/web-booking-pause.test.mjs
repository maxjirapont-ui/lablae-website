import { test } from "node:test";
import assert from "node:assert/strict";
import { WEB_BOOKING_RESUMES_AT, webBookingPause } from "../src/lib/web-booking-pause.ts";

test("new web bookings are paused until the deadline and reopen automatically at the deadline", () => {
  const deadline = Date.parse(WEB_BOOKING_RESUMES_AT);
  assert.equal(deadline, Date.parse("2027-01-02T14:12:00Z"));
  assert.equal(webBookingPause(deadline - 1)?.paused, true);
  assert.equal(webBookingPause(deadline - 1)?.resumeAt, WEB_BOOKING_RESUMES_AT);
  assert.equal(webBookingPause(deadline), null);
  assert.equal(webBookingPause(deadline + 1), null);
});
