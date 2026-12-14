const dateFormatter = new Intl.DateTimeFormat("zh-CN", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: "UTC",
});

/** Format a content date (Date or ISO string) consistently on server and client. */
export const formatDate = (value: string | Date | null | undefined): string => {
  if (!value) return "—";

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  return dateFormatter.format(date);
};

/**
 * Image index dates use the compact `YYYYMMDD-HHMMSS` format, for example
 * `20250729-125156`. Formatting it manually avoids timezone drift.
 */
export const formatImageDate = (value: string | null | undefined): string => {
  if (!value) return "—";

  const match = /^(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})$/.exec(value);
  if (!match) return formatDate(value);

  const [, year, month, day, hour, minute] = match;
  return `${year}-${month}-${day} ${hour}:${minute}`;
};

/** Format a byte count returned by the image index. */
export const formatFileSize = (value: string | number): string => {
  const bytes = Number(value);
  if (!Number.isFinite(bytes) || bytes <= 0) return "—";

  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
};

/** Format a Date for "fetched at" captions. */
export const formatDateTime = (value: Date | string | null | undefined): string => {
  if (!value) return "—";

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Shanghai",
  }).format(date);
};

export const fileNameFromUrl = (url: string | null | undefined): string => {
  if (!url) return "";

  try {
    const path = new URL(url, "https://example.invalid").pathname;
    return decodeURIComponent(path.split("/").filter(Boolean).at(-1) || "");
  } catch {
    return url.split("/").filter(Boolean).at(-1) || "";
  }
};

/** Detect the image archive type from its filename. */
export const fileTypeFromName = (name: string): string => {
  const lower = name.toLowerCase();

  if (lower.endsWith(".iso")) return "ISO";
  if (lower.endsWith(".tar.xz")) return "tar.xz";
  if (lower.endsWith(".tar.gz")) return "tar.gz";
  if (lower.endsWith(".tar.zst")) return "tar.zst";
  if (lower.endsWith(".tar.bz2")) return "tar.bz2";
  if (lower.endsWith(".img.xz")) return "img.xz";
  if (lower.endsWith(".img.gz")) return "img.gz";
  if (lower.endsWith(".img")) return "img";
  if (lower.endsWith(".raw.xz")) return "raw.xz";
  if (lower.endsWith(".raw")) return "raw";

  const extension = lower.match(/\.[^.]+$/)?.[0];
  return extension ? extension.slice(1) : "文件";
};

/** Rough reading time for mixed Chinese/English technical articles. */
export const estimateReadingMinutes = (bodyHtml?: string): number => {
  if (!bodyHtml) return 1;

  const text = bodyHtml
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z#0-9]+;/gi, " ");

  const cjkCount = (text.match(/[\u4e00-\u9fff]/g) || []).length;
  const words = text
    .replace(/[\u4e00-\u9fff]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  return Math.max(1, Math.ceil(cjkCount / 400 + words / 200));
};
