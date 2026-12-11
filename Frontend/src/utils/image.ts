/**
 * Ask Cloudinary for a resized, compressed copy of an image (WebP/AVIF where the browser supports it).
 * Product photos are uploaded at full camera size; a card only needs a few hundred pixels.
 * Non-Cloudinary URLs are returned unchanged.
 */
export const optimizeImage = (url: string | undefined, width = 800): string => {
  if (!url) return "/placeholder.svg"
  if (!url.includes("res.cloudinary.com") || !url.includes("/upload/")) return url
  if (/\/upload\/[^/]*(f_auto|q_auto|w_\d+)/.test(url)) return url
  return url.replace("/upload/", `/upload/f_auto,q_auto,c_limit,w_${width}/`)
}
