export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabaseAdmin";

export async function GET() {
  const { data, error } = await supabaseAdmin
    .from("profiles").select("id,daangn_name,label,daangn_profile_id,account_id")
    .order("daangn_name");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ profiles: data });
}

// 프로필 추가 { account_id, daangn_name, label, daangn_profile_id }
export async function POST(req) {
  const b = await req.json();
  if (!b.account_id || !b.daangn_name || !b.daangn_profile_id)
    return NextResponse.json({ error: "계정/프로필명/프로필ID 필요" }, { status: 400 });
  // 계정당 10개 제한
  const { data: ex } = await supabaseAdmin.from("profiles")
    .select("id").eq("account_id", b.account_id);
  if ((ex?.length || 0) >= 10)
    return NextResponse.json({ error: "이 계정은 이미 프로필 10개 (당근 제한)" }, { status: 400 });
  const { error } = await supabaseAdmin.from("profiles").insert({
    account_id: b.account_id, daangn_name: b.daangn_name,
    label: b.label || b.daangn_name, daangn_profile_id: String(b.daangn_profile_id),
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  const { error } = await supabaseAdmin.from("profiles").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
