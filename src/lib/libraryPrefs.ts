import type { PanelDensity } from "./panelDensity";
import type { MediaKind, SortMode } from "./types";
import { normalizeKind } from "./mediaKind";

const KEY = "nocteca_library_prefs_v1";

export type LibraryPrefs = {
  sort: SortMode;
  density: PanelDensity;
  query: string;
  platform: string;
};

const DEFAULTS: LibraryPrefs = {
  sort: "playedAt",
  density: "md",
  query: "",
  platform: "",
};

function isSort(v: unknown): v is SortMode {
  return v === "alpha" || v === "score" || v === "playedAt";
}

function isDensity(v: unknown): v is PanelDensity {
  return v === "sm" || v === "md" || v === "list";
}

function prefsKey(kind?: MediaKind): string {
  const k = normalizeKind(kind);
  return k === "game" ? KEY : `${KEY}_${k}`;
}

export function loadLibraryPrefs(kind?: MediaKind): LibraryPrefs {
  try {
    const raw = localStorage.getItem(prefsKey(kind));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LibraryPrefs>;
      return {
        sort: isSort(parsed.sort) ? parsed.sort : DEFAULTS.sort,
        density: isDensity(parsed.density) ? parsed.density : DEFAULTS.density,
        query: typeof parsed.query === "string" ? parsed.query : DEFAULTS.query,
        platform: typeof parsed.platform === "string" ? parsed.platform : DEFAULTS.platform,
      };
    }
    if (normalizeKind(kind) === "game") {
      const oldDensity = localStorage.getItem("nocteca_panel_density");
      if (isDensity(oldDensity)) {
        return { ...DEFAULTS, density: oldDensity };
      }
    }
  } catch {
    /* ignore */
  }
  return { ...DEFAULTS };
}

export function saveLibraryPrefs(prefs: LibraryPrefs, kind?: MediaKind): void {
  try {
    localStorage.setItem(prefsKey(kind), JSON.stringify(prefs));
    if (normalizeKind(kind) === "game") {
      localStorage.setItem("nocteca_panel_density", prefs.density);
    }
  } catch {
    /* ignore */
  }
}
