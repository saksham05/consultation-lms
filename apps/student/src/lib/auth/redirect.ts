export function getSafeRedirectPath(value: string | null | undefined): string {
  const fallback = "/dashboard";

  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return fallback;
  }

  // Backslashes and control characters must not appear
  // in a user-supplied redirect target.
  if (/[\\\u0000-\u001F\u007F]/.test(value)) {
    return fallback;
  }

  try {
    const url = new URL(value, "http://localhost");

    if (url.origin !== "http://localhost") {
      return fallback;
    }

    const allowed =
      url.pathname === "/dashboard" ||
      url.pathname.startsWith("/dashboard/") ||
      url.pathname === "/consultations" ||
      url.pathname.startsWith("/consultations/");

    if (!allowed) {
      return fallback;
    }

    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}
