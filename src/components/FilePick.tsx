import { useId, useRef, useState } from "react";

type Props = {
  label: string;
  buttonLabel?: string;
  hint?: string;
  accept?: string;
  multiple?: boolean;
  disabled?: boolean;
  className?: string;
  onFiles: (files: FileList | null) => void | Promise<void>;
};

export function FilePick({
  label,
  buttonLabel = "Elegir imagen",
  hint,
  accept = "image/*",
  multiple = false,
  disabled = false,
  className = "",
  onFiles,
}: Props) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");

  async function handleChange(files: FileList | null) {
    if (!files?.length) return;
    setName(
      files.length === 1
        ? files[0].name
        : `${files.length} archivos`,
    );
    setBusy(true);
    try {
      await onFiles(files);
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className={`file-pick${className ? ` ${className}` : ""}`}>
      <span className="file-pick-label">{label}</span>
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled || busy}
        hidden
        onChange={(e) => void handleChange(e.target.files)}
      />
      <button
        type="button"
        className="file-pick-btn"
        disabled={disabled || busy}
        onClick={() => inputRef.current?.click()}
      >
        <span className="file-pick-icon" aria-hidden>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
            <rect
              x="3"
              y="5"
              width="18"
              height="14"
              rx="2"
              stroke="currentColor"
              strokeWidth="1.6"
            />
            <circle cx="8.5" cy="10" r="1.6" fill="currentColor" />
            <path
              d="M3.5 16.5 9 12l3.2 2.4L16 11l4.5 5.5"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <span className="file-pick-copy">
          <span className="file-pick-title">
            {busy ? "Procesando…" : buttonLabel}
          </span>
          <span className="file-pick-hint">
            {name || hint || (multiple ? "Una o varias imágenes" : "PNG, JPG, WebP…")}
          </span>
        </span>
      </button>
    </div>
  );
}
