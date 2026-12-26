import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import {
  getLineGroupMemberName,
  notifyCustomerOfStatus,
  replyLineMessage,
  sendReservationToStaff,
  verifyLineSignature,
  getLineGroupId,
} from "@/lib/line-messaging";
import { buildBookingSlots, createReservation, getBookingConfig, transitionPendingReservation } from "@/lib/reservations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type LineSource = { type: "user" | "group" | "room"; userId?: string; groupId?: string; roomId?: string };
type LineEvent = {
  type: string;
  webhookEventId?: string;
  replyToken?: string;
  source: LineSource;
  message?: { type: string; text?: string };
  postback?: { data?: string };
};

const HELP_TEXT = [
  "คำสั่งระบบจองโต๊ะ",
  "ปิด 2026-09-10 18:00",
  "เปิด 2026-09-10 18:00",
  "ปิดวัน 2026-09-10",
  "เปิดวัน 2026-09-10",
  "เพิ่ม 2026-09-10 18:00 4 0812345678 ชื่อลูกค้า | หมายเหตุ",
].join("\n");

async function rememberEvent(eventId?: string): Promise<boolean> {
  if (!eventId) return true;
  const db = await getDb();
  const result = await db.run("INSERT OR IGNORE INTO line_webhook_events (event_id) VALUES (?)", [eventId]);
  return Boolean(result.changes);
}

async function reply(replyToken: string | undefined, text: string): Promise<void> {
  if (replyToken) await replyLineMessage(replyToken, [{ type: "text", text }]);
}

