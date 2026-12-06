// Pure helpers for the block editor (kept free of React so they can be unit-tested).
import { isImageUrl, isVideoUrl } from "../../lib/media";

/** Turns what a person typed into a safe http(s)/mailto URL, or "" when it isn't one. */
export function normaliseUrl(input: string): string {
  const v = input.trim();
  if (!v || /\s/.test(v)) return "";
  if (/^(https?:\/\/|mailto:)/i.test(v)) {
    try {
      new URL(v);
      return v;
    } catch {
      return "";
    }
  }
  if (/^localhost(:\d+)?(\/.*)?$/i.test(v)) return `https://${v}`;
  if (/^[a-z][a-z0-9+.-]*:/i.test(v)) return ""; // javascript:, data:, file: ...
  if (/^[^./:]+(\.[^./:]+)+(:\d+)?(\/.*)?$/.test(v)) return `https://${v}`;
  return "";
}

export type EmbedKind = "video" | "image" | "";

/** What a pasted or typed URL should become in a note. */
export function embedKind(url: string): EmbedKind {
  const u = normaliseUrl(url);
  if (!u) return "";
  if (isVideoUrl(u)) return "video";
  if (isImageUrl(u)) return "image";
  return "";
}

/** Serialised markdown → what we store (no trailing blank lines, no non-breaking spaces). */
export function cleanMarkdown(md: string): string {
  return md.replace(/ /g, " ").replace(/\s+$/, "");
}
