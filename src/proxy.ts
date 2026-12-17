import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/auth/session";

// Auth gate, run before every page and API route (see config.matcher).
// It only checks the signed session token, without touching the database.
// API routes check the user again in the database (src/lib/api.ts).

const PUBLIC_API = new Set(["/api/auth/login", "/api/auth/signup"]);
const AUTH_PAGES = new Set(["/login", "/signup"]);
const ONBOARDING = "/onboarding";
const HOME = "/learn";

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const session = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);

  if (pathname.startsWith("/api/")) {
    if (PUBLIC_API.has(pathname) || session) return NextResponse.next();
    return NextResponse.json({ error: "Please log in" }, { status: 401 });
  }

  if (AUTH_PAGES.has(pathname)) {
    if (!session) return NextResponse.next();
    return redirect(request, session.onboarded ? HOME : ONBOARDING);
  }

  if (!session) {
    const login = new URL("/login", request.url);
    if (pathname !== "/") login.searchParams.set("next", pathname + search);
    return NextResponse.redirect(login);
  }

  if (!session.onboarded && pathname !== ONBOARDING) return redirect(request, ONBOARDING);
  if (session.onboarded && (pathname === ONBOARDING || pathname === "/")) return redirect(request, HOME);

  return NextResponse.next();
}

function redirect(request: NextRequest, path: string) {
  return NextResponse.redirect(new URL(path, request.url));
}

export const config = {
  // Everything except Next.js internals and files with an extension (icons, images).
  matcher: ["/((?!_next/static|_next/image|.*\\.[a-zA-Z0-9]+$).*)"],
};