async function handleJoin(event: LineEvent): Promise<void> {
  if (event.source.type !== "group" || !event.source.groupId) return;
  const db = await getDb();
  const configuredGroupId = await getLineGroupId();
  if (configuredGroupId && configuredGroupId !== event.source.groupId) {
    await reply(event.replyToken, "บัญชีร้านเชื่อมกับกลุ่มพนักงานอีกกลุ่มอยู่แล้ว");
    return;
  }
  await db.run(
    `INSERT INTO settings (key, value) VALUES ('line_group_id', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [event.source.groupId],
  );
  await reply(event.replyToken, `เชื่อมกลุ่มนี้กับระบบจองโต๊ะแล้ว\n\n${HELP_TEXT}`);
}

async function handlePostback(event: LineEvent): Promise<void> {
  if (!event.postback?.data) return;
  const params = new URLSearchParams(event.postback.data);
  const action = params.get("action");
  const id = Number(params.get("id"));
  if (!Number.isInteger(id) || !["confirm", "cancel"].includes(action || "")) return;

  const configuredGroupId = await getLineGroupId();
  if (event.source.type !== "group" || !event.source.groupId || event.source.groupId !== configuredGroupId) return;

  const groupId = event.source.groupId || "";
  const userId = event.source.userId || "";
  const staffName = groupId && userId ? await getLineGroupMemberName(groupId, userId) : "พนักงานในกลุ่ม LINE";
  const transition = await transitionPendingReservation(id, action === "confirm" ? "confirmed" : "cancelled", staffName);
  const reservation = transition.reservation;
  if (!transition.changed) {
    if (!reservation) {
      await reply(event.replyToken, "ไม่พบรายการจองนี้");
      return;
    }
    const label = reservation.status === "confirmed" ? "ยืนยันแล้ว" : reservation.status === "cancelled" ? "ไม่รับการจองแล้ว" : reservation.status;
    await reply(event.replyToken, `รายการนี้อัปเดตเป็น “${label}” ไปแล้ว`);
    return;
  }
  if (!reservation) return;
  await reply(
    event.replyToken,
    action === "confirm"
      ? `${staffName} ยืนยันโต๊ะ ${reservation.booking_code} แล้ว`
      : `${staffName} ไม่รับการจอง ${reservation.booking_code}`,
  );
  await notifyCustomerOfStatus(reservation);
}

const queueSite = "https://lamlam-laplae-queue.maxjirapont.chatgpt.site";

// Front-door tickets are independent from advance reservations. Only handle
// explicit one-to-one opt-ins after LINE signature verification.
async function connectQueue(event: LineEvent, code: string) {
  const key = process.env.QUEUE_BRIDGE_KEY?.trim();
  let message = "ยังเชื่อม LINE ไม่ได้ กรุณาเปิดหน้าคิวไว้ หรือติดต่อพนักงาน";
  if (key) {
    try {
      const result = await fetch(queueSite + "/api/link", {
        method: "POST", redirect: "error", signal: AbortSignal.timeout(5500),
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
        body: JSON.stringify({ code, user: event.source.userId })
      });
      if (result.ok) {
        const data = await result.json();
        if (/^[0-9a-f-]{36}$/.test(data.token) && /^\d{2,4}$/.test(data.number)) {
          message = "เชื่อมคิว " + data.number + " แล้วครับ ดูคิวและกดยืนยันตอนร้านเรียกได้ที่\n" + queueSite + "/#t=" + data.token;
        }
      } else if (result.status === 404) message = "รหัสนี้ใช้ไม่ได้แล้ว กรุณาเปิดหน้าคิวของคุณอีกครั้ง";
    } catch { /* Keep failures separate from other LINE events. */ }
  }
  await reply(event.replyToken, message);
}

// Keep the OA credentials here. Accept only two fixed, time-bounded notices.
async function queueNotice(request: NextRequest, body: string) {
  const key = process.env.QUEUE_BRIDGE_KEY?.trim();
  if (!key || request.headers.get("authorization") !== "Bearer " + key)
    return new Response(null, {status:403});
  const x = JSON.parse(body || "null");
  if (x?.kind === "check") return NextResponse.json({ready: Boolean(process.env.LINE_CHANNEL_ACCESS_TOKEN)});
  if (!x || !/^U[a-f0-9]{32}$/i.test(x.user) || !/^\d{2,4}$/.test(x.number) ||
      !/^[a-f0-9-]{36}$/.test(x.token) || !/^[a-f0-9-]{36}$/.test(x.retry) ||
      !Number.isFinite(x.when) || Math.abs(Date.now()-x.when)>300000 ||
      !["near","call"].includes(x.kind) || !Array.isArray(x.tables) ||
      (x.kind==="call" && !x.tables.length) || x.tables.length>16 ||
      x.tables.some((n:number)=>!Number.isInteger(n)||n<1||n===13||n>17))
    return new Response(null,{status:400});
  const tables = x.tables.map((n:number)=>n+" "+(n<8?"ใต้ถุน":n<12?"หน้าบ้าน":"ข้างบ้าน")).join(", ");
  const text = (x.kind==="near" ? "ใกล้ถึงคิว "+x.number+" แล้วครับ รบกวนกลับมารอที่หน้าร้าน" :
    "ถึงคิว "+x.number+" แล้วครับ เชิญที่โต๊ะ "+tables+" กดแจ้งว่ากำลังมาที่ลิงก์นี้ได้เลย")+
    "\n"+queueSite+"/#t="+x.token;
  const sent = await fetch("https://api.line.me/v2/bot/message/push", {
    method:"POST", signal:AbortSignal.timeout(4500),
    headers:{"Content-Type":"application/json",Authorization:"Bearer "+process.env.LINE_CHANNEL_ACCESS_TOKEN,"X-Line-Retry-Key":x.retry},
    body:JSON.stringify({to:x.user,messages:[{type:"text",text}]})
  });
  const ok = sent.ok || (sent.status===409 && sent.headers.has("x-line-accepted-request-id"));
  return NextResponse.json({accepted:ok},{status:ok?200:sent.status===429?429:502});
}

async function handleCustomerMessage(event: LineEvent, text: string): Promise<void> {
  if (!event.source.userId) return;
  const bookingCode = text.trim().toUpperCase();
  if (/^Q-[A-F0-9]{24}$/.test(bookingCode)) return connectQueue(event, bookingCode);
  // Accept the current numeric code and both previous formats so reservations
  // created before this change can still be connected.
  if (!/^(?:\d{6}|LL-[A-Z2-9]{6}|LL-\d{8}-[A-Z2-9]{8})$/.test(bookingCode)) {
    await reply(event.replyToken, "ส่งเลขที่การจองจากหน้าเว็บไซต์มาในแชทนี้ เพื่อรับข้อความยืนยันโต๊ะทาง LINE");
    return;
  }
  const db = await getDb();
  const result = await db.run(
    `UPDATE reservations SET customer_line_user_id = ?
     WHERE booking_code = ? AND (customer_line_user_id IS NULL OR customer_line_user_id = ?)`,
    [event.source.userId, bookingCode, event.source.userId],
  );
  if (!result.changes) {
    await reply(event.replyToken, "ไม่พบเลขที่การจองนี้ กรุณาตรวจสอบแล้วส่งอีกครั้ง");
    return;
  }
  const reservation = await db.get<{ date: string; time: string; guests: number; status: string }>(
    "SELECT date, time, guests, status FROM reservations WHERE booking_code = ?",
    [bookingCode],
  );
  const status = reservation?.status === "confirmed" ? "ยืนยันแล้ว" : reservation?.status === "cancelled" ? "ไม่รับการจอง" : "รอทางร้านยืนยัน";
  await reply(event.replyToken, `เชื่อมรายการ ${bookingCode} แล้ว\nวันที่ ${reservation?.date} เวลา ${reservation?.time} น. จำนวน ${reservation?.guests} คน\nสถานะ: ${status}`);
}

async function handleGroupCommand(event: LineEvent, text: string): Promise<void> {
  const db = await getDb();
  const groupId = event.source.groupId || "";
  const savedGroup = await db.get<{ value: string }>("SELECT value FROM settings WHERE key = 'line_group_id'");
  if (!groupId || savedGroup?.value !== groupId) return;
  const command = text.trim();
  if (/^(วิธีใช้|คำสั่ง|help)$/i.test(command)) {
    await reply(event.replyToken, HELP_TEXT);
    return;
  }

  const staffName = event.source.userId ? await getLineGroupMemberName(groupId, event.source.userId) : "พนักงานในกลุ่ม LINE";
  const slotCommand = /^(ปิด|เปิด)\s+(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2})$/.exec(command);
  if (slotCommand) {
    const [, action, date, time] = slotCommand;
    if (action === "ปิด") {
      await db.run("INSERT OR IGNORE INTO booking_blocks (date, time, reason, created_by) VALUES (?, ?, 'ปิดจาก LINE', ?)", [date, time, staffName]);
    } else {
      await db.run("DELETE FROM booking_blocks WHERE date = ? AND time = ?", [date, time]);
    }
    await reply(event.replyToken, `${action}รับจองวันที่ ${date} เวลา ${time} น. แล้ว`);
    return;
  }

  const dayCommand = /^(ปิดวัน|เปิดวัน)\s+(\d{4}-\d{2}-\d{2})$/.exec(command);
  if (dayCommand) {
    const [, action, date] = dayCommand;
    if (action === "ปิดวัน") {
      await db.run("INSERT OR IGNORE INTO booking_blocks (date, time, reason, created_by) VALUES (?, '*', 'ปิดทั้งวันจาก LINE', ?)", [date, staffName]);
    } else {
      await db.run("DELETE FROM booking_blocks WHERE date = ?", [date]);
    }
    await reply(event.replyToken, `${action === "ปิดวัน" ? "ปิด" : "เปิด"}รับจองวันที่ ${date} ทั้งวันแล้ว`);
    return;
  }

  const addCommand = /^เพิ่ม\s+(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2})\s+(\d{1,2})\s+(\+?\d[\d-]{8,17})\s+([^|]+?)(?:\s*\|\s*(.*))?$/.exec(command);
  if (addCommand) {
    const [, date, time, guests, phone, name, notes] = addCommand;
    try {
      const reservation = await createReservation({ date, time, guests: Number(guests), phone, name, notes, source: "line" });
      await reply(event.replyToken, `เพิ่มรายการ ${reservation.booking_code} แล้ว กรุณากดยืนยันจากการ์ดรายการจอง`);
      await sendReservationToStaff(reservation);
    } catch (error) {
      await reply(event.replyToken, error instanceof Error ? error.message : "เพิ่มรายการจองไม่สำเร็จ");
    }
    return;
  }

  if (/^(ตาราง|เวลาจอง)$/.test(command)) {
    const config = await getBookingConfig(db);
    const slots = buildBookingSlots(config);
    await reply(event.replyToken, `เปิดรับจองทุก ${config.slotMinutes} นาที ตั้งแต่ ${slots[0]} ถึง ${slots.at(-1)} น.\n\n${HELP_TEXT}`);
  }
}

async function handleEvent(event: LineEvent): Promise<void> {
  if (!(await rememberEvent(event.webhookEventId))) return;
  if (event.type === "join") return handleJoin(event);
  if (event.type === "postback") return handlePostback(event);
  if (event.type !== "message" || event.message?.type !== "text" || !event.message.text) return;
  if (event.source.type === "user") return handleCustomerMessage(event, event.message.text);
  if (event.source.type === "group") return handleGroupCommand(event, event.message.text);
}

export async function POST(request: NextRequest) {
  const body = await request.text();
  if (request.headers.get("x-queue-notice") === "1") {
    try { return await queueNotice(request, body); }
    catch { return new Response(null, {status:502}); }
  }
  if (!verifyLineSignature(body, request.headers.get("x-line-signature"))) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }
  try {
    const payload = JSON.parse(body) as { events?: LineEvent[] };
    for (const event of payload.events || []) await handleEvent(event);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("LINE webhook error", error);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
