import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  // Get the pathname
  const path = request.nextUrl.pathname;

  // Check if the path is a protected route
  const isProtectedRoute = path.startsWith("/dashboard");

  // Get the token from cookies
  const token = request.cookies.get("access_token");

  // If accessing a protected route without a token, redirect to login
  if (isProtectedRoute && !token) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", path);
    return NextResponse.redirect(loginUrl);
  }

  // If accessing login/signup with a token, redirect to dashboard
  if ((path === "/login" || path === "/signup") && token) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * 
     * Note: _rsc is a query parameter (e.g., ?_rsc=xxx), not part of the path,
     * so it's automatically excluded from path matching
     */
    "/((?!api|_next/static|_next/image|favicon.ico).*)",
  ],
};

