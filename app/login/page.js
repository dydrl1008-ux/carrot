"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Login() {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const router = useRouter();

  async function submit(e) {
    e.preventDefault();
    const r = await fetch("/api/auth", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: pw }),
    });
    if (r.ok) router.push("/");
    else setErr("비밀번호가 틀렸어요");
  }

  return (
    <div className="wrap" style={{ maxWidth: 360, marginTop: 100 }}>
      <div className="card">
        <h1>당근 소식 관리</h1>
        <form onSubmit={submit}>
          <label>비밀번호</label>
          <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus />
          {err && <div className="msg err">{err}</div>}
          <button style={{ marginTop: 14, width: "100%" }}>로그인</button>
        </form>
      </div>
    </div>
  );
}
