const crypto = require("crypto");

async function uploadBuffer(buffer) {
  if (process.env.IPFS_API) {
    try {
      const response = await fetch(process.env.IPFS_API, {
        method: "POST",
        headers: { "content-type": "application/octet-stream" },
        body: buffer
      });
      if (response.ok) {
        const data = await response.json();
        if (data.cid) {
          return data.cid;
        }
      }
    } catch (_) {
      // Network error – fall through to fake CID
    }
  }
  const sha = crypto.createHash("sha256").update(buffer).digest("hex");
  return `fakeipfs-${sha}`;
}

module.exports = { uploadBuffer };
