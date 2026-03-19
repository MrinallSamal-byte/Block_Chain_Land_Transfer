import { useState } from "react";
import Link from "next/link";
import MobileNav from "../components/MobileNav";

const API = "http://localhost:4000/api";

export default function Home() {
  const [result, setResult] = useState("");

  const registerDemo = async () => {
    const payload = { parcelId: "DEMO-1", ownerDid: "did:terra:alice", cid: "fakeipfs-demo" };
    const res = await fetch(`${API}/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    setResult(JSON.stringify(data));
  };

  return (
    <main className="container">
      <h1>TerraChain / LandLedger</h1>
      <MobileNav />
      <div className="card">
        <button onClick={registerDemo}>Register Demo Parcel</button>
        <Link className="btn" href="/explorer">Open Explorer</Link>
      </div>
      {result && <pre>{result}</pre>}
    </main>
  );
}
