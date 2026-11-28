import { useEffect, useMemo, useState } from "react";
import { assetUrl } from "../lib/assets";
import { filesToJpegDataUrls } from "../lib/images";
import { renderMarkdown } from "../lib/markdown";
import { stripScoreMentions } from "../lib/text";
import type { Game } from "../lib/types";
import { FilePick } from "./FilePick";
import { Lightbox } from "./Lightbox";
import { MenuSelect } from "./MenuSelect";

type MoveTarget = { id: string; title: string };

type Props = {
  game: Game;
  canEdit: boolean;
  hasPrev: boolean;
  hasNext: boolean;
  backLabel?: string;
  moveTargets?: MoveTarget[];
  onBack: () => void;
  onPrev: () => void;
  onNext: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onScreenshotsChange?: (screenshots: string[]) => Promise<void>;
  onMoveScreenshots?: (srcs: string[], targetId: string) => Promise<void>;
};

export function GameDetail({
  game,
  canEdit,
  hasPrev,
  hasNext,
  backLabel = "Volver",
  moveTargets = [],
  onBack,
  onPrev,
  onNext,
  onEdit,
  onDelete,
  onScreenshotsChange,
  onMoveScreenshots,
}: Props) {
  const [light, setLight] = useState<string | null>(null);
  const [busyShot, setBusyShot] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [moving, setMoving] = useState(false);
  const [targetId, setTargetId] = useState("");
  const html = renderMarkdown(stripScoreMentions(game.review ?? ""));
  const header = game.description ? stripScoreMentions(game.description) : "";
  const shots = game.screenshots ?? [];
  const selectedSet = useMemo(() => new Set(selected), [selected]);

  useEffect(() => {
    setSelected([]);
    setMoving(false);
    setTargetId("");
  }, [game.id]);

  const targetOptions = useMemo(
    () => [
      { value: "", label: "Elegir juego…" },
      ...moveTargets.map((t) => ({ value: t.id, label: t.title })),
    ],
    [moveTargets],
  );

  function toggleSelect(src: string) {
    setSelected((prev) =>
      prev.includes(src) ? prev.filter((s) => s !== src) : [...prev, src],
    );
  }

  async function removeShot(src: string) {
    if (!onScreenshotsChange || busyShot) return;
    setBusyShot(true);
    try {
      await onScreenshotsChange(shots.filter((s) => s !== src));
      setSelected((prev) => prev.filter((s) => s !== src));
    } finally {
      setBusyShot(false);
    }
  }

  async function addShots(files: FileList | null) {
    if (!onScreenshotsChange || busyShot) return;
    setBusyShot(true);
    try {
      const urls = await filesToJpegDataUrls(files, 1280, 0.86);
      if (!urls.length) return;
      await onScreenshotsChange([...shots, ...urls]);
    } finally {
      setBusyShot(false);
    }
  }

  async function confirmMove() {
    if (!onMoveScreenshots || !targetId || !selected.length || busyShot) return;
    setBusyShot(true);
    try {
      await onMoveScreenshots(selected, targetId);
      setSelected([]);
      setMoving(false);
      setTargetId("");
    } finally {
      setBusyShot(false);
    }
  }

  return (
    <article>
      <div className="toolbar detail-toolbar" style={{ marginBottom: 24 }}>
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          ← {backLabel}
        </button>
        <div className="detail-nav">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onPrev}
            disabled={!hasPrev}
            aria-label="Juego anterior"
          >
            ← Anterior
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onNext}
            disabled={!hasNext}
            aria-label="Juego siguiente"
          >
            Siguiente →
          </button>
        </div>
        {canEdit && (
          <>
            <button type="button" className="btn" onClick={onEdit}>
              Editar
            </button>
            <button type="button" className="btn" onClick={onDelete}>
              Borrar
            </button>
          </>
        )}
      </div>

      <div className="detail-layout">
        <div>
          <div className="detail-cover">
            {game.cover && (
              <img
                key={game.cover}
                src={assetUrl(game.cover, game.updatedAt)}
                alt={game.title}
                decoding="async"
                fetchPriority="high"
              />
            )}
            {typeof game.score === "number" && (
              <span
                className={`detail-score-badge${game.score === 100 ? " is-perfect" : ""}`}
              >
                {game.score}
              </span>
            )}
          </div>
        </div>

        <div>
          <div className="page-heading">
            <p className="page-kicker">{game.platform ?? "Ficha"}</p>
            <h1 className="page-title">{game.title}</h1>
            <div className="page-rule" aria-hidden />
          </div>

          <div className="detail-meta">
            {game.playedAt && <span>Jugado {game.playedAt}</span>}
            {game.placeholder && <span className="tag">Placeholder</span>}
            {game.tags?.map((t) => (
              <span className="tag" key={t}>
                {t}
              </span>
            ))}
          </div>

          {header && (
            <div className="detail-header-blurb">
              <p className="page-kicker">Encabezado</p>
              <p className="detail-header-text">{header}</p>
            </div>
          )}

          <div className="markdown" dangerouslySetInnerHTML={{ __html: html }} />

          {(shots.length > 0 || canEdit) && (
            <div className="shot-section">
              <div className="shot-section-head">
                <p className="page-kicker" style={{ margin: 0 }}>
                  Capturas
                  {selected.length > 0 ? ` · ${selected.length} sel.` : ""}
                </p>
                {canEdit && (
                  <div className="shot-actions">
                    {selected.length > 0 && (
                      <>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          disabled={busyShot}
                          onClick={() => {
                            setSelected([]);
                            setMoving(false);
                            setTargetId("");
                          }}
                        >
                          Limpiar
                        </button>
                        {onMoveScreenshots && moveTargets.length > 0 && (
                          <button
                            type="button"
                            className="btn"
                            disabled={busyShot}
                            onClick={() => setMoving((v) => !v)}
                          >
                            Mover
                          </button>
                        )}
                      </>
                    )}
                    {onScreenshotsChange && (
                      <FilePick
                        className="file-pick--compact"
                        label="Capturas"
                        buttonLabel={busyShot ? "Guardando…" : "Añadir capturas"}
                        hint="Varias a la vez"
                        multiple
                        disabled={busyShot}
                        onFiles={(files) => addShots(files)}
                      />
                    )}
                  </div>
                )}
              </div>

              {moving && selected.length > 0 && (
                <div className="shot-move-bar">
                  <MenuSelect
                    className="menu-select--wide"
                    label="Mover a"
                    value={targetId}
                    options={targetOptions}
                    onChange={setTargetId}
                  />
                  <button
                    type="button"
                    className="btn btn-accent"
                    disabled={!targetId || busyShot}
                    onClick={() => void confirmMove()}
                  >
                    {busyShot ? "Moviendo…" : `Mover ${selected.length}`}
                  </button>
                </div>
              )}

              {shots.length > 0 && (
                <div className="shot-grid">
                  {shots.map((src) => {
                    const isSel = selectedSet.has(src);
                    return (
                      <div
                        className={`shot-item${isSel ? " is-selected" : ""}`}
                        key={src}
                      >
                        <button
                          type="button"
                          className="shot-thumb"
                          onClick={() => setLight(assetUrl(src))}
                        >
                          <img
                            src={assetUrl(src)}
                            alt=""
                            loading="lazy"
                            decoding="async"
                          />
                        </button>
                        {canEdit && (
                          <>
                            <button
                              type="button"
                              className={`shot-select${isSel ? " is-on" : ""}`}
                              aria-label={isSel ? "Quitar de selección" : "Seleccionar"}
                              aria-pressed={isSel}
                              disabled={busyShot}
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleSelect(src);
                              }}
                            />
                            {onScreenshotsChange && (
                              <button
                                type="button"
                                className="shot-remove"
                                aria-label="Quitar captura"
                                disabled={busyShot}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void removeShot(src);
                                }}
                              >
                                ×
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <Lightbox src={light} onClose={() => setLight(null)} />
    </article>
  );
}
