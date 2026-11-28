import type { MediaKind } from "./types";

export const MEDIA_KINDS: MediaKind[] = ["game", "book", "film"];

export type MediaSection = {
  kind: MediaKind;
  path: string;
  nav: string;
  title: string;
  singular: string;
  emptyLabel: string;
  addLabel: string;
  editLabel: string;
  platformLabel: string;
  allPlatformsLabel: string;
  playedLabel: string;
  platforms: string[];
};

export const MEDIA_SECTIONS: Record<MediaKind, MediaSection> = {
  game: {
    kind: "game",
    path: "/videojuegos",
    nav: "Videojuegos",
    title: "Videojuegos",
    singular: "juego",
    emptyLabel: "Aún no hay juegos",
    addLabel: "Añadir juego",
    editLabel: "Editar juego",
    platformLabel: "Plataforma",
    allPlatformsLabel: "Todas las consolas",
    playedLabel: "Fecha jugado",
    platforms: [
      "PC",
      "Switch | 2",
      "PS5",
      "PS4",
      "PS3",
      "PS2",
      "PSP",
      "WII",
      "NDS",
      "N3DS",
      "Game Boy",
      "Otro",
    ],
  },
  book: {
    kind: "book",
    path: "/libros",
    nav: "Libros",
    title: "Libros",
    singular: "libro",
    emptyLabel: "Aún no hay libros",
    addLabel: "Añadir libro",
    editLabel: "Editar libro",
    platformLabel: "Formato",
    allPlatformsLabel: "Todos los formatos",
    playedLabel: "Fecha leído",
    platforms: ["Papel", "Ebook", "Audiolibro", "Otro"],
  },
  film: {
    kind: "film",
    path: "/cine",
    nav: "Cine",
    title: "Películas y series",
    singular: "título",
    emptyLabel: "Aún no hay títulos",
    addLabel: "Añadir título",
    editLabel: "Editar título",
    platformLabel: "Plataforma",
    allPlatformsLabel: "Todas las plataformas",
    playedLabel: "Fecha visto",
    platforms: [
      "Cine",
      "Netflix",
      "Prime Video",
      "Disney+",
      "HBO Max",
      "Filmin",
      "Blu-ray",
      "DVD",
      "Otro",
    ],
  },
};

export function normalizeKind(kind?: string | null): MediaKind {
  if (kind === "book" || kind === "film" || kind === "game") return kind;
  return "game";
}

export function sectionForPath(pathname: string): MediaSection | null {
  const clean = pathname.replace(/\/$/, "") || "/";
  return (
    Object.values(MEDIA_SECTIONS).find((s) => clean === s.path || clean.endsWith(s.path)) ??
    null
  );
}

export function sectionForKind(kind?: string | null): MediaSection {
  return MEDIA_SECTIONS[normalizeKind(kind)];
}
