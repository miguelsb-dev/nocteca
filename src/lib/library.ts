import { assetUrl } from "./assets";
import { DEMO_GAMES, DEMO_PROFILE } from "./demo";
import { canMutate, isTauri } from "./auth";
import { isBundledShell, remoteSnapshotUrl } from "./endpoints";
import { canSyncToServer, pushLibraryToServer } from "./sync";
import type { Game, LibraryIndex, Profile, SortMode } from "./types";

function snapshotUrls(): { library: string; profile: string } {
  if (isBundledShell()) {
    return {
      library: remoteSnapshotUrl("library.json"),
      profile: remoteSnapshotUrl("profile.json"),
    };
  }
  return {
    library: assetUrl("/snapshot/library.json"),
    profile: assetUrl("/snapshot/profile.json"),
  };
}
const STORAGE_KEY = "nocteca_library_local_v13";
const PROFILE_KEY = "nocteca_profile_local_v20";
/** Último snapshot del servidor que llegó bien: se usa si el remoto cae. */
const SERVER_BACKUP_KEY = "nocteca_server_backup_v1";

let games: Game[] = [...DEMO_GAMES];
let profile: Profile = { ...DEMO_PROFILE };
let folderPath: string | null = null;
let lastSyncError: string | null = null;
let lastSyncAt: string | null = null;
let syncing = false;
let syncSnapshot: {
  error: string | null;
  at: string | null;
  canSync: boolean;
  syncing: boolean;
} = {
  error: null,
  at: null,
  canSync: false,
  syncing: false,
};
const listeners = new Set<() => void>();

function refreshSyncSnapshot() {
  const next = {
    error: lastSyncError,
    at: lastSyncAt,
    canSync: canSyncToServer(),
    syncing,
  };
  if (
    next.error === syncSnapshot.error &&
    next.at === syncSnapshot.at &&
    next.canSync === syncSnapshot.canSync &&
    next.syncing === syncSnapshot.syncing
  ) {
    return;
  }
  syncSnapshot = next;
}

function notify() {
  refreshSyncSnapshot();
  listeners.forEach((l) => l());
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getGames(): Game[] {
  return games;
}

export function getProfile(): Profile {
  return profile;
}

export function getFolderPath(): string | null {
  return folderPath;
}

export function getGame(id: string): Game | undefined {
  return games.find((g) => g.id === id);
}

export function getSyncStatus(): {
  error: string | null;
  at: string | null;
  canSync: boolean;
  syncing: boolean;
} {
  // Referencia estable: si se crea un objeto nuevo en cada lectura,
  // useSyncExternalStore entra en bucle y deja la app en negro.
  refreshSyncSnapshot();
  return syncSnapshot;
}

export function sortGames(list: Game[], mode: SortMode): Game[] {
  const copy = [...list];
  if (mode === "alpha") {
    copy.sort((a, b) => a.title.localeCompare(b.title, "es"));
  } else if (mode === "score") {
    copy.sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
  } else {
    copy.sort((a, b) => (b.playedAt ?? "").localeCompare(a.playedAt ?? ""));
  }
  return copy;
}

export function itemKind(g: Game): "game" | "book" | "film" {
  return g.kind === "book" || g.kind === "film" ? g.kind : "game";
}

export function filterGames(
  list: Game[],
  query: string,
  platform = "",
  kind?: "game" | "book" | "film",
): Game[] {
  const q = query.trim().toLowerCase();
  const plat = platform.trim();
  return list.filter((g) => {
    if (kind && itemKind(g) !== kind) return false;
    if (plat && (g.platform ?? "") !== plat) return false;
    if (!q) return true;
    return (
      g.title.toLowerCase().includes(q) ||
      g.tags?.some((t) => t.toLowerCase().includes(q)) ||
      g.platform?.toLowerCase().includes(q)
    );
  });
}

export function listPlatforms(list: Game[]): string[] {
  const set = new Set<string>();
  for (const g of list) {
    const p = g.platform?.trim();
    if (p) set.add(p);
  }
  return [...set].sort((a, b) => a.localeCompare(b, "es", { sensitivity: "base" }));
}

function slugify(title: string): string {
  return title
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 64);
}

function stamp(): string {
  return new Date().toISOString();
}

function readLocal(): { library: LibraryIndex | null; profile: Profile | null } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const library = raw ? (JSON.parse(raw) as LibraryIndex) : null;
    const pRaw = localStorage.getItem(PROFILE_KEY);
    const localProfile = pRaw ? (JSON.parse(pRaw) as Profile) : null;
    return { library, profile: localProfile };
  } catch {
    return { library: null, profile: null };
  }
}

