import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  Navigate,
  NavLink,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import { AddGameModal } from "./components/AddGameModal";
import { AdminLogin } from "./components/AdminLogin";
import { Gate, clearEntered, hasEntered, markEntered } from "./components/Gate";
import { GameDetail } from "./components/GameDetail";
import { Profile } from "./components/Profile";
import { GamePanel } from "./components/GamePanel";
import { Shelf } from "./components/Shelf";
import { MenuSelect } from "./components/MenuSelect";
import { SortMenu } from "./components/SortMenu";
import { ViewToggle } from "./components/ViewToggle";
import { assetUrl } from "./lib/assets";
import { LIBRARY_VIEW } from "./lib/libraryView";
import { canMutate, getMode, isTauri, logoutOwner } from "./lib/auth";
import type { PanelDensity } from "./lib/panelDensity";
import { loadLibraryPrefs, saveLibraryPrefs } from "./lib/libraryPrefs";
import {
  MEDIA_SECTIONS,
  normalizeKind,
  sectionForKind,
  type MediaSection,
} from "./lib/mediaKind";
import { isNoctecaApp } from "./lib/platform";
import {
  deleteGame,
  filterGames,
  getFolderPath,
  getGames,
  getProfile,
  getSyncStatus,
  itemKind,
  listPlatforms,
  loadLibrary,
  moveScreenshots,
  openLibraryFolder,
  sortGames,
  subscribe,
  syncNow,
  updateProfile,
  upsertGame,
} from "./lib/library";
import type { MediaKind, SortMode } from "./lib/types";

function useLibrary() {
  return useSyncExternalStore(subscribe, getGames, getGames);
}

function useProfileStore() {
  return useSyncExternalStore(subscribe, getProfile, getProfile);
}

function RequireEntered({ children }: { children: React.ReactNode }) {
  if (!hasEntered()) return <Navigate to="/" replace />;
  return children;
}

function ShellLayout() {
  const owner = canMutate();
  const navigate = useNavigate();
  const location = useLocation();
  const [entering, setEntering] = useState(
    () => Boolean(location.state && (location.state as { fromGate?: boolean }).fromGate),
  );

  useEffect(() => {
    if (!entering) return;
    const t = window.setTimeout(() => setEntering(false), 700);
    return () => window.clearTimeout(t);
  }, [entering]);

  return (
    <div className={`app-shell${entering ? " is-entering" : ""}`} data-theme="nocturna">
      <aside className="side-nav">
        <button
          type="button"
          className="brand"
          style={{ all: "unset", cursor: "pointer", display: "flex", alignItems: "center", lineHeight: 1 }}
          onClick={() => {
            clearEntered();
            navigate("/");
          }}
          aria-label="Ir a la portada"
        >
          <img
            className="brand-mark brand-mark-logo brand-mark-icon"
            src={assetUrl("/logo-mark.png", "11")}
            alt="nocteca."
            width={48}
            height={48}
            decoding="async"
          />
        </button>
        <ul className="nav-list">
          {[
            [MEDIA_SECTIONS.game.path, MEDIA_SECTIONS.game.nav],
            [MEDIA_SECTIONS.book.path, MEDIA_SECTIONS.book.nav],
            [MEDIA_SECTIONS.film.path, MEDIA_SECTIONS.film.nav],
          ].map(([to, label]) => (
            <li key={to}>
              <NavLink
                className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}
                to={to}
              >
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
        <div className="nav-about">
          <NavLink
            className={({ isActive }) => `nav-about-link${isActive ? " active" : ""}`}
            to="/sobre-mi"
          >
            Sobre mí
          </NavLink>
        </div>
        <div className="nav-footer">
          {owner && (
            <>
              {isTauri() && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => void openLibraryFolder()}
                >
                  {getFolderPath() ? "Cambiar carpeta" : "Abrir carpeta"}
                </button>
              )}
              {!isTauri() &&
                getMode() === "owner" &&
                !import.meta.env.DEV &&
                !isNoctecaApp() && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => {
                      logoutOwner();
                      navigate("/videojuegos");
                      window.location.reload();
                    }}
                  >
                    Logout
                  </button>
                )}
            </>
          )}
        </div>
      </aside>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}

function scrollKeyFor(kind: MediaKind) {
  return `nocteca_library_scroll_${kind}`;
}

function saveLibraryScroll(kind: MediaKind) {
  const y = window.scrollY;
  if (y > 0) sessionStorage.setItem(scrollKeyFor(kind), String(y));
}

