"use client";
import { useEffect, useState } from "react";

const STATUS_KR = { pending:"대기", publishing:"발송중", published:"완료", failed:"실패", skipped:"건너뜀" };

export default function Dashboard() {
  const [profiles, setProfiles] = useState([]);
  const [profileId, setProfileId] = useState("");
  const [mode, setMode] = useState("single"); // single | bulk
  const [posts, setPosts] = useState([]);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  // 단건
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [when, setWhen] = useState("");
  const [coupon, setCoupon] = useState("");
  const [images, setImages] = useState([]); // 업로드된 경로

  // 여러건 (하루치)
  const [day, setDay] = useState("");
  const [rows, setRows] = useState([{ time:"09:00", title:"", body:"", coupon:"" }]);

  useEffect(() => {
    fetch("/api/profiles").then(r => r.json()).then(d => {
      setProfiles(d.profiles || []);
      if (d.profiles?.[0]) setProfileId(d.profiles[0].id);
    });
  }, []);

  useEffect(() => { if (profileId) loadPosts(); }, [profileId]);

  function loadPosts() {
    fetch(`/api/posts?profile_id=${profileId}`).then(r => r.json())
      .then(d => setPosts(d.posts || []));
  }

  async function uploadImage(file) {
    const fd = new FormData(); fd.append("file", file);
    const r = await fetch("/api/upload", { method:"POST", body: fd });
    const d = await r.json();
    if (d.path) setImages(prev => [...prev, d.path]);
    else setMsg({ err: d.error || "업로드 실패" });
  }

  function toISO(dateStr, timeStr) {
    // KST 로컬시각 → ISO
    return new Date(`${dateStr}T${timeStr}:00+09:00`).toISOString();
  }

  async function submitSingle() {
    if (!body.trim() || !when) return setMsg({ err:"본문과 시각은 필수예요" });
    setBusy(true); setMsg(null);
    const scheduled = new Date(when).toISOString();
    const r = await fetch("/api/posts", {
      method:"POST", headers:{ "Content-Type":"application/json" },
      body: JSON.stringify({ posts: [{
        profile_id: profileId, scheduled_at: scheduled,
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
    setBusy(true); setMsg(null);
    const r = await fetch("/api/posts", {
      method:"POST", headers:{ "Content-Type":"application/json" },
      body: JSON.stringify({ posts: valid.map(v => ({
        profile_id: profileId, scheduled_at: toISO(day, v.time),
        title: v.title, body: v.body, coupon: v.coupon, image_paths: [],
      }))}),
    });
    const d = await r.json(); setBusy(false);
    if (d.ok) { setMsg({ ok:`${d.count}건 등록 완료` });
      setRows([{ time:"09:00", title:"", body:"", coupon:"" }]); loadPosts(); }
    else setMsg({ err: d.error });
  }

  async function del(id) {
    if (!confirm("삭제할까요?")) return;
    await fetch(`/api/posts?id=${id}`, { method:"DELETE" }); loadPosts();
  }

  function updateRow(i, k, v) {
    setRows(rows.map((r, idx) => idx === i ? { ...r, [k]: v } : r));
  }

  return (
    <div className="wrap">
      <h1>당근 소식 관리</h1>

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
            <label>제목 (선택)</label>
            <input value={title} onChange={e => setTitle(e.target.value)} placeholder="비우면 제목 없음" />
            <label>본문</label>
            <textarea value={body} onChange={e => setBody(e.target.value)} />
            <label>쿠폰 이름 (선택 · 당근에 미리 만든 것)</label>
            <input value={coupon} onChange={e => setCoupon(e.target.value)} placeholder="예: 1,000원 할인" />
            <label>사진 (선택 · 최대 10장)</label>
            <input type="file" accept="image/*" multiple
              onChange={e => Array.from(e.target.files).forEach(uploadImage)} />
            {images.length > 0 && <div className="msg">첨부됨: {images.length}장</div>}
            <button style={{ marginTop:14 }} disabled={busy} onClick={submitSingle}>등록</button>
          </div>
        ) : (
          <div>
            <label>날짜</label>
            <input type="date" value={day} onChange={e => setDay(e.target.value)} />
            <label style={{ marginTop:12 }}>소식 (시각 / 제목 / 본문 / 쿠폰) · 하루 최대 5</label>
            {rows.map((r, i) => (
              <div className="bulkrow" key={i}>
                <input className="time" type="time" value={r.time} onChange={e => updateRow(i,"time",e.target.value)} />
                <input placeholder="제목(선택)" value={r.title} onChange={e => updateRow(i,"title",e.target.value)} />
                <input placeholder="본문" value={r.body} onChange={e => updateRow(i,"body",e.target.value)} />
                <input placeholder="쿠폰(선택)" value={r.coupon} onChange={e => updateRow(i,"coupon",e.target.value)} />
              </div>
            ))}
            {rows.length < 5 &&
              <button className="ghost" onClick={() => setRows([...rows, { time:"12:00", title:"", body:"", coupon:"" }])}>+ 줄 추가</button>}
            <br/>
            <button style={{ marginTop:12 }} disabled={busy} onClick={submitBulk}>여러 건 등록</button>
          </div>
        )}
        {msg && <div className={"msg " + (msg.err ? "err":"ok")}>{msg.err || msg.ok}</div>}
      </div>

      <div className="card">
        <h2>예약 / 발송 현황</h2>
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
