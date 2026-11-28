import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { assetUrl } from "../lib/assets";
import type { PanelDensity } from "../lib/panelDensity";
import { stripScoreMentions } from "../lib/text";
import type { Game } from "../lib/types";

type Props = {
  games: Game[];
  onOpen: (id: string) => void;
  density?: PanelDensity;
  emptyLabel?: string;
};

type HoverPreview = {
  game: Game;
  left: number;
  top: number;
};

const PREVIEW_W = 260;
const PREVIEW_H = 168;

function formatPlayed(playedAt?: string): string | null {
  if (!playedAt) return null;
  const d = new Date(playedAt);
  if (Number.isNaN(d.getTime())) return playedAt;
  return d.toLocaleDateString("es-ES", { month: "short", year: "numeric" });
}

function previewBlurb(game: Game): string {
  const raw = game.description?.trim() || game.review?.trim() || "";
  if (!raw) return "";
  return stripScoreMentions(raw).replace(/\s+/g, " ").trim();
}

function placePreview(rect: DOMRect): { left: number; top: number } {
  const gap = 12;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let left = rect.right + gap;
  if (left + PREVIEW_W > vw - 12) left = rect.left - PREVIEW_W - gap;
  if (left < 12) left = Math.max(12, Math.min(rect.left, vw - PREVIEW_W - 12));
  let top = rect.top;
  if (top + PREVIEW_H > vh - 12) top = Math.max(12, vh - PREVIEW_H - 12);
  return { left, top };
}

export function GamePanel({
  games,
  onOpen,
  density = "md",
  emptyLabel = "Aún no hay juegos",
}: Props) {
  const [ready, setReady] = useState(false);
  const [hover, setHover] = useState<HoverPreview | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const canHover =
    typeof window !== "undefined" &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  useEffect(() => {
    setReady(false);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setReady(true);
      return;
    }
    const id = window.requestAnimationFrame(() => setReady(true));
    return () => window.cancelAnimationFrame(id);
  }, [games, density]);

  useEffect(() => {
    if (!hover) return;
    const clear = () => setHover(null);
    window.addEventListener("scroll", clear, true);
    window.addEventListener("resize", clear);
    return () => {
      window.removeEventListener("scroll", clear, true);
      window.removeEventListener("resize", clear);
    };
  }, [hover]);

  if (!games.length) {
    return <div className="empty-state">{emptyLabel}</div>;
  }

  const isList = density === "list";
  const hoverBlurb = hover ? previewBlurb(hover.game) : "";
  const hoverPlayed = hover ? formatPlayed(hover.game.playedAt) : null;

  return (
    <div
      className={`game-panel density-${density}${ready ? " is-ready" : ""}`}
      ref={rootRef}
    >
      <ul className={`game-panel-grid${isList ? " is-list" : ""}`}>
        {games.map((game, index) => {
          const played = formatPlayed(game.playedAt);
          const hasScore = typeof game.score === "number";
          return (
            <li
              key={game.id}
              className="game-tile-wrap"
              style={{ ["--tile-i" as string]: index }}
              onMouseEnter={
                canHover
                  ? (e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      setHover({ game, ...placePreview(rect) });
                    }
                  : undefined
              }
              onMouseLeave={canHover ? () => setHover(null) : undefined}
            >
              <button
                type="button"
                className={`game-tile${isList ? " is-list-row" : ""}`}
                onClick={() => onOpen(game.id)}
                aria-label={
                  hasScore ? `${game.title}, nota ${game.score}` : game.title
                }
              >
                <span className="game-tile-poster">
                  {game.cover ? (
                    <img
                      key={game.cover}
                      src={assetUrl(game.cover, game.updatedAt)}
                      alt=""
                      draggable={false}
                      loading="lazy"
                      decoding="async"
                      width={240}
                      height={340}
                    />
                  ) : (
                    <span className="game-tile-fallback">{game.title}</span>
                  )}
                  <span className="game-tile-veil" aria-hidden />
                  {hasScore && !isList && (
                    <span
                      className={`game-tile-score${game.score === 100 ? " is-perfect" : ""}`}
                      aria-hidden
                    >
                      <span className="game-tile-score-num">{game.score}</span>
                      <span className="game-tile-score-label">nota</span>
                    </span>
                  )}
                </span>
                <span className="game-tile-meta">
                  <span className="game-tile-title">{game.title}</span>
                  <span className="game-tile-sub">
                    {game.platform && <span>{game.platform}</span>}
                    {game.platform && played && <span aria-hidden>·</span>}
                    {played && <span>{played}</span>}
                  </span>
                </span>
                {hasScore && isList && (
                  <span
                    className={`game-tile-score game-tile-score--inline${game.score === 100 ? " is-perfect" : ""}`}
                    aria-hidden
                  >
                    <span className="game-tile-score-num">{game.score}</span>
                    <span className="game-tile-score-label">nota</span>
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {canHover &&
        hover &&
        createPortal(
          <aside
            className="game-tile-hover-preview is-open"
            style={{ left: hover.left, top: hover.top }}
            aria-hidden
          >
            <p className="game-tile-hover-preview-title">{hover.game.title}</p>
            {(hover.game.platform || hoverPlayed || typeof hover.game.score === "number") && (
              <p className="game-tile-hover-preview-meta">
                {[
                  hover.game.platform,
                  hoverPlayed,
                  typeof hover.game.score === "number" ? `Nota ${hover.game.score}` : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            )}
            {hoverBlurb ? (
              <p className="game-tile-hover-preview-text">{hoverBlurb}</p>
            ) : (
              <p className="game-tile-hover-preview-text is-muted">Sin sinopsis…</p>
            )}
          </aside>,
          document.body,
        )}
    </div>
  );
}
