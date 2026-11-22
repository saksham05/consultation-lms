import { NextRequest, NextResponse } from "next/server";

export function validateRequestOrigin(
  request: NextRequest,
): NextResponse | null {
  const origin = request.headers.get("origin");

  // Command-line clients such as PowerShell may omit Origin.
  // Browser cross-origin requests normally include it.
  if (!origin) {
    return null;
  }

  const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);

  // The API's own origin is always permitted.
  const apiOrigin = new URL(request.url).origin;

  const trustedOrigins = new Set([apiOrigin, ...allowedOrigins]);

  if (!trustedOrigins.has(origin)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }

  return null;
}
