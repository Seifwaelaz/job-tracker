/**
 * Only allow same-origin relative paths as post-login redirect targets, to prevent
 * open redirects like `/login?next=https://evil.example` or `//evil.example`.
 */
export function safeRedirectPath(next: unknown, fallback = "/dashboard"): string {
  if (typeof next !== "string") return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
