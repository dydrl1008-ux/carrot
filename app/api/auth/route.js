export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";

export async function POST(req) {
  const { password } = await req.json();
  if (password && password === process.env.DASHBOARD_PASSWORD) {
    const res = NextResponse.json({ ok: true });
    res.cookies.set("dg_auth", "ok", {
      httpOnly: true, sameSite: "lax", path: "/",
      maxAge: 60 * 60 * 24 * 30, // 30일
    });
    return res;
  }
  return NextResponse.json({ ok: false, error: "비밀번호가 틀렸어요" }, { status: 401 });
}
