import { NextResponse } from "next/server";

export function middleware(req) {
  const { pathname } = req.nextUrl;
  // 로그인 페이지, 인증 API, 정적파일은 통과
  if (pathname.startsWith("/login") || pathname.startsWith("/api/auth") ||
      pathname.startsWith("/_next") || pathname.includes(".")) {
    return NextResponse.next();
  }
  const authed = req.cookies.get("dg_auth")?.value === "ok";
  if (!authed) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
