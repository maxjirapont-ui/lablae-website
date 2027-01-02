// Google Maps listing for ลำลำลับแล บ้าน 100 ปี, not the former branches.
export const HOUSE_STREET = "659 ถ.ม่อนธาตุ ต.ศรีพนมมาศ";
export const HOUSE_ADDRESS = HOUSE_STREET + " อ.ลับแล จ.อุตรดิตถ์ 53130";
export const HOUSE_COORDINATES = { latitude: 17.6586925, longitude: 100.0409076 };
export const HOUSE_MAP_URL = "https://maps.app.goo.gl/8xsKvMFqaAMfE3K87";
export const HOUSE_MAP_EMBED = "https://www.google.com/maps?cid=9960205722087215449&z=17&output=embed";
export const GOOGLE_REVIEWS_URL = "https://www.google.com/maps/place//data=!4m4!3m3!1s0x30df2e54274d8879:0x8a39c25532d25159!9m1!1b1";

// Resolve old seed and published settings on read, without rewriting the CMS.
export function restaurantAddress(saved: string): string {
  const address = saved.trim();
  const legacy = "ถนนสายของกินเมืองลับแล ต.ศรีพนมมาศ อ.ลับแล จ.อุตรดิตถ์";
  return !address || address.replace(/[,\s]+/g, " ") === legacy ? HOUSE_ADDRESS : address;
}

export function restaurantReviewsUrl(saved: string): string {
  // The previous short link opens a walking route from a fixed starting point.
  const url = saved.trim();
  if (!url || url.includes("HQpRWVM8qFobGHxL6") || /\/maps\/dir|[?&](saddr|daddr|origin)=/i.test(url)) {
    return GOOGLE_REVIEWS_URL;
  }
  return url;
}
