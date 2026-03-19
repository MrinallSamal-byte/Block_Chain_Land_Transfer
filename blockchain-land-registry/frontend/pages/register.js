import { useState } from "react";
import MobileNav from "../components/MobileNav";
import ParcelForm from "../components/ParcelForm";

const API = "http://localhost:4000/api";

export default function RegisterPage() {
  const [status, setStatus] = useState("");
  const onSubmit = async (formData) => {
    const res = await fetch(`${API}/register`, { method: "POST", body: formData });
    const data = await res.json();
    setStatus(JSON.stringify(data));
  };

  return (
    <main className="container">
      <h1>Register Parcel</h1>
      <MobileNav />
      <ParcelForm onSubmit={onSubmit} />
      {status && <pre>{status}</pre>}
    </main>
  );
}
