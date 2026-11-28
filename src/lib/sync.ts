import { syncEndpoint } from "./endpoints";
import type { LibraryIndex, Profile } from "./types";

export type SyncResult =
  | { ok: true; games: number; updatedAt: string }
  | { ok: false; error: string };

function syncUrl(): string {
  return syncEndpoint();
}

function syncToken(): string {
  return (import.meta.env.VITE_SYNC_TOKEN as string | undefined) ?? "";
}

export function canSyncToServer(): boolean {
  return Boolean(syncToken());
}

export async function pushLibraryToServer(
  library: LibraryIndex,
  profile: Profile,
): Promise<SyncResult> {
  const token = syncToken();
  if (!token) return { ok: false, error: "no_token" };

  try {
    const res = await fetch(syncUrl(), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        "X-Nocteca-Token": token,
      },
      body: JSON.stringify({ library, profile }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      games?: number;
      updatedAt?: string;
      error?: string;
    };
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || `http_${res.status}` };
    }
    return {
      ok: true,
      games: data.games ?? library.games.length,
      updatedAt: data.updatedAt ?? library.updatedAt,
    };
  } catch {
    return { ok: false, error: "network" };
  }
}
