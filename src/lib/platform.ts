/** APK WebView (lw.Web2Android / Chromium). */
export function isNoctecaApp(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  if (!/Android/i.test(ua)) return false;
  return (
    /; wv\)/i.test(ua) ||
    /WebView/i.test(ua) ||
    (/Version\/4\.0/i.test(ua) && /Chrome\//i.test(ua) && /Mobile Safari/i.test(ua))
  );
}
