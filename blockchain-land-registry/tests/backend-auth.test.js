process.env.JWT_SECRET = "test-secret";

const request = require('supertest');
const { expect } = require('chai');
const mock = require('mock-require');
const { ethers } = require('ethers');
const path = require('path');

// Mock deployClient
mock(path.join(__dirname, '../backend/src/deployClient.js'), {
    getClients: () => ({
        deployments: {},
        provider: {},
        registry: {
            registerParcel: async () => ({ wait: async () => { } }),
            currentOwner: async () => "did:terra:alice",
            currentCid: async () => "QmCID",
            historyLength: async () => 1n
        },
        transfer: {},
        attestation: {},
        dispute: {},
        wallet: {}
    })
});

// Mock indexer
mock(path.join(__dirname, '../backend/src/indexer-pg.js'), {
    startIndexer: () => ({
        getParcelHistory: () => [],
        getParcelEventCount: () => 0,
        flushEvents: async () => {}
    })
});

const app = require('../backend/src/index.js');

describe('Backend Auth', function () {
    let token;
    const aliceDid = "did:terra:alice";
    // Hardhat Account #4 Private Key (Address: 0x15d34...)
    const alicePk = "0x47e179ec197488593b187f80a00eb0da91f1b9d0b13f8733639f19c30a34926a";
    const aliceWallet = new ethers.Wallet(alicePk);

    it("should verify alice wallet address matches dids.json", async function () {
        expect(aliceWallet.address).to.equal("0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65");
    });

    it("should login and return JWT", async function () {
        const message = `Login to TerraChain: ${Date.now()}`;
        const signature = await aliceWallet.signMessage(message);

        const res = await request(app)
            .post('/api/auth/login')
            .send({ did: aliceDid, signature, message });

        expect(res.status).to.equal(200);
        expect(res.body.ok).to.be.true;
        expect(res.body.token).to.exist;
        token = res.body.token;
    });

    it("should fail login with invalid signature", async function () {
        const message = "Fake message";
        const signature = await aliceWallet.signMessage("Real message");

        const res = await request(app)
            .post('/api/auth/login')
            .send({ did: aliceDid, signature, message });

        expect(res.status).to.equal(401);
    });

    it("should protect /api/register without token", async function () {
        const res = await request(app)
            .post('/api/register')
            .send({});

        expect(res.status).to.equal(403);
    });

    it("should allow /api/register with valid token", async function () {
        const res = await request(app)
            .post('/api/register')
            .set('Authorization', `Bearer ${token}`)
            .send({});

        // If auth passed, it enters route handler which checks body.
        // Expected: 400 (Invalid parcel ID etc)
        expect(res.status).to.equal(400);
        expect(res.body.error).to.include("Invalid parcel ID");
    });
});
