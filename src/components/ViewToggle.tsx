import type { PanelDensity } from "../lib/panelDensity";

type Props = {
  value: PanelDensity;
  onChange: (value: PanelDensity) => void;
};

const OPTIONS: { value: PanelDensity; label: string; title: string }[] = [
  { value: "sm", label: "S", title: "Iconos pequeños" },
  { value: "md", label: "M", title: "Iconos medianos" },
  { value: "list", label: "≡", title: "Lista dos columnas" },
];

export function ViewToggle({ value, onChange }: Props) {
  return (
    <div className="view-toggle" role="group" aria-label="Vista de la biblioteca">
      {OPTIONS.map((opt) => (
        <button
          key={opt.value}
          type="button"
          className={`view-toggle-btn${value === opt.value ? " is-active" : ""}`}
          title={opt.title}
          aria-pressed={value === opt.value}
          onClick={() => onChange(opt.value)}
        >
          {opt.value === "list" ? (
            <span className="view-toggle-list-icon" aria-hidden>
              <span />
              <span />
            </span>
          ) : (
            <span className={`view-toggle-grid-icon is-${opt.value}`} aria-hidden>
              <span />
              <span />
              <span />
              <span />
            </span>
          )}
          <span className="sr-only">{opt.title}</span>
        </button>
      ))}
    </div>
  );
}
