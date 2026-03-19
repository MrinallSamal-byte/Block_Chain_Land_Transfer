const express = require("express");
const { ethers } = require("ethers");

function attestationRoute(ctx) {
  const router = express.Router();
  router.post("/attest", async (req, res) => {
    try {
      const { parcelId, cid } = req.body;
      if (!parcelId || typeof parcelId !== "string" || parcelId.length > 64) {
        return res.status(400).json({ ok: false, error: "Invalid parcel ID" });
      }
      if (!cid || typeof cid !== "string") {
        return res.status(400).json({ ok: false, error: "CID is required" });
      }
      const parcelKey = ethers.encodeBytes32String(parcelId);
      const tx = await ctx.attestation.addAttestation(parcelKey, cid);
      await tx.wait();
      return res.json({ ok: true, txHash: tx.hash, parcelId, cid });
    } catch (error) {
      return res.status(400).json({ ok: false, error: "Attestation failed" });
    }
  });
  return router;
}

module.exports = { attestationRoute };
