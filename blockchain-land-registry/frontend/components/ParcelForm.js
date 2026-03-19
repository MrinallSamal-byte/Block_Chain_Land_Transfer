import { useState } from "react";

export default function ParcelForm({ onSubmit }) {
  const [parcelId, setParcelId] = useState("");
  const [ownerDid, setOwnerDid] = useState("");
  const [file, setFile] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append("parcelId", parcelId);
    formData.append("ownerDid", ownerDid);
    if (file) {
      formData.append("deed", file);
    }
    await onSubmit(formData);
  };

  return (
    <form className="card form" onSubmit={submit}>
      <label>Parcel ID</label>
      <input value={parcelId} onChange={(e) => setParcelId(e.target.value)} required />
      <label>Owner DID</label>
      <input value={ownerDid} onChange={(e) => setOwnerDid(e.target.value)} required />
      <label>Deed File</label>
      <input type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} />
      <button type="submit">Register Parcel</button>
    </form>
  );
}
