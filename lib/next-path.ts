const ALLOWED = ["/my-learning", "/courses", "/pricing", "/admin/emails"];

/** Where to go after signing in. Only known pages of this site, so a link can't send members elsewhere. */
export function safeNext(raw: unknown): string | null {
  if (typeof raw !== "string" || raw.includes("\\") || raw.includes("..") || raw.startsWith("//")) return null;
  return ALLOWED.includes(raw) || /^\/courses\/instagram-growth\/[a-z0-9-]+$/.test(raw) ? raw : null;
}
