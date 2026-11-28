import { isBundledShell, REMOTE_SITE } from "./endpoints";

/** Prefijo BASE_URL (web: /nocteca/, APK: ./). Absolutos http(s)/data/blob sin tocar. */
export function assetUrl(path: string | undefined | null, cacheKey?: string | number): string {
  if (!path) return "";
  if (/^(https?:|data:|blob:)/i.test(path)) return path;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  // Media subida al snapshot: en la APK local no suele estar embebida → Alwaysdata
  let url: string;
  if (isBundledShell() && normalized.startsWith("/snapshot/")) {
    url = `${REMOTE_SITE}${normalized}`;
  } else {
    const base = import.meta.env.BASE_URL || "/";
    const clean = normalized.replace(/^\//, "");
    url = `${base.endsWith("/") ? base : `${base}/`}${clean}`;
  }
  if (cacheKey != null && String(cacheKey) !== "") {
    const sep = url.includes("?") ? "&" : "?";
    url = `${url}${sep}v=${encodeURIComponent(String(cacheKey))}`;
  }
  return url;
}