function writeLocal(library: LibraryIndex, nextProfile: Profile) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(library));
  localStorage.setItem(PROFILE_KEY, JSON.stringify(nextProfile));
}

function writeServerBackup(library: LibraryIndex, nextProfile: Profile) {
  try {
    localStorage.setItem(
      SERVER_BACKUP_KEY,
      JSON.stringify({
        library,
        profile: nextProfile,
        savedAt: stamp(),
      }),
    );
  } catch {
    /* quota / private mode */
  }
}

function readServerBackup(): { library: LibraryIndex | null; profile: Profile | null } {
  try {
    const raw = localStorage.getItem(SERVER_BACKUP_KEY);
    if (!raw) return { library: null, profile: null };
    const parsed = JSON.parse(raw) as {
      library?: LibraryIndex;
      profile?: Profile;
    };
    return {
      library: parsed.library?.games?.length ? parsed.library : null,
      profile: parsed.profile ?? null,
    };
  } catch {
    return { library: null, profile: null };
  }
}

function ts(value?: string): number {
  if (!value) return 0;
  const n = Date.parse(value);
  return Number.isNaN(n) ? 0 : n;
}

async function fetchJson<T>(url: string, signal: AbortSignal): Promise<T | null> {
  try {
    const res = await fetch(`${url}${url.includes("?") ? "&" : "?"}t=${Date.now()}`, { signal });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

async function fetchSnapshot(): Promise<{ library: LibraryIndex | null; profile: Profile | null }> {
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), 8000);
  try {
    const primary = snapshotUrls();
    let library = await fetchJson<LibraryIndex>(primary.library, ctrl.signal);
    let snapProfile = await fetchJson<Profile>(primary.profile, ctrl.signal);

    // APK: si el remoto falla (red/CORS), usar el snapshot embebido en el paquete.
    if (isBundledShell() && (!library?.games?.length || !snapProfile?.name)) {
      const embeddedLib = await fetchJson<LibraryIndex>(
        assetUrl("/snapshot/library.json"),
        ctrl.signal,
      );
      const embeddedProf = await fetchJson<Profile>(
        assetUrl("/snapshot/profile.json"),
        ctrl.signal,
      );
      if (!library?.games?.length && embeddedLib?.games?.length) library = embeddedLib;
      if (!snapProfile?.name && embeddedProf?.name) snapProfile = embeddedProf;
    }

    return { library, profile: snapProfile };
  } catch {
    return { library: null, profile: null };
  } finally {
    window.clearTimeout(timer);
  }
}

function gameStamp(g: Game): number {
  return ts(g.updatedAt) || ts(g.addedAt);
}

/** Une local + remoto por id: gana el juego con updatedAt más reciente. Empate → remoto. */
function mergeLibraries(
  localGames: Game[] | null,
  remoteGames: Game[] | null,
): { merged: Game[]; localHasNewer: boolean } {
  if (!localGames?.length && !remoteGames?.length) {
    return { merged: [], localHasNewer: false };
  }
  if (!localGames?.length) {
    return { merged: [...(remoteGames as Game[])], localHasNewer: false };
  }
  if (!remoteGames?.length) {
    return { merged: [...localGames], localHasNewer: true };
  }

  const map = new Map<string, Game>();
  for (const g of remoteGames) map.set(g.id, g);

  let localHasNewer = false;
  for (const g of localGames) {
    const remote = map.get(g.id);
    if (!remote) {
      map.set(g.id, g);
      localHasNewer = true;
      continue;
    }
    if (gameStamp(g) > gameStamp(remote)) {
      map.set(g.id, g);
      localHasNewer = true;
    }
  }

  return { merged: [...map.values()], localHasNewer };
}

