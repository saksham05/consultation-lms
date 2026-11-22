export function getSafeRedirectPath(value: string | null | undefined): string {
  if (!value) return "/dashboard";

  if (
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    /[\u0000-\u001f\u007f]/.test(value)
  ) {
    return "/dashboard";
  }

  try {
    const parsed = new URL(value, "http://localhost");

    if (parsed.origin !== "http://localhost") {
      return "/dashboard";
    }

    const path = parsed.pathname;

    if (
      path === "/dashboard" ||
      path.startsWith("/dashboard/") ||
      path === "/consultations" ||
      path.startsWith("/consultations/")
    ) {
      return path + parsed.search + parsed.hash;
    }
  } catch {
    return "/dashboard";
  }

  return "/dashboard";
}
