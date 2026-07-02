"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

export default function Manage() {
  const [accounts, setAccounts] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [msg, setMsg] = useState(null);

  // 새 계정
  const [acctLabel, setAcctLabel] = useState("");
  // 새 프로필
  const [pAccount, setPAccount] = useState("");
  const [pName, setPName] = useState("");
  const [pLabel, setPLabel] = useState("");
  const [pId, setPId] = useState("");

  function load() {
    fetch("/api/accounts").then(r => r.json()).then(d => {
      setAccounts(d.accounts || []); setProfiles(d.profiles || []);
      if (d.accounts?.[0] && !pAccount) setPAccount(d.accounts[0].id);
    });
  }
  useEffect(() => { load(); }, []);

  async function addAccount() {
    if (!acctLabel.trim()) return setMsg({ err: "계정 이름을 입력하세요" });
    const r = await fetch("/api/accounts", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label: acctLabel }),
    });
    const d = await r.json();
    if (d.ok) { setMsg({ ok: `계정 추가 (포트 ${d.account.cdp_port})` }); setAcctLabel(""); load(); }
    else setMsg({ err: d.error });
  }

  async function addProfile() {
    const r = await fetch("/api/profiles", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ account_id: pAccount, daangn_name: pName, label: pLabel, daangn_profile_id: pId }),
    });
    const d = await r.json();
    if (d.ok) { setMsg({ ok: "프로필 추가됨" }); setPName(""); setPLabel(""); setPId(""); load(); }
    else setMsg({ err: d.error });
  }

  async function delProfile(id) {
    if (!confirm("프로필 삭제할까요? (예약된 소식도 같이 삭제됨)")) return;
    await fetch(`/api/profiles?id=${id}`, { method: "DELETE" }); load();
  }

  const countByAccount = (aid) => profiles.filter(p => p.account_id === aid).length;

  return (
    <div className="wrap">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h1>계정 / 프로필 관리</h1>
        <Link href="/"><button className="ghost">← 소식 등록으로</button></Link>
      </div>

      <div className="card">
        <h2>당근 계정</h2>
        <p className="msg">계정 1개당 비즈프로필 10개까지. 계정 추가하면 포트가 자동 배정돼요 (사무실 PC에서 그 포트로 크롬 로그인 필요).</p>
        <table>
          <thead><tr><th>이름</th><th>포트</th><th>프로필 수</th></tr></thead>
          <tbody>
            {accounts.map(a => (
              <tr key={a.id}><td>{a.label}</td><td>{a.cdp_port}</td><td>{countByAccount(a.id)} / 10</td></tr>
            ))}
          </tbody>
        </table>
        <div className="row" style={{ marginTop: 12 }}>
          <input placeholder="새 계정 이름 (예: 2번계정)" value={acctLabel} onChange={e => setAcctLabel(e.target.value)} />
          <button style={{ flex: "0 0 auto" }} onClick={addAccount}>계정 추가</button>
        </div>
      </div>

      <div className="card">
        <h2>비즈프로필</h2>
        <table>
          <thead><tr><th>별칭</th><th>당근 프로필명</th><th>프로필ID</th><th>계정</th><th></th></tr></thead>
          <tbody>
            {profiles.map(p => (
              <tr key={p.id}>
                <td>{p.label}</td><td>{p.daangn_name}</td><td>{p.daangn_profile_id}</td>
                <td>{accounts.find(a => a.id === p.account_id)?.label || "-"}</td>
                <td><button className="ghost" onClick={() => delProfile(p.id)}>삭제</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        <div style={{ marginTop: 12 }}>
          <label>계정</label>
          <select value={pAccount} onChange={e => setPAccount(e.target.value)}>
            {accounts.map(a => <option key={a.id} value={a.id}>{a.label} ({countByAccount(a.id)}/10)</option>)}
          </select>
          <div className="row" style={{ marginTop: 8 }}>
            <div><label>당근 프로필명 (정확히)</label>
              <input value={pName} onChange={e => setPName(e.target.value)} placeholder="유노애드" /></div>
            <div><label>별칭 (선택)</label>
              <input value={pLabel} onChange={e => setPLabel(e.target.value)} placeholder="OO치과" /></div>
            <div><label>프로필 ID (URL 숫자)</label>
              <input value={pId} onChange={e => setPId(e.target.value)} placeholder="3951623" /></div>
          </div>
          <p className="msg">프로필 ID = 당근 대시보드 URL 의 숫자. 예: business.daangn.com/profile/<b>3951623</b>/dashboard</p>
          <button style={{ marginTop: 8 }} onClick={addProfile}>프로필 추가</button>
        </div>
      </div>

      {msg && <div className={"card msg " + (msg.err ? "err" : "ok")}>{msg.err || msg.ok}</div>}
    </div>
  );
}
