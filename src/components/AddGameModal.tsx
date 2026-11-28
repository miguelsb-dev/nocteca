import { useMemo, useState } from "react";
import { filesToJpegDataUrls } from "../lib/images";
import { sectionForKind } from "../lib/mediaKind";
import type { Game, MediaKind } from "../lib/types";
import { FilePick } from "./FilePick";
import { MenuSelect } from "./MenuSelect";

type Props = {
  initial?: Game | null;
  kind?: MediaKind;
  onClose: () => void;
  onSave: (data: Partial<Game> & { title: string }) => Promise<void>;
};

export function AddGameModal({ initial, kind, onClose, onSave }: Props) {
  const section = sectionForKind(initial?.kind ?? kind);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [platform, setPlatform] = useState(initial?.platform ?? "");
  const [tags, setTags] = useState(initial?.tags?.join(", ") ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [review, setReview] = useState(initial?.review ?? "");
  const [score, setScore] = useState(String(initial?.score ?? 80));
  const [playedAt, setPlayedAt] = useState(initial?.playedAt ?? "");
  const [cover, setCover] = useState(initial?.cover ?? "");
  const [screenshots, setScreenshots] = useState<string[]>(initial?.screenshots ?? []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const platformOptions = useMemo(() => {
    const values = ["", ...section.platforms];
    const current = initial?.platform?.trim();
    if (current && !values.includes(current)) values.push(current);
    return values.map((p) => ({
      value: p,
      label: p || `Sin ${section.platformLabel.toLowerCase()}`,
    }));
  }, [initial?.platform, section]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError("El título es obligatorio");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onSave({
        id: initial?.id,
        title: title.trim(),
        kind: section.kind,
        platform: platform.trim() || undefined,
        tags: tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        description,
        review,
        score: Math.max(0, Math.min(100, Number(score) || 0)),
        playedAt: playedAt || undefined,
        cover: cover || undefined,
        screenshots,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al guardar");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal>
      <form className="modal" onSubmit={handleSubmit}>
        <h2>{initial ? section.editLabel : section.addLabel}</h2>
        <div className="form-grid">
          <label className="form-label">
            Título
            <input className="field" value={title} onChange={(e) => setTitle(e.target.value)} required />
          </label>
          <label className="form-label">
            {section.platformLabel}
            <MenuSelect
              className="menu-select--form"
              label={section.platformLabel}
              value={platform}
              onChange={setPlatform}
              options={platformOptions}
            />
          </label>
          <label className="form-label">
            Nota 0–100
            <input
              className="field"
              type="number"
              min={0}
              max={100}
              value={score}
              onChange={(e) => setScore(e.target.value)}
            />
          </label>
          <label className="form-label">
            {section.playedLabel}
            <input
              className="field"
              type="date"
              value={playedAt}
              onChange={(e) => setPlayedAt(e.target.value)}
            />
          </label>
          <label className="form-label full">
            Tags (coma)
            <input className="field" value={tags} onChange={(e) => setTags(e.target.value)} />
          </label>
          <label className="form-label full">
            Encabezado (mini descripción al hover)
            <textarea
              className="field"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Lo que se lee al pasar el ratón por el lomo"
            />
          </label>
          <label className="form-label full">
            Reseña (Markdown)
            <textarea
              className="field"
              rows={8}
              value={review}
              onChange={(e) => setReview(e.target.value)}
            />
          </label>
          <div className="form-label">
            <FilePick
              label="Portada"
              buttonLabel="Añadir portada"
              hint="Se ajusta sola al guardar"
              onFiles={async (files) => {
                try {
                  const [url] = await filesToJpegDataUrls(files, 720, 0.88);
                  if (url) setCover(url);
                } catch (err) {
                  setError(err instanceof Error ? err.message : "Error al leer la portada");
                }
              }}
            />
          </div>
          <div className="form-label">
            <FilePick
              label="Capturas"
              buttonLabel="Añadir capturas"
              hint="Puedes elegir varias a la vez"
              multiple
              onFiles={async (files) => {
                try {
                  const urls = await filesToJpegDataUrls(files, 1280, 0.86);
                  if (urls.length) setScreenshots((prev) => [...prev, ...urls]);
                } catch (err) {
                  setError(err instanceof Error ? err.message : "Error al leer capturas");
                }
              }}
            />
          </div>
          {cover && (
            <div className="full file-pick-preview">
              <img src={cover} alt="" />
            </div>
          )}
        </div>
        {error && <p style={{ color: "var(--accent)" }}>{error}</p>}
        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-accent" disabled={busy}>
            {busy ? "Guardando…" : "Guardar"}
          </button>
        </div>
      </form>
    </div>
  );
}
