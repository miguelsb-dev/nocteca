/** Normaliza ficheros de imagen a JPEG data-URL (evita HEIC/AVIF/rutas cacheadas). */

export async function fileToJpegDataUrl(
  file: File,
  maxEdge = 1280,
  quality = 0.86,
): Promise<string> {
  const bitmap = await loadBitmap(file);
  try {
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const w = Math.max(1, Math.round(bitmap.width * scale));
    const h = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("No se pudo procesar la imagen");
    ctx.drawImage(bitmap, 0, 0, w, h);
    const url = canvas.toDataURL("image/jpeg", quality);
    if (!url.startsWith("data:image/jpeg")) {
      throw new Error("Formato de imagen no soportado");
    }
    return url;
  } finally {
    bitmap.close();
  }
}

export async function filesToJpegDataUrls(
  files: FileList | null | File[],
  maxEdge = 1280,
  quality = 0.86,
): Promise<string[]> {
  const list = !files ? [] : Array.isArray(files) ? files : [...files];
  const out: string[] = [];
  for (const file of list) {
    if (!file.type.startsWith("image/") && !/\.(jpe?g|png|webp|gif|avif|bmp)$/i.test(file.name)) {
      continue;
    }
    out.push(await fileToJpegDataUrl(file, maxEdge, quality));
  }
  return out;
}

async function loadBitmap(file: File): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file);
  } catch {
    const obj = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("No se pudo leer la imagen"));
        el.src = obj;
      });
      return await createImageBitmap(img);
    } finally {
      URL.revokeObjectURL(obj);
    }
  }
}
