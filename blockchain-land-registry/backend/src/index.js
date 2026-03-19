const express = require("express");
const cors = require("cors");
const multer = require("multer");
const dotenv = require("dotenv");
const { ethers } = require("ethers");
const fs = require("fs");
const path = require("path");
const { getClients } = require("./deployClient");
const { startIndexer } = require("./indexer-pg");
const { registerRoute } = require("./routes/register");
const { transferRoute } = require("./routes/transfer");
const { attestationRoute } = require("./routes/attestation");
const authenticateJWT = require("./middleware/auth");
const apiLimiter = require("./middleware/rateLimit");
const { authRoute } = require("./routes/auth");

dotenv.config();

const app = express();

// Security: limit upload size and request body size
const upload = multer({ limits: { fileSize: 10 * 1024 * 1024 } });

// Security: disable X-Powered-By header
app.disable("x-powered-by");

const clients = getClients();
const didPath = path.join(__dirname, "..", "dids.json");
function loadDidDirectory() {
  try {
    return JSON.parse(fs.readFileSync(didPath, "utf-8"));
  } catch (error) {
    if (error.code === "ENOENT") {
      throw new Error(`DID directory file not found at ${didPath}`);
    }
    throw new Error(`Invalid JSON in DID directory at ${didPath}: ${error.message}`);
  }
}
const didDirectory = loadDidDirectory();
const indexer = startIndexer(clients.registry);

// Security: CORS with explicit origin in production
const corsOptions = {
  origin: process.env.CORS_ORIGIN || "*",
  methods: ["GET", "POST"],
  maxAge: 86400
};
app.use(cors(corsOptions));
app.use(express.json({ limit: "1mb" }));
app.use(apiLimiter);

// Security headers
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  if (_req.secure || _req.headers["x-forwarded-proto"] === "https") {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  next();
});

// Health check endpoint - verifies database connectivity
app.get("/api/health", async (_req, res) => {
  try {
    const db = require("./db");
    await db.raw("SELECT 1");
    res.json({ ok: true, timestamp: new Date().toISOString(), db: "connected" });
  } catch (error) {
    res.status(503).json({ ok: false, timestamp: new Date().toISOString(), db: "disconnected" });
  }
});

app.use("/api", authRoute(didDirectory));
app.use("/api", authenticateJWT, registerRoute({ ...clients, didDirectory }, upload));
app.use("/api", authenticateJWT, transferRoute({ ...clients, didDirectory }));
app.use("/api", authenticateJWT, attestationRoute({ ...clients, didDirectory }));

app.get("/api/parcel/:id", async (req, res) => {
  try {
    const raw = req.params.id;
    if (!raw || raw.length > 64) {
      return res.status(400).json({ ok: false, error: "Invalid parcel ID" });
    }
    const limit = Math.min(Number(req.query.limit) || 100, 1000);
    const offset = Math.max(Number(req.query.offset) || 0, 0);
    const parcelKey = ethers.encodeBytes32String(raw);
    const ownerDid = await clients.registry.currentOwner(parcelKey);
    const cid = await clients.registry.currentCid(parcelKey);
    const historyLength = Number(await clients.registry.historyLength(parcelKey));
    const history = await indexer.getParcelHistory(raw, { limit, offset });
    return res.json({ ok: true, parcelId: raw, ownerDid, cid, historyLength, history, pagination: { limit, offset } });
  } catch (error) {
    return res.status(404).json({ ok: false, error: "Parcel not found" });
  }
});

// Tamper-proof verification: cross-check off-chain DB against on-chain state
app.get("/api/parcel/:id/verify", async (req, res) => {
  try {
    const raw = req.params.id;
    if (!raw || raw.length > 64) {
      return res.status(400).json({ ok: false, error: "Invalid parcel ID" });
    }
    const parcelKey = ethers.encodeBytes32String(raw);
    const onChainLength = Number(await clients.registry.historyLength(parcelKey));
    const offChainCount = await indexer.getParcelEventCount(raw);
    const onChainCid = await clients.registry.currentCid(parcelKey);
    const onChainOwner = await clients.registry.currentOwner(parcelKey);
    const isDisputed = await clients.registry.isDisputed(parcelKey);
    const consistent = onChainLength === offChainCount;
    return res.json({
      ok: true,
      parcelId: raw,
      onChain: { historyLength: onChainLength, cid: onChainCid, owner: onChainOwner, disputed: isDisputed },
      offChain: { eventCount: offChainCount },
      consistent,
      verifiedAt: new Date().toISOString()
    });
  } catch (error) {
    return res.status(404).json({ ok: false, error: "Verification failed" });
  }
});

app.get("/api/kyc/:did", async (req, res) => {
  try {
    const did = req.params.did;
    if (!did || !did.startsWith("did:")) {
      return res.status(400).json({ ok: false, error: "Invalid DID format" });
    }
    const address = didDirectory[did] || null;
    const signer = process.env.ATTESTOR_KEY ? new ethers.Wallet(process.env.ATTESTOR_KEY, clients.provider) : clients.wallet;
    const message = `KYC:${did}:${address || "unknown"}`;
    const signature = await signer.signMessage(message);
    return res.json({ ok: true, did, address, message, signature });
  } catch (error) {
    return res.status(400).json({ ok: false, error: "KYC lookup failed" });
  }
});

// Global error handler - do not leak stack traces
app.use((err, _req, res, _next) => {
  console.error("Unhandled error:", err.message);
  res.status(500).json({ ok: false, error: "Internal server error" });
});

const port = Number(process.env.PORT || 4000);
if (require.main === module) {
  app.listen(port, () => {
    console.log(`Backend running on ${port}`);
  });
}

module.exports = app;
