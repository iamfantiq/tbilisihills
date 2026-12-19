import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// EN is served without a prefix (/properties); KA lives under /ka (/ka/properties).
// Un-prefixed requests are rewritten to the internal /en tree; explicit /en URLs
// redirect to their canonical un-prefixed form, keeping the query string.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/ka" || pathname.startsWith("/ka/")) {
    return NextResponse.next();
  }

  if (pathname === "/en" || pathname.startsWith("/en/")) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.replace(/^\/en/, "") || "/";
    return NextResponse.redirect(url, 308);
  }

  const url = request.nextUrl.clone();
  url.pathname = `/en${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ["/((?!api|_next|images|downloads|favicon.ico|.*\\..*).*)"],
};