function restoreLibraryScroll(kind: MediaKind) {
  const y = Number(sessionStorage.getItem(scrollKeyFor(kind)) || 0);
  if (!Number.isFinite(y) || y <= 0) return () => {};
  const apply = () => window.scrollTo({ top: y, left: 0, behavior: "instant" as ScrollBehavior });
  apply();
  const timers = [0, 50, 150, 350, 700].map((ms) => window.setTimeout(apply, ms));
  const onLoad = () => apply();
  window.addEventListener("load", onLoad);
  return () => {
    timers.forEach((t) => window.clearTimeout(t));
    window.removeEventListener("load", onLoad);
  };
}

function CollectionPage({ section }: { section: MediaSection }) {
  const all = useLibrary();
  const navigate = useNavigate();
  const owner = canMutate();
  const sync = useSyncExternalStore(subscribe, getSyncStatus, getSyncStatus);
  const [prefs, setPrefs] = useState(() => loadLibraryPrefs(section.kind));
  const [modal, setModal] = useState(false);

  const { query, sort, density, platform } = prefs;

  const sectionItems = useMemo(
    () => all.filter((g) => itemKind(g) === section.kind),
    [all, section.kind],
  );

  const platforms = useMemo(() => listPlatforms(sectionItems), [sectionItems]);

  const visible = useMemo(
    () => sortGames(filterGames(sectionItems, query, platform, section.kind), sort),
    [sectionItems, query, platform, section.kind, sort],
  );

  useEffect(() => {
    setPrefs(loadLibraryPrefs(section.kind));
  }, [section.kind]);

  useEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    return restoreLibraryScroll(section.kind);
  }, [section.kind]);

  function updatePrefs(
    patch: Partial<{ query: string; sort: SortMode; density: PanelDensity; platform: string }>,
  ) {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      saveLibraryPrefs(next, section.kind);
      return next;
    });
  }

  function openItem(id: string) {
    saveLibraryScroll(section.kind);
    navigate(`/ficha/${id}`);
  }

  return (
    <section>
      <div className="topbar">
        <div className="page-heading">
          <p className="page-kicker">Nocteca</p>
          <h1 className="page-title">
            {section.title}
            <span className="library-count" title={`${section.title} en la colección`}>
              {visible.length}
              {(query.trim() || platform) && visible.length !== sectionItems.length
                ? ` / ${sectionItems.length}`
                : ""}
            </span>
          </h1>
          <div className="page-rule" aria-hidden />
          {owner && sync.canSync && (
            <p className={`sync-status${sync.error ? " is-error" : ""}`}>
              {sync.syncing
                ? "Subiendo al servidor…"
                : sync.error
                  ? `Sync: ${sync.error}`
                  : sync.at
                    ? "Guardado en el servidor"
                    : "Los cambios se suben solos"}
            </p>
          )}
        </div>
        <div className="toolbar toolbar-filters">
          <input
            className="field"
            placeholder="Buscar"
            value={query}
            onChange={(e) => updatePrefs({ query: e.target.value })}
          />
          <MenuSelect
            label={`Filtrar por ${section.platformLabel.toLowerCase()}`}
            className="menu-select--wide"
            value={platform}
            onChange={(next) => updatePrefs({ platform: next })}
            options={[
              { value: "", label: section.allPlatformsLabel },
              ...platforms.map((p) => ({ value: p, label: p })),
            ]}
          />
          <SortMenu
            value={sort}
            playedLabel={section.playedLabel}
            onChange={(next) => updatePrefs({ sort: next })}
          />
          {LIBRARY_VIEW === "panel" && (
            <ViewToggle value={density} onChange={(next) => updatePrefs({ density: next })} />
          )}
          {owner && sync.canSync && (
            <button
              type="button"
              className="btn btn-ghost"
              disabled={sync.syncing}
              onClick={() => void syncNow()}
              title="Subir la biblioteca de este dispositivo al servidor"
            >
              {sync.syncing ? "Sincronizando…" : "Sincronizar"}
            </button>
          )}
          {owner && (
            <button type="button" className="btn btn-accent" onClick={() => setModal(true)}>
              {section.addLabel}
            </button>
          )}
        </div>
      </div>

      <div className={`library-stage library-stage--${LIBRARY_VIEW}`}>
        {LIBRARY_VIEW === "shelf" ? (
          <Shelf games={visible} onOpen={openItem} />
        ) : (
          <GamePanel
            games={visible}
            density={density}
            emptyLabel={section.emptyLabel}
            onOpen={openItem}
          />
        )}
      </div>

      {modal && (
        <AddGameModal
          kind={section.kind}
          onClose={() => setModal(false)}
          onSave={async (data) => {
            await upsertGame({ ...data, kind: section.kind });
          }}
        />
      )}
    </section>
  );
}

