const express = require("express");
const { ethers } = require("ethers");
const { uploadBuffer } = require("../ipfs");

function registerRoute(ctx, upload) {
  const router = express.Router();
  router.post("/register", upload.single("deed"), async (req, res) => {
    try {
      const { parcelId, ownerDid, cid } = req.body;
      if (!parcelId || typeof parcelId !== "string" || parcelId.length > 64) {
        return res.status(400).json({ ok: false, error: "Invalid parcel ID" });
      }
      if (!ownerDid || typeof ownerDid !== "string" || !ownerDid.startsWith("did:")) {
        return res.status(400).json({ ok: false, error: "Invalid owner DID" });
      }
      const parcelKey = ethers.encodeBytes32String(parcelId);
      const finalCid = req.file ? await uploadBuffer(req.file.buffer) : cid;
      if (!finalCid) {
        return res.status(400).json({ ok: false, error: "CID required (provide file or cid)" });
      }
      // Allow callers to specify attestors; fall back to first two in directory
      const allAttestors = Object.values(ctx.didDirectory);
      const attestorA = req.body.attestorA || allAttestors[0];
      const attestorB = req.body.attestorB || allAttestors[1];
      if (!attestorA || !attestorB) {
        return res.status(500).json({ ok: false, error: "Insufficient attestors configured" });
      }
      if (attestorA === attestorB) {
        return res.status(400).json({ ok: false, error: "Attestors must be distinct" });
      }
      const tx = await ctx.registry.registerParcel(parcelKey, ownerDid, finalCid, attestorA, attestorB);
      await tx.wait();
      return res.json({ ok: true, txHash: tx.hash, cid: finalCid, parcelId });
    } catch (error) {
      return res.status(400).json({ ok: false, error: "Registration failed" });
    }
  });
  return router;
}

module.exports = { registerRoute };
