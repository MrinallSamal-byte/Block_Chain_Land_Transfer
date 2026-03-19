const express = require("express");
const { ethers } = require("ethers");

function transferRoute(ctx) {
  const router = express.Router();
  router.post("/transfer", async (req, res) => {
    try {
      const { parcelId, sellerDid, buyerDid, cid } = req.body;
      if (!parcelId || typeof parcelId !== "string" || parcelId.length > 64) {
        return res.status(400).json({ ok: false, error: "Invalid parcel ID" });
      }
      if (!sellerDid || !sellerDid.startsWith("did:")) {
        return res.status(400).json({ ok: false, error: "Invalid seller DID" });
      }
      if (!buyerDid || !buyerDid.startsWith("did:")) {
        return res.status(400).json({ ok: false, error: "Invalid buyer DID" });
      }
      if (sellerDid === buyerDid) {
        return res.status(400).json({ ok: false, error: "Seller and buyer must differ" });
      }
      if (!cid || typeof cid !== "string") {
        return res.status(400).json({ ok: false, error: "CID is required" });
      }
      const parcelKey = ethers.encodeBytes32String(parcelId);
      await (await ctx.transfer.initiateTransfer(parcelKey, buyerDid, cid)).wait();
      await (await ctx.transfer.approveTransfer(parcelKey, sellerDid)).wait();
      await (await ctx.transfer.approveTransfer(parcelKey, buyerDid)).wait();
      const tx = await ctx.transfer.finalizeTransfer(parcelKey);
      await tx.wait();
      return res.json({ ok: true, txHash: tx.hash, parcelId, buyerDid });
    } catch (error) {
      return res.status(400).json({ ok: false, error: "Transfer failed" });
    }
  });
  return router;
}

module.exports = { transferRoute };
