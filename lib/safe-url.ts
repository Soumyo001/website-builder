/**
 * Accepts only links/images that are safe to put in an href/src:
 * app-relative paths ("/x"), in-page anchors ("#x"), http(s) URLs and (for links) mailto/tel.
 * Rejects things like "javascript:alert(1)".
 */
export function isSafeHref(value: string): boolean {
  if (value === "" || value.startsWith("#")) return true;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  return /^(https?:\/\/|mailto:|tel:)/i.test(value);
}

export function isSafeImageSrc(value: string): boolean {
  if (value === "") return true;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  return /^https?:\/\//i.test(value);
}