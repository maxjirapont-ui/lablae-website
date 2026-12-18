// Only show the owner's selected frames while they remain in the public album.
export function familyPhotosFromAlbum(raw: string | null | undefined) {
  if (!raw) return {};
  try {
    const photos: unknown = JSON.parse(raw)?.family?.photos;
    if (!Array.isArray(photos)) return {};
    const photo = (file: string): string | undefined =>
      photos.find(p => typeof p?.url === "string" && p.url.endsWith("/" + file))?.url;
    return {portrait: photo("1788592002037_zb5jkf.jpg"), cook: photo("1788592023714_iolkch.jpg")};
  } catch {
    return {};
  }
}
