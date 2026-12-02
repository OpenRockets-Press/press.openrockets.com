// Publisher mirrors serve Press's UI but need not host its public files.
export const PRESS_ASSET_ORIGIN = "https://press.openrockets.com";

export function pressAssetUrl(value: string, hostname = typeof window === "undefined" ? "" : window.location.hostname): string {
  // Only root-relative resources are resolved here. Do not rewrite external,
  // blob, data or protocol-relative URLs, or use this for navigation.
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return value;
  if (hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]") return value;
  return PRESS_ASSET_ORIGIN + value;
}

export function publicationAvatarUrl(value: unknown): string | undefined {
  if (typeof value !== "string" || !value.trim()) return;
  const candidate = value.trim();
  if (/^\/(?:brand\/|api\/storage\/fetch\/)/.test(candidate) && !candidate.includes("\\")) {
    return pressAssetUrl(candidate);
  }
  // Old metadata may contain an email rather than an image URL.
  try {
    const url = new URL(candidate);
    if (url.protocol === "https:" && !url.username && !url.password) return url.href;
  } catch { /* Not an image URL. */ }
}
