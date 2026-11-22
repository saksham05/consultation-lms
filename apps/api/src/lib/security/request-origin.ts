import { NextRequest, NextResponse } from "next/server";

function forbidden() {
  return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
}

export function validateRequestOrigin(
  request: NextRequest,
): NextResponse | null {
  const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);

  const apiOrigin = process.env.API_PUBLIC_ORIGIN;

  if (!apiOrigin || allowedOrigins.length === 0) {
    console.error("API origin security is not configured");
    return NextResponse.json(
      { error: "Server configuration error" },
      { status: 500 },
    );
  }

  const trustedOrigins = new Set([apiOrigin, ...allowedOrigins]);

  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  const fetchSite = request.headers.get("sec-fetch-site");

  // Explicitly reject browser requests marked as cross-site.
  if (fetchSite === "cross-site") {
    return forbidden();
  }

  // Prefer the Origin header.
  if (origin) {
    return trustedOrigins.has(origin) ? null : forbidden();
  }

  // Some clients send Referer instead.
  if (referer) {
    try {
      const refererOrigin = new URL(referer).origin;

      return trustedOrigins.has(refererOrigin) ? null : forbidden();
    } catch {
      return forbidden();
    }
  }

  // Mutating requests must identify a trusted origin.
  return forbidden();
}
