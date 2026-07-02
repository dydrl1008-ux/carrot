import { createClient } from "@supabase/supabase-js";

// 서버용 (비밀키) — API 라우트에서만 사용
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY,
  { auth: { persistSession: false } }
);
