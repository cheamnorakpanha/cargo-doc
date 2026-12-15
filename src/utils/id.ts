/**
 * Generates a unique record id.
 * `crypto.randomUUID` only exists in secure contexts (https / localhost), so
 * fall back to a random string when the app is opened over plain http (e.g. LAN IP).
 */
export function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}
