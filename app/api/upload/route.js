export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabaseAdmin";

// 이미지 업로드 → post-images 버킷 → 경로 반환
export async function POST(req) {
  const form = await req.formData();
  const file = form.get("file");
  if (!file) return NextResponse.json({ error: "파일 없음" }, { status: 400 });
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
  const path = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const buf = Buffer.from(await file.arrayBuffer());
  const { error } = await supabaseAdmin.storage.from("post-images")
    .upload(path, buf, { contentType: file.type || "image/jpeg" });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ path });
}
