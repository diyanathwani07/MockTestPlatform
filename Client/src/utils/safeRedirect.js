const REDIRECT_KEY = "redirect_after_login";

/**
 * Validates that a redirect target is a safe relative application path
 * (starts with a single "/", not "//" or "/\\", and has no protocol scheme).
 */
export function getSafeRedirectPath(rawTarget) {
  if (typeof rawTarget !== "string") return null;
  const trimmed = rawTarget.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return null;
  }
  const pathPart = trimmed.split(/[?#]/)[0];
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(pathPart) || pathPart.includes("://")) {
    return null;
  }
  return trimmed;
}

export function saveRedirectTarget(rawTarget) {
  const safe = getSafeRedirectPath(rawTarget);
  if (safe) {
    sessionStorage.setItem(REDIRECT_KEY, safe);
  }
  return safe;
}

export function getStoredRedirectTarget() {
  return getSafeRedirectPath(sessionStorage.getItem(REDIRECT_KEY));
}

export function consumeRedirectTarget(overrideRaw) {
  const safe = getSafeRedirectPath(overrideRaw) || getStoredRedirectTarget();
  if (safe) {
    sessionStorage.removeItem(REDIRECT_KEY);
  }
  return safe;
}
