import { isNoctecaApp } from "./platform";

/** Origen público de Nocteca (Alwaysdata). */
export const REMOTE_SITE = "https://duario.alwaysdata.net/nocteca";
/** API PHP (sync) — fuera de /nocteca estático. */
export const REMOTE_API = "https://duario.alwaysdata.net/noctgame";

/** APK empaquetada o file://: no hay origen web útil. */
export function isBundledShell(): boolean {
  if (typeof window === "undefined") return false;
  if (isNoctecaApp()) return true;
  const { protocol, href } = window.location;
  return protocol === "file:" || href.includes("android_asset") || href.includes("appassets.androidplatform.net");
}

export function syncEndpoint(): string {
  if (isBundledShell()) return `${REMOTE_API}/api/nocteca-sync.php`;
  if (typeof window !== "undefined" && window.location?.origin) {
    return `${window.location.origin}/noctgame/api/nocteca-sync.php`;
  }
  return "/noctgame/api/nocteca-sync.php";
}

export function remoteSnapshotUrl(file: "library.json" | "profile.json"): string {
  return `${REMOTE_SITE}/snapshot/${file}`;
}
