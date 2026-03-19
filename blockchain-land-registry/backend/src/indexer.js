const fs = require("fs");
const path = require("path");
const { ethers } = require("ethers");

function readDb(dbPath) {
  if (!fs.existsSync(dbPath)) {
    return { parcels: {} };
  }
  return JSON.parse(fs.readFileSync(dbPath, "utf-8"));
}

function writeDb(dbPath, data) {
  fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
}

function parseParcelId(rawId) {
  try {
    return ethers.decodeBytes32String(rawId);
  } catch {
    return rawId;
  }
}

function appendEvent(dbPath, parcelId, entry) {
  const db = readDb(dbPath);
  if (!db.parcels[parcelId]) {
    db.parcels[parcelId] = { history: [] };
  }
  db.parcels[parcelId].history.push(entry);
  writeDb(dbPath, db);
}

function startIndexer(registry) {
  const dbPath = path.join(__dirname, "..", "index-db.json");
  registry.on("ParcelRegistered", (parcelId, ownerDid, cid, attestorA, attestorB) => {
    const id = parseParcelId(parcelId);
    appendEvent(dbPath, id, { event: "ParcelRegistered", ownerDid, cid, attestorA, attestorB, at: Date.now() });
  });
  registry.on("ParcelTransferred", (parcelId, fromDid, toDid, cid) => {
    const id = parseParcelId(parcelId);
    appendEvent(dbPath, id, { event: "ParcelTransferred", fromDid, toDid, cid, at: Date.now() });
  });
  registry.on("AttestationAdded", (parcelId, attestor, cid, timestamp) => {
    const id = parseParcelId(parcelId);
    appendEvent(dbPath, id, { event: "AttestationAdded", attestor, cid, timestamp: Number(timestamp), at: Date.now() });
  });
  registry.on("DisputeFlagged", (parcelId, authority, reason, flagged) => {
    const id = parseParcelId(parcelId);
    appendEvent(dbPath, id, { event: "DisputeFlagged", authority, reason, flagged, at: Date.now() });
  });
  return {
    getParcelHistory(parcelId) {
      const db = readDb(dbPath);
      return db.parcels[parcelId]?.history || [];
    }
  };
}

module.exports = { startIndexer };
