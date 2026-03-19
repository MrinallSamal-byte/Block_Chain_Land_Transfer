const express = require('express');
const jwt = require('jsonwebtoken');
const { ethers } = require('ethers');

const secretKey = process.env.JWT_SECRET || 'your-secret-key';

const authRoute = (didDirectory) => {
    const router = express.Router();
    router.post('/auth/login', async (req, res) => {
        try {
            const { did, signature, message } = req.body;
            if (!did || !signature || !message) {
                return res.status(400).json({ ok: false, error: "Missing required fields" });
            }

            // Verify signature – ethers.verifyMessage throws on invalid input
            let recoveredAddress;
            try {
                recoveredAddress = ethers.verifyMessage(message, signature);
            } catch (_) {
                return res.status(401).json({ ok: false, error: "Invalid signature" });
            }

            // In production, check if DID matches recoveredAddress or use DID registry.
            // For MVP, look up DID in didDirectory
            const expectedAddress = didDirectory[did];
            if (expectedAddress && expectedAddress.toLowerCase() === recoveredAddress.toLowerCase()) {
                const token = jwt.sign({ did }, secretKey, { expiresIn: '24h' });
                return res.json({ ok: true, token });
            }

            return res.status(401).json({ ok: false, error: "Unauthorized" });

        } catch (error) {
            console.error("Auth error:", error);
            return res.status(500).json({ ok: false, error: "Internal server error" });
        }
    });
    return router;
};

module.exports = { authRoute };