export async function loadLibrary(): Promise<void> {
  const local = readLocal();
  const remote = await fetchSnapshot();
  const backup = readServerBackup();

  // Si el servidor respondió, guardar copia de seguridad local (sobrevive a caídas).
  if (remote.library?.games?.length) {
    writeServerBackup(
      remote.library,
      remote.profile?.name ? remote.profile : local.profile ?? { ...DEMO_PROFILE },
    );
  }

  const localGames = local.library?.games?.length ? local.library.games : null;
  const remoteGames = remote.library?.games?.length
    ? remote.library.games
    : backup.library?.games?.length
      ? backup.library.games
      : null;
  const remoteProfile = remote.profile?.name
    ? remote.profile
    : backup.profile?.name
      ? backup.profile
      : null;
  // Solo empujar al servidor si el remoto vivo contestó (no el backup offline).
  const remoteLive = Boolean(remote.library?.games?.length);

  let shouldPush = false;

  if (!localGames && !remoteGames) {
    games = [...DEMO_GAMES];
    profile = { ...DEMO_PROFILE };
  } else {
    const { merged, localHasNewer } = mergeLibraries(localGames, remoteGames);
    games = merged;

    const remoteTs = ts(
      remote.library?.updatedAt ?? (remoteLive ? undefined : backup.library?.updatedAt),
    );
    const localTs = ts(local.library?.updatedAt);
    if (remoteProfile?.name && remoteTs >= localTs) {
      profile = remoteProfile;
    } else {
      profile = local.profile?.name ? local.profile : remoteProfile ?? { ...DEMO_PROFILE };
    }

    const nextUpdatedAt =
      remoteTs >= localTs
        ? (remote.library?.updatedAt ?? backup.library?.updatedAt ?? stamp())
        : localHasNewer
          ? stamp()
          : (local.library?.updatedAt ??
            remote.library?.updatedAt ??
            backup.library?.updatedAt ??
            stamp());

    writeLocal({ version: 1, games, updatedAt: nextUpdatedAt }, profile);

    // Nunca subir basándose solo en backup offline: el servidor puede estar caído.
    shouldPush = remoteLive && localHasNewer;
  }

  notify();

  if (canMutate() && canSyncToServer() && shouldPush && games.length) {
    void syncNow();
  }
}

function buildLibraryIndex(): LibraryIndex {
  return {
    version: 1,
    games,
    updatedAt: stamp(),
  };
}

function persistWebLocal() {
  writeLocal(buildLibraryIndex(), profile);
}

async function persistTauri(): Promise<void> {
  if (!folderPath || !isTauri()) return;
  const { writeTextFile, mkdir, exists } = await import("@tauri-apps/plugin-fs");
  const base = folderPath;
  if (!(await exists(base))) await mkdir(base, { recursive: true });
  if (!(await exists(`${base}/games`))) await mkdir(`${base}/games`, { recursive: true });

  const index: LibraryIndex = {
    version: 1,
    games: games.map(({ review: _r, ...rest }) => rest),
    updatedAt: stamp(),
  };
  await writeTextFile(`${base}/library.json`, JSON.stringify(index, null, 2));
  await writeTextFile(`${base}/profile.json`, JSON.stringify(profile, null, 2));

  for (const g of games) {
    const dir = `${base}/games/${g.id}`;
    if (!(await exists(dir))) await mkdir(dir, { recursive: true });
    if (!(await exists(`${dir}/screenshots`))) {
      await mkdir(`${dir}/screenshots`, { recursive: true });
    }
    const { review, ...meta } = g;
    await writeTextFile(`${dir}/meta.json`, JSON.stringify(meta, null, 2));
    await writeTextFile(`${dir}/review.md`, review ?? "");
  }
}

export async function syncNow(): Promise<boolean> {
  if (!canMutate() || !canSyncToServer()) return false;
  if (syncing) return false;
  syncing = true;
  notify();
  try {
    const library = buildLibraryIndex();
    const localBefore = [...games];
    const result = await pushLibraryToServer(library, profile);
    if (!result.ok) {
      lastSyncError = result.error;
      return false;
    }
    lastSyncError = null;
    lastSyncAt = result.updatedAt;
    // Recargar snapshot (data-URLs → ficheros). Si el remoto viene viejo, no pisar local más nuevo.
    const remote = await fetchSnapshot();
    if (remote.library?.games?.length) {
      const { merged } = mergeLibraries(localBefore, remote.library.games);
      games = merged;
      if (remote.profile?.name) profile = remote.profile;
      const idx = {
        version: 1 as const,
        games,
        updatedAt: remote.library.updatedAt ?? result.updatedAt,
      };
      writeLocal(idx, profile);
      writeServerBackup(idx, profile);
    } else {
      persistWebLocal();
      writeServerBackup(buildLibraryIndex(), profile);
    }
    return true;
  } finally {
    syncing = false;
    notify();
  }
}

export async function persist(): Promise<void> {
  if (!canMutate()) throw new Error("Forbidden");
  if (isTauri() && folderPath) await persistTauri();
  else {
    try {
      persistWebLocal();
    } catch {
      throw new Error("No se pudo guardar en el navegador (almacenamiento lleno)");
    }
    // Auto-subida al servidor en cada cambio (APK / owner web)
    if (canSyncToServer()) {
      const ok = await syncNow();
      if (!ok) {
        throw new Error(
          lastSyncError === "image_materialize"
            ? "No se pudo guardar la imagen (formato o tamaño)"
            : `No se pudo sincronizar con el servidor (${lastSyncError ?? "error"})`,
        );
      }
    }
  }
  notify();
}

