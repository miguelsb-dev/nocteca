export type PanelDensity = "sm" | "md" | "list";

const KEY = "nocteca_panel_density";

export function loadPanelDensity(): PanelDensity {
  try {
    const v = localStorage.getItem(KEY);
    if (v === "sm" || v === "md" || v === "list") return v;
  } catch {
    /* ignore */
  }
  return "md";
}

export function savePanelDensity(value: PanelDensity): void {
  try {
    localStorage.setItem(KEY, value);
  } catch {
    /* ignore */
  }
}
