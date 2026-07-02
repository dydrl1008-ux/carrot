export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabaseAdmin";

// 계정 목록 (+ 프로필 개수)
export async function GET() {
  const { data: accounts, error } = await supabaseAdmin
    .from("accounts").select("id,label,cdp_port").order("cdp_port");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const { data: profiles } = await supabaseAdmin
    .from("profiles").select("id,daangn_name,label,daangn_profile_id,account_id");
  return NextResponse.json({ accounts, profiles: profiles || [] });
}

// 계정 추가 { label, cdp_port }
export async function POST(req) {
  const b = await req.json();
  if (!b.label) return NextResponse.json({ error: "계정 이름 필요" }, { status: 400 });
  // 포트 자동 할당 (기존 최대 +1, 없으면 9222)
  const { data: ex } = await supabaseAdmin.from("accounts").select("cdp_port");
  const port = b.cdp_port || (ex?.length ? Math.max(...ex.map(a => a.cdp_port)) + 1 : 9222);
  const { data, error } = await supabaseAdmin.from("accounts")
    .insert({ label: b.label, cdp_port: port }).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, account: data });
}
