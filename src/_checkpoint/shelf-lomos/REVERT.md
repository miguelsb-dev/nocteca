# Checkpoint: estantería (lomos)

Rama: `checkpoint/shelf-lomos`

Para volver a esta vista sin pelear con diffs:

1. En `src/lib/libraryView.ts` pon `LIBRARY_VIEW = "shelf"`.
2. Los componentes vivos siguen en `src/components/` (`Shelf`, `GameSpine`, `PreviewCard`).
3. Si algo se rompió, restaura desde aquí:
   - `Shelf.tsx` → `src/components/Shelf.tsx`
   - `GameSpine.tsx` → `src/components/GameSpine.tsx`
   - `PreviewCard.tsx` → `src/components/PreviewCard.tsx`
   - `shelf.css` → bloque Shelf en `src/styles/app.css`
