import { useState } from "react";
import MobileNav from "../components/MobileNav";
import ParcelExplorer from "../components/ParcelExplorer";

const API = "http://localhost:4000/api";

export default function ExplorerPage() {
  const [parcelId, setParcelId] = useState("DEMO-1");
  const [parcel, setParcel] = useState(null);
  const [verification, setVerification] = useState(null);
  const [hashCheck, setHashCheck] = useState("");

  const load = async () => {
    const res = await fetch(`${API}/parcel/${parcelId}`);
    const data = await res.json();
    setParcel(data.ok ? data : null);

    // Fetch tamper-proof verification from on-chain data
    try {
      const vRes = await fetch(`${API}/parcel/${parcelId}/verify`);
      const vData = await vRes.json();
      setVerification(vData.ok ? vData : null);
    } catch {
      setVerification(null);
    }
  };

  const mismatchDemo = async () => {
    const encoder = new TextEncoder();
    const one = await crypto.subtle.digest("SHA-256", encoder.encode("original deed"));
    const two = await crypto.subtle.digest("SHA-256", encoder.encode("modified deed"));
    const h1 = Array.from(new Uint8Array(one)).map((v) => v.toString(16).padStart(2, "0")).join("");
    const h2 = Array.from(new Uint8Array(two)).map((v) => v.toString(16).padStart(2, "0")).join("");
    setHashCheck(h1 === h2 ? "Hash match" : "Hash mismatch demonstrates immutability");
  };

  return (
    <main className="container">
      <h1>Parcel Explorer</h1>
      <MobileNav />
      <div className="card form">
        <label>Parcel ID</label>
        <input value={parcelId} onChange={(e) => setParcelId(e.target.value)} />
        <button onClick={load}>Load Timeline</button>
        <button onClick={mismatchDemo}>Run Hash Mismatch Demo</button>
        {hashCheck && <p>{hashCheck}</p>}
      </div>
      <ParcelExplorer parcel={parcel} verification={verification} />
    </main>
  );
}
