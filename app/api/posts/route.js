export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabaseAdmin";

const LIMIT = 5;

// 목록
export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const profileId = searchParams.get("profile_id");
  let q = supabaseAdmin.from("posts")
    .select("id,profile_id,scheduled_at,title,body,coupon,image_paths,status,error,published_at")
    .order("scheduled_at", { ascending: false }).limit(100);
  if (profileId) q = q.eq("profile_id", profileId);
  const { data, error } = await q;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ posts: data });
}

// 등록 (단건 또는 여러건). body: { posts: [{profile_id, scheduled_at, title, body, coupon, image_paths}] }
export async function POST(req) {
  const { posts } = await req.json();
  if (!Array.isArray(posts) || posts.length === 0)
    return NextResponse.json({ error: "등록할 소식이 없어요" }, { status: 400 });

  // 프로필+날짜별 하루 5건 체크
  for (const p of posts) {
    if (!p.body?.trim()) return NextResponse.json({ error: "본문이 비어있어요" }, { status: 400 });
    const day = new Date(new Date(p.scheduled_at).getTime() + 9 * 3600e3)
      .toISOString().slice(0, 10);
    const start = new Date(new Date(day + "T00:00:00+09:00")).toISOString();
    const end = new Date(new Date(day + "T00:00:00+09:00").getTime() + 86400e3).toISOString();
    const { data: same } = await supabaseAdmin.from("posts")
      .select("id,status").eq("profile_id", p.profile_id)
      .gte("scheduled_at", start).lt("scheduled_at", end);
    const used = (same || []).filter(r => ["pending","publishing","published"].includes(r.status)).length;
    const adding = posts.filter(x => x.profile_id === p.profile_id &&
      x.scheduled_at.slice(0,10) === p.scheduled_at.slice(0,10)).length;
    if (used + adding > LIMIT)
      return NextResponse.json({ error: `하루 ${LIMIT}건 초과 (이미 ${used}건)` }, { status: 400 });
  }

  const rows = posts.map(p => ({
    profile_id: p.profile_id, scheduled_at: p.scheduled_at,
    title: p.title || null, body: p.body,
    coupon: p.coupon || null, image_paths: p.image_paths || [],
    status: "pending",
  }));
  const { error } = await supabaseAdmin.from("posts").insert(rows);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, count: rows.length });
}

// 삭제
export async function DELETE(req) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  const { error } = await supabaseAdmin.from("posts").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
