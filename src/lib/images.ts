// Client-side image shrinking for notes. Workbench has no file storage: pictures are stored
// inside the note as a compressed data URL, so they are scaled down and re-encoded first.

export const MAX_IMAGE_EDGE = 1400;
/** Longest data URL we accept per image (~700 KB of picture). Keeps localStorage healthy. */
export const MAX_IMAGE_DATA_URL = 950_000;

/** Scales (w, h) down so the longest edge is at most `max`; never scales up. */
export function fitWithin(w: number, h: number, max = MAX_IMAGE_EDGE): { width: number; height: number } {
  const longest = Math.max(w, h);
  if (longest <= max || longest === 0) return { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) };
  const k = max / longest;
  return { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)) };
}

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error("Could not read the image."));
    r.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("That file isn't a readable image."));
    img.src = src;
  });
}

/** Resolves to a data URL, or rejects with a message that can be shown to the user. */
export async function imageFileToDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Only image files can be added.");
  const original = await readAsDataUrl(file);
  // Animated / vector images can't be re-encoded without losing what they are.
  if (/^image\/(gif|svg\+xml)$/.test(file.type)) {
    if (original.length > MAX_IMAGE_DATA_URL) throw new Error("That GIF or SVG is too large (limit about 700 KB). Use a link instead.");
    return original;
  }
  const img = await loadImage(original);
  let edge = MAX_IMAGE_EDGE;
  for (const quality of [0.84, 0.72, 0.6]) {
    const { width, height } = fitWithin(img.naturalWidth, img.naturalHeight, edge);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Your browser can't process images.");
    ctx.drawImage(img, 0, 0, width, height);
    // WebP keeps transparency and is small; Safari falls back to PNG, so use JPEG there.
    let out = canvas.toDataURL("image/webp", quality);
    if (!out.startsWith("data:image/webp")) {
      ctx.globalCompositeOperation = "destination-over";
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, width, height);
      out = canvas.toDataURL("image/jpeg", quality);
    }
    if (out.length <= MAX_IMAGE_DATA_URL) return out;
    edge = Math.round(edge * 0.75);
  }
  throw new Error("That image is too large even after shrinking. Use a smaller one or paste a link.");
}
