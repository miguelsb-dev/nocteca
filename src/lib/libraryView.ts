/**
 * Vista de la biblioteca.
 * - "panel"  → rejilla de portadas (actual)
 * - "shelf"  → estantería 3D con lomos (checkpoint)
 *
 * Para volver a los lomos: cambia a "shelf" y redespliega.
 * Copia intacta en: src/_checkpoint/shelf-lomos/
 */
export type LibraryView = "shelf" | "panel";

export const LIBRARY_VIEW: LibraryView = "panel";
