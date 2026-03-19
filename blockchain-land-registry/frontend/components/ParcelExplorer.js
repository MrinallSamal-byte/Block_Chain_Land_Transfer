export default function ParcelExplorer({ parcel, verification }) {
  if (!parcel) {
    return null;
  }

  return (
    <div className="card">
      <h3>{parcel.parcelId}</h3>
      <p>Owner: {parcel.ownerDid}</p>
      <p>CID: {parcel.cid}</p>
      <p>History: {parcel.historyLength}</p>
      {verification && (
        <div style={{ marginTop: "0.5rem", padding: "0.5rem", border: "1px solid", borderColor: verification.consistent ? "#22c55e" : "#ef4444", borderRadius: "0.5rem" }}>
          <strong>On-Chain Verification:</strong>{" "}
          {verification.consistent ? "✅ Consistent" : "⚠️ Mismatch detected"}
          <p style={{ fontSize: "0.85rem", margin: "0.25rem 0 0 0" }}>
            On-chain events: {verification.onChain.historyLength} | Off-chain events: {verification.offChain.eventCount}
          </p>
          <p style={{ fontSize: "0.75rem", color: "#888", margin: "0.25rem 0 0 0" }}>
            Verified at: {verification.verifiedAt}
          </p>
        </div>
      )}
      <ul>
        {(parcel.history || []).map((item, idx) => (
          <li key={`${item.event}-${idx}`}>{item.event} {item.cid || item.reason || ""}</li>
        ))}
      </ul>
    </div>
  );
}
