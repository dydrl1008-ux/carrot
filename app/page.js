"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

const STATUS_KR = { pending:"대기", publishing:"발송중", published:"완료", failed:"실패", skipped:"건너뜀" };

export default function Dashboard() {
  const [profiles, setProfiles] = useState([]);
  const [profileId, setProfileId] = useState("");
  const [mode, setMode] = useState("single");
  const [posts, setPosts] = useState([]);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  // 단건
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [when, setWhen] = useState("");
  const [coupon, setCoupon] = useState("");
  const [images, setImages] = useState([]);

  // 여러건
  const [day, setDay] = useState("");
  const emptyRow = () => ({ time:"09:00", title:"", body:"", coupon:"", images:[] });
  const [rows, setRows] = useState([emptyRow()]);

  useEffect(() => {
    fetch("/api/profiles").then(r => r.json()).then(d => {
      setProfiles(d.profiles || []);
      if (d.profiles?.[0]) setProfileId(d.profiles[0].id);
    });
  }, []);
  useEffect(() => { if (profileId) loadPosts(); }, [profileId]);

  function loadPosts() {
    fetch(`/api/posts?profile_id=${profileId}`).then(r => r.json()).then(d => setPosts(d.posts || []));
  }

  async function upload(file) {
    const fd = new FormData(); fd.append("file", file);
    const r = await fetch("/api/upload", { method:"POST", body: fd });
    const d = await r.json();
    if (d.path) return d.path;
    setMsg({ err: d.error || "업로드 실패" }); return null;
  }

  async function submitSingle() {
    if (!title.trim()) return setMsg({ err:"제목은 필수예요" });
    if (!body.trim() || !when) return setMsg({ err:"본문과 시각은 필수예요" });
    setBusy(true); setMsg(null);
    const r = await fetch("/api/posts", {
      method:"POST", headers:{ "Content-Type":"application/json" },
      body: JSON.stringify({ posts: [{
        profile_id: profileId, scheduled_at: new Date(when).toISOString(),
        title, body, coupon, image_paths: images,
      }]}),
    });
    const d = await r.json(); setBusy(false);
    if (d.ok) { setMsg({ ok:"등록 완료" }); setTitle(""); setBody(""); setCoupon(""); setImages([]); setWhen(""); loadPosts(); }
    else setMsg({ err: d.error });
  }

  async function submitBulk() {
    if (!day) return setMsg({ err:"날짜를 선택하세요" });
    const valid = rows.filter(r => r.body.trim());
    if (valid.length === 0) return setMsg({ err:"본문 있는 줄이 없어요" });
    if (valid.some(r => !r.title.trim())) return setMsg({ err:"제목은 필수예요 (모든 줄)" });
    setBusy(true); setMsg(null);
    const r = await fetch("/api/posts", {
      method:"POST", headers:{ "Content-Type":"application/json" },
      body: JSON.stringify({ posts: valid.map(v => ({
        profile_id: profileId,
        scheduled_at: new Date(`${day}T${v.time}:00+09:00`).toISOString(),
        title: v.title, body: v.body, coupon: v.coupon, image_paths: v.images || [],
      }))}),
    });
    const d = await r.json(); setBusy(false);
    if (d.ok) { setMsg({ ok:`${d.count}건 등록 완료` }); setRows([emptyRow()]); loadPosts(); }
    else setMsg({ err: d.error });
  }

  async function del(id) {
    if (!confirm("삭제할까요?")) return;
    await fetch(`/api/posts?id=${id}`, { method:"DELETE" }); loadPosts();
  }

  function updateRow(i, k, v) { setRows(rows.map((r, idx) => idx===i ? { ...r, [k]:v } : r)); }
  async function addRowImage(i, file) {
    const p = await upload(file); if (!p) return;
    setRows(rows.map((r, idx) => idx===i ? { ...r, images:[...r.images, p] } : r));
  }

  return (
    <div className="wrap">
      <div className="row" style={{ justifyContent:"space-between", alignItems:"center" }}>
        <h1>당근 소식 관리</h1>
        <Link href="/manage"><button className="ghost">계정/프로필 관리</button></Link>
      </div>

      <div className="card">
        <label>비즈프로필</label>
        <select value={profileId} onChange={e => setProfileId(e.target.value)}>
          {profiles.map(p => <option key={p.id} value={p.id}>{p.label || p.daangn_name}</option>)}
        </select>

        <div className="tabs" style={{ marginTop:16 }}>
          <button className={mode==="single"?"active":""} onClick={() => setMode("single")}>한 건 등록</button>
          <button className={mode==="bulk"?"active":""} onClick={() => setMode("bulk")}>하루치 여러 건</button>
        </div>

        {mode === "single" ? (
          <div>
            <label>발송 시각</label>
            <input type="datetime-local" value={when} onChange={e => setWhen(e.target.value)} />
            <label>제목</label>
            <input value={title} onChange={e => setTitle(e.target.value)} placeholder="필수" />
            <label>본문</label>
            <textarea value={body} onChange={e => setBody(e.target.value)} />
            <label>쿠폰 이름 (선택 · 당근에 미리 만든 것)</label>
            <input value={coupon} onChange={e => setCoupon(e.target.value)} placeholder="예: 1,000원 할인" />
            <label>사진 (선택 · 최대 10장)</label>
            <input type="file" accept="image/*" multiple
              onChange={async e => { for (const f of Array.from(e.target.files)) { const p = await upload(f); if (p) setImages(prev => [...prev, p]); } }} />
            {images.length > 0 && <div className="msg">첨부됨: {images.length}장</div>}
            <button style={{ marginTop:14 }} disabled={busy} onClick={submitSingle}>등록</button>
          </div>
        ) : (
          <div>
            <label>날짜</label>
            <input type="date" value={day} onChange={e => setDay(e.target.value)} />
            <label style={{ marginTop:12 }}>소식 (하루 최대 5건)</label>
            {rows.map((r, i) => (
              <div key={i} className="card" style={{ padding:12, background:"#fafafa" }}>
                <div className="row">
                  <div style={{ flex:"0 0 90px" }}><label>시각</label>
                    <input type="time" value={r.time} onChange={e => updateRow(i,"time",e.target.value)} /></div>
                  <div><label>제목</label>
                    <input value={r.title} onChange={e => updateRow(i,"title",e.target.value)} placeholder="필수" /></div>
                </div>
                <label>본문</label>
                <input value={r.body} onChange={e => updateRow(i,"body",e.target.value)} placeholder="본문" />
                <div className="row">
                  <div><label>쿠폰 (선택)</label>
                    <input value={r.coupon} onChange={e => updateRow(i,"coupon",e.target.value)} placeholder="쿠폰 이름" /></div>
                  <div><label>사진 (선택)</label>
                    <input type="file" accept="image/*" multiple
                      onChange={async e => { for (const f of Array.from(e.target.files)) await addRowImage(i, f); }} />
                    {r.images.length > 0 && <span className="msg"> {r.images.length}장</span>}</div>
                </div>
              </div>
            ))}
            {rows.length < 5 &&
              <button className="ghost" onClick={() => setRows([...rows, emptyRow()])}>+ 줄 추가 ({rows.length}/5)</button>}
            <br/>
            <button style={{ marginTop:12 }} disabled={busy} onClick={submitBulk}>여러 건 등록</button>
          </div>
        )}
        {msg && <div className={"msg " + (msg.err ? "err":"ok")}>{msg.err || msg.ok}</div>}
      </div>

      <div className="card">
        <h2>예약 / 발송 현황 — {profiles.find(p => p.id===profileId)?.label || ""}</h2>
        <table>
          <thead><tr><th>시각</th><th>내용</th><th>쿠폰</th><th>상태</th><th></th></tr></thead>
          <tbody>
            {posts.map(p => (
              <tr key={p.id}>
                <td>{new Date(p.scheduled_at).toLocaleString("ko-KR",{month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"})}</td>
                <td>{p.title ? <b>{p.title}<br/></b> : null}{(p.body||"").slice(0,30)}
                  {p.image_paths?.length ? ` 📷${p.image_paths.length}` : ""}
                  {p.status==="failed" && p.error ? <div className="msg err">{p.error}</div> : null}</td>
                <td>{p.coupon || "-"}</td>
                <td><span className={"badge b-"+p.status}>{STATUS_KR[p.status]}</span></td>
                <td>{p.status==="pending" && <button className="ghost" onClick={() => del(p.id)}>삭제</button>}</td>
              </tr>
            ))}
            {posts.length === 0 && <tr><td colSpan={5} style={{color:"#999"}}>예약된 소식이 없어요</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
