import { useState } from "react";
import MobileNav from "../components/MobileNav";

const API = "http://localhost:4000/api";

export default function TransferPage() {
  const [parcelId, setParcelId] = useState("");
  const [sellerDid, setSellerDid] = useState("");
  const [buyerDid, setBuyerDid] = useState("");
  const [status, setStatus] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    const payload = { parcelId, sellerDid, buyerDid, cid: `fakeipfs-transfer-${parcelId}` };
    const res = await fetch(`${API}/transfer`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    setStatus(JSON.stringify(data));
  };

  return (
    <main className="container">
      <h1>Transfer Parcel</h1>
      <MobileNav />
      <form className="card form" onSubmit={submit}>
        <label>Parcel ID</label>
        <input value={parcelId} onChange={(e) => setParcelId(e.target.value)} required />
        <label>Seller DID</label>
        <input value={sellerDid} onChange={(e) => setSellerDid(e.target.value)} required />
        <label>Buyer DID</label>
        <input value={buyerDid} onChange={(e) => setBuyerDid(e.target.value)} required />
        <button type="submit">Run Transfer</button>
      </form>
      {status && <pre>{status}</pre>}
    </main>
  );
}