export async function openLibraryFolder(): Promise<string | null> {
  if (!isTauri() || !canMutate()) return null;
  const { open } = await import("@tauri-apps/plugin-dialog");
  const { readTextFile, exists } = await import("@tauri-apps/plugin-fs");
  const selected = await open({ directory: true, multiple: false, title: "Carpeta Nocteca" });
  if (!selected || Array.isArray(selected)) return null;
  folderPath = selected;

  if (await exists(`${folderPath}/library.json`)) {
    const raw = await readTextFile(`${folderPath}/library.json`);
    const index = JSON.parse(raw) as LibraryIndex;
    const loaded: Game[] = [];
    for (const g of index.games ?? []) {
      let review = g.review ?? "";
      try {
        if (await exists(`${folderPath}/games/${g.id}/review.md`)) {
          review = await readTextFile(`${folderPath}/games/${g.id}/review.md`);
        }
        if (await exists(`${folderPath}/games/${g.id}/meta.json`)) {
          const meta = JSON.parse(
            await readTextFile(`${folderPath}/games/${g.id}/meta.json`),
          ) as Game;
          loaded.push({ ...g, ...meta, review });
          continue;
        }
      } catch {
        /* use index entry */
      }
      loaded.push({ ...g, review });
    }
    games = loaded;
  }

  if (await exists(`${folderPath}/profile.json`)) {
    profile = JSON.parse(await readTextFile(`${folderPath}/profile.json`)) as Profile;
  }

  notify();
  return folderPath;
}

export async function upsertGame(input: Partial<Game> & { title: string }): Promise<Game> {
  if (!canMutate()) throw new Error("Forbidden");
  const now = stamp();
  const id = input.id || slugify(input.title);
  const existing = games.find((g) => g.id === id);
  const kind =
    input.kind === "book" || input.kind === "film" || input.kind === "game"
      ? input.kind
      : existing?.kind === "book" || existing?.kind === "film"
        ? existing.kind
        : "game";
  const next: Game = {
    id,
    title: input.title,
    kind,
    platform: input.platform,
    tags: input.tags ?? [],
    cover: input.cover,
    screenshots: input.screenshots ?? [],
    description: input.description,
    score: input.score,
    playedAt: input.playedAt,
    reviewPath: "review.md",
    review: input.review ?? "",
    addedAt: existing?.addedAt ?? now,
    updatedAt: now,
    placeholder: false,
  };
  games = existing ? games.map((g) => (g.id === id ? next : g)) : [...games, next];
  await persist();
  return next;
}

export async function deleteGame(id: string): Promise<void> {
  if (!canMutate()) throw new Error("Forbidden");
  games = games.filter((g) => g.id !== id);
  await persist();
}

export async function moveScreenshots(
  fromId: string,
  toId: string,
  srcs: string[],
): Promise<void> {
  if (!canMutate()) throw new Error("Forbidden");
  if (fromId === toId || !srcs.length) return;
  const from = games.find((g) => g.id === fromId);
  const to = games.find((g) => g.id === toId);
  if (!from || !to) throw new Error("Juego no encontrado");
  const set = new Set(srcs);
  const moving = (from.screenshots ?? []).filter((s) => set.has(s));
  if (!moving.length) return;
  const now = stamp();
  games = games.map((g) => {
    if (g.id === fromId) {
      return {
        ...g,
        screenshots: (g.screenshots ?? []).filter((s) => !set.has(s)),
        updatedAt: now,
      };
    }
    if (g.id === toId) {
      return {
        ...g,
        screenshots: [...(g.screenshots ?? []), ...moving],
        updatedAt: now,
      };
    }
    return g;
  });
  await persist();
}

export async function updateProfile(next: Profile): Promise<void> {
  if (!canMutate()) throw new Error("Forbidden");
  profile = next;
  await persist();
}

export function replaceLibrary(nextGames: Game[], nextProfile?: Profile): void {
  if (!canMutate()) throw new Error("Forbidden");
  games = nextGames;
  if (nextProfile) profile = nextProfile;
  void persist();
}

export function exportSnapshot(): { library: LibraryIndex; profile: Profile } {
  return {
    library: buildLibraryIndex(),
    profile,
  };
}
