import { NextResponse, type NextRequest } from "next/server";

// Gate the dashboard. This only checks that a session cookie exists, which gives signed-out
// visitors an instant redirect instead of a flash of the app. The API validates the token on
// every request, and an expired or revoked token sends the user back here from the client.
export function middleware(request: NextRequest) {
  if (request.cookies.get("session_token")?.value) return NextResponse.next();
  const url = request.nextUrl.clone();
  const next = request.nextUrl.pathname + request.nextUrl.search;
  url.pathname = "/login";
  url.search = `?next=${encodeURIComponent(next)}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
