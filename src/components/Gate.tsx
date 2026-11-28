import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { assetUrl } from "../lib/assets";
import { MEDIA_SECTIONS } from "../lib/mediaKind";
import { IconBook, IconClapper, IconPad } from "./GateIcons";

const ENTERED_KEY = "nocteca_entered";

export function hasEntered(): boolean {
  return sessionStorage.getItem(ENTERED_KEY) === "1";
}

export function markEntered(): void {
  sessionStorage.setItem(ENTERED_KEY, "1");
}

export function clearEntered(): void {
  sessionStorage.removeItem(ENTERED_KEY);
}

const LANDING = [
  {
    key: "game" as const,
    label: MEDIA_SECTIONS.game.nav,
    path: MEDIA_SECTIONS.game.path,
    hint: "Partidas, consolas y notas",
    icon: IconPad,
  },
  {
    key: "book" as const,
    label: MEDIA_SECTIONS.book.nav,
    path: MEDIA_SECTIONS.book.path,
    hint: "Lecturas y formatos",
    icon: IconBook,
  },
  {
    key: "film" as const,
    label: MEDIA_SECTIONS.film.nav,
    path: MEDIA_SECTIONS.film.path,
    hint: "Cine y series",
    icon: IconClapper,
  },
];

export function Gate() {
  const navigate = useNavigate();
  const [leaving, setLeaving] = useState<string | null>(null);

  function enter(path: string) {
    if (leaving) return;
    setLeaving(path);
    markEntered();
    window.setTimeout(() => navigate(path, { state: { fromGate: true } }), 520);
  }

  return (
    <div className={`gate${leaving ? " is-leaving" : ""}`} data-theme="nocturna">
      <div
        className="gate-hero"
        aria-hidden
        style={{ ["--gate-pattern" as string]: `url(${assetUrl("/demo/gate-hero.png", "7")})` }}
      />
      <div className="gate-landing">
        <header className="gate-brand-block">
          <p className="gate-app" aria-label="nocteca.">
            <img
              className="gate-app-mark"
              src={assetUrl("/logo-mark.png", "11")}
              alt=""
              width={88}
              height={88}
              decoding="async"
            />
            <span className="gate-app-name">
              octeca<span>.</span>
            </span>
          </p>
          <div className="gate-author">
            <span className="gate-author-name">Miguel Soto Blanco</span>
            <span className="gate-author-handle">@xMigueSBx</span>
          </div>
          <p className="gate-landing-lead">Biblioteca personal</p>
          <div className="page-rule gate-landing-rule" aria-hidden />
        </header>

        <nav className="gate-choices" aria-label="Secciones">
          {LANDING.map((item, i) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                className={`gate-choice${leaving === item.path ? " is-picked" : ""}`}
                style={{ ["--choice-i" as string]: i }}
                onClick={() => enter(item.path)}
                disabled={Boolean(leaving)}
              >
                <span className="gate-choice-frame">
                  <Icon />
                </span>
                <span className="gate-choice-copy">
                  <span className="gate-choice-label">{item.label}</span>
                  <span className="gate-choice-hint">{item.hint}</span>
                </span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
