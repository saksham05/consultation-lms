import { NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);

  // Always overwrite any value supplied by the browser.
  requestHeaders.set(
    "x-student-request-path",
    request.nextUrl.pathname + request.nextUrl.search,
  );

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
}

export const config = {
  matcher: ["/dashboard/:path*", "/consultations/:path*"],
};
