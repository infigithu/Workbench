// Helpers for media links. Workbench never uploads or fetches files: it only embeds URLs.
import type { PinKind } from "../data/types";

const IMAGE_EXT = /\.(png|jpe?g|gif|webp|avif|svg|bmp)(\?.*)?$/i;
const VIDEO_EXT = /\.(mp4|webm|mov|ogg|m4v)(\?.*)?$/i;
const IMAGE_HOSTS = /(^|\.)(images\.unsplash\.com|i\.imgur\.com|i\.pinimg\.com|pbs\.twimg\.com|cdn\.dribbble\.com|mir-s3-cdn-cf\.behance\.net)$/i;

function parse(url: string): URL | null {
  try {
    const u = new URL(url.trim());
    return u.protocol === "http:" || u.protocol === "https:" ? u : null;
  } catch {
    return null;
  }
}

export function youtubeId(url: string): string {
  const u = parse(url);
  if (!u) return "";
  const host = u.hostname.replace(/^www\.|^m\./, "");
  if (host === "youtu.be") return u.pathname.slice(1).split("/")[0];
  if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (u.pathname === "/watch") return u.searchParams.get("v") ?? "";
    const m = u.pathname.match(/^\/(embed|shorts|live)\/([\w-]+)/);
    if (m) return m[2];
  }
  return "";
}

export function vimeoId(url: string): string {
  const u = parse(url);
  if (!u || !/(^|\.)vimeo\.com$/.test(u.hostname)) return "";
  return u.pathname.match(/\/(\d+)/)?.[1] ?? "";
}

/** iframe src for supported video sites, or "" (use a <video> tag for direct files). */
export function videoEmbedSrc(url: string): string {
  const yt = youtubeId(url);
  if (/^[\w-]{6,}$/.test(yt)) return `https://www.youtube-nocookie.com/embed/${yt}`;
  const vm = vimeoId(url);
  if (vm) return `https://player.vimeo.com/video/${vm}`;
  return "";
}

export function isImageUrl(url: string): boolean {
  const u = parse(url);
  return !!u && (IMAGE_EXT.test(u.pathname) || IMAGE_HOSTS.test(u.hostname));
}

export function isVideoUrl(url: string): boolean {
  const u = parse(url);
  return !!u && (VIDEO_EXT.test(u.pathname) || !!videoEmbedSrc(url));
}

/** Guesses the pin type for a pasted value. */
export function detectPinKind(value: string): PinKind {
  const v = value.trim();
  if (isHexColor(v)) return "color";
  if (!parse(v)) return "note";
  if (isImageUrl(v)) return "image";
  if (isVideoUrl(v)) return "video";
  return "link";
}

export function isHexColor(v: string): boolean {
  return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v.trim());
}