function ItemPage() {
  const { id = "" } = useParams();
  const games = useLibrary();
  const navigate = useNavigate();
  const game = games.find((g) => g.id === id);
  const kind = normalizeKind(game?.kind);
  const section = sectionForKind(kind);
  const prefs = useMemo(() => loadLibraryPrefs(kind), [kind]);
  const ordered = useMemo(() => {
    const sectionItems = games.filter((g) => itemKind(g) === kind);
    return sortGames(
      filterGames(sectionItems, prefs.query, prefs.platform, kind),
      prefs.sort,
    );
  }, [games, kind, prefs.query, prefs.platform, prefs.sort]);
  const index = ordered.findIndex((g) => g.id === id);
  const owner = canMutate();
  const [modal, setModal] = useState(false);
  const prev = index > 0 ? ordered[index - 1] : null;
  const next = index >= 0 && index < ordered.length - 1 ? ordered[index + 1] : null;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  if (!game) {
    return (
      <div>
        <p className="page-lead">No encontrado.</p>
        <button type="button" className="btn" onClick={() => navigate(section.path)}>
          Volver
        </button>
      </div>
    );
  }

  return (
    <>
      <GameDetail
        game={game}
        canEdit={owner}
        hasPrev={Boolean(prev)}
        hasNext={Boolean(next)}
        backLabel={section.nav}
        onBack={() => navigate(section.path)}
        onPrev={() => prev && navigate(`/ficha/${prev.id}`, { replace: true })}
        onNext={() => next && navigate(`/ficha/${next.id}`, { replace: true })}
        onEdit={() => setModal(true)}
        onDelete={async () => {
          await deleteGame(game.id);
          navigate(section.path);
        }}
        moveTargets={
          owner
            ? games
                .filter((g) => g.id !== game.id && itemKind(g) === kind)
                .map((g) => ({ id: g.id, title: g.title }))
                .sort((a, b) => a.title.localeCompare(b.title, "es"))
            : []
        }
        onScreenshotsChange={
          owner
            ? async (screenshots) => {
                await upsertGame({ ...game, screenshots, title: game.title, kind });
              }
            : undefined
        }
        onMoveScreenshots={
          owner
            ? async (srcs, targetId) => {
                await moveScreenshots(game.id, targetId, srcs);
              }
            : undefined
        }
      />
      {modal && (
        <AddGameModal
          initial={game}
          kind={kind}
          onClose={() => setModal(false)}
          onSave={async (data) => {
            await upsertGame({ ...data, id: game.id, kind });
          }}
        />
      )}
    </>
  );
}

function PerfilPage() {
  const profile = useProfileStore();
  return (
    <Profile
      profile={profile}
      canEdit={canMutate()}
      onSave={async (p) => {
        await updateProfile(p);
      }}
    />
  );
}

function GateRoute() {
  const navigate = useNavigate();
  useEffect(() => {
    if (hasEntered()) navigate("/videojuegos", { replace: true });
  }, [navigate]);
  return <Gate />;
}

function AdminLoginRoute() {
  const navigate = useNavigate();
  return (
    <AdminLogin
      onSuccess={() => {
        markEntered();
        navigate("/videojuegos", { replace: true });
      }}
    />
  );
}

function LegacyJuegoRedirect() {
  const { id = "" } = useParams();
  return <Navigate to={`/ficha/${id}`} replace />;
}

export default function App() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void loadLibrary().finally(() => setReady(true));
  }, []);

  if (!ready) {
    return (
      <div className="gate" data-theme="nocturna" aria-busy>
        <span className="gate-app" style={{ position: "absolute", left: 28, bottom: 36 }}>
          nocteca<span>.</span>
        </span>
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<GateRoute />} />
      <Route path="/admin/login" element={<AdminLoginRoute />} />
      <Route
        element={
          <RequireEntered>
            <ShellLayout />
          </RequireEntered>
        }
      >
        <Route
          path="/videojuegos"
          element={<CollectionPage section={MEDIA_SECTIONS.game} />}
        />
        <Route path="/libros" element={<CollectionPage section={MEDIA_SECTIONS.book} />} />
        <Route path="/cine" element={<CollectionPage section={MEDIA_SECTIONS.film} />} />
        <Route path="/ficha/:id" element={<ItemPage />} />
        <Route path="/juego/:id" element={<LegacyJuegoRedirect />} />
        <Route path="/sobre-mi" element={<PerfilPage />} />
        <Route path="/perfil" element={<Navigate to="/sobre-mi" replace />} />
        <Route path="/biblioteca" element={<Navigate to="/videojuegos" replace />} />
        <Route path="/capturas" element={<Navigate to="/videojuegos" replace />} />
        <Route path="/inicio" element={<Navigate to="/videojuegos" replace />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
