import type { AppMode } from "./types";
import { isNoctecaApp } from "./platform";

const SESSION_KEY = "nocteca_owner_session";

function apiBase(): string {
  return (import.meta.env.BASE_URL || "/").replace(/\/$/, "");
}

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function isTauri(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

export function getMode(): AppMode {
  if (isTauri()) return "owner";
  // En local (`npm run dev`) siempre owner: poder editar sin pelearte con el login.
  if (import.meta.env.DEV) return "owner";
  // APK: solo tú la usas → edición siempre activa.
  if (isNoctecaApp()) return "owner";
  if (sessionStorage.getItem(SESSION_KEY) === "1") return "owner";
  return "visitor";
}

/** Server API (dev/preview) o hash embebido en el build estático. */
export async function loginOwner(secret: string): Promise<boolean> {
  try {
    const res = await fetch(`${apiBase()}/api/admin/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret }),
      credentials: "include",
    });
    if (res.ok) {
      sessionStorage.setItem(SESSION_KEY, "1");
      return true;
    }
  } catch {
    /* static host: sin API */
  }

  const expected = import.meta.env.VITE_ADMIN_SECRET_HASH as string | undefined;
  if (expected && (await sha256Hex(secret)) === expected) {
    sessionStorage.setItem(SESSION_KEY, "1");
    return true;
  }
  return false;
}

export function logoutOwner(): void {
  sessionStorage.removeItem(SESSION_KEY);
  void fetch(`${apiBase()}/api/admin/logout`, { method: "POST", credentials: "include" }).catch(
    () => {},
  );
}

export function canMutate(): boolean {
  return getMode() === "owner";
}
