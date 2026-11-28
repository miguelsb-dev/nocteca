import { useEffect, useId, useRef, useState } from "react";

export type MenuSelectOption = { value: string; label: string };

type Props = {
  value: string;
  options: MenuSelectOption[];
  onChange: (value: string) => void;
  label?: string;
  className?: string;
};

export function MenuSelect({ value, options, onChange, label, className = "" }: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const current = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent | TouchEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("touchstart", onDoc, { passive: true });
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("touchstart", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className={`menu-select${open ? " is-open" : ""}${className ? ` ${className}` : ""}`} ref={rootRef}>
      {open && (
        <button
          type="button"
          className="menu-select-backdrop"
          aria-label="Cerrar"
          onClick={() => setOpen(false)}
        />
      )}
      <button
        type="button"
        className="menu-select-trigger field"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={label}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="menu-select-label">{current?.label ?? ""}</span>
        <span className="menu-select-chevron" aria-hidden />
      </button>
      {open && (
        <ul className="menu-select-list" id={listId} role="listbox" aria-label={label}>
          {options.map((opt) => {
            const selected = opt.value === value;
            return (
              <li key={opt.value} role="option" aria-selected={selected}>
                <button
                  type="button"
                  className={`menu-select-option${selected ? " is-selected" : ""}`}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                >
                  <span className="menu-select-radio" aria-hidden />
                  {opt.label}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
