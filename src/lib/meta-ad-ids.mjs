// Ad IDs exceed JS integer precision. Match the restaurant's actual format
// as strings, only on paid Meta links. Never accept arbitrary numeric input.
const currentId = /^120[0-9]{15}$/;
const legacyId = /^[1-9][0-9]{14}$/;

/** @param {string | null} value */
export function isMetaClickId(value) {
  return !!value && /^[A-Za-z0-9_-]{10,500}$/.test(value) && /[A-Za-z]/.test(value);
}

/** @param {URLSearchParams} params @param {string} value */
export function isMetaAdId(params, value) {
  const source = params.get("utm_source");
  const medium = params.get("utm_medium");
  const paid = ["facebook", "instagram", "meta"].includes(source ?? "") &&
    ["paid_social", "cpc"].includes(medium ?? "");
  if (paid && currentId.test(value)) return true;

  // Older Facebook links had a pair of 15-digit IDs and a click ID, no source.
  const campaign = params.get("utm_campaign") ?? "";
  const ad = params.get("utm_content") ?? "";
  return (paid || (source === null && medium === null && isMetaClickId(params.get("fbclid")))) &&
    legacyId.test(campaign) && legacyId.test(ad) && (value === campaign || value === ad);
}
