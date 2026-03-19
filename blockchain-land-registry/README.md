# TerraChain — LandLedger

**Slogan:** *Transparent titles. Tamper-proof history. Transfers in days.*

## 1. Problem Statement
Land ownership systems in many jurisdictions suffer from a set of interrelated problems that create vast economic inefficiency and social injustice:
* **Lack of transparency:** Records are fragmented and provenance is difficult to verify.
* **Double-spending / multiple sales:** The same parcel can be fraudulently sold multiple times.
* **Record tampering & forgery:** Centralized databases or paper records are vulnerable to corruption.

TerraChain solves this by applying decentralized ledger technology to create a verifiable, immutable, and live record of land titles and transaction history.

## 2. The Solution
Unlike traditional digitization systems, TerraChain does not just store land records digitally — it cryptographically guarantees their integrity.
* **Decentralized, immutable ledger:** Every registered parcel has an on-chain anchor.
* **Live status updates:** Accessible in real time via a public explorer.
* **Tamper-proof history:** Document digests (SHA-256 hashes) and signed attestation records are persisted on-chain.
* **Permissioned governance layer:** Multi-signature approval from authorized roles prevents single-point corruption.

## 3. Technical Architecture
The system consists of cooperating smart contracts with strict role-based access control, pausable emergency controls, and reentrancy protection:
* **TitleRegistry:** Core registry, source of truth for parcel existence and ownership.
* **Transfer:** Implements the initiate → approve → finalize transfer lifecycle.
* **Attestation:** Dedicated contract for managing the full lifecycle of attestation credentials.
* **Dispute:** Tracks arbitration workflows independently of the registry.

## 4. Prerequisites
- Node.js 18+
- npm 9+
- Docker

## 5. Setup & Local Development
1. Install dependencies:
   - `npm install` (Root)
   - `npm --prefix backend install`
   - `npm --prefix frontend install`
   - Ensure Docker is running.
2. Setup Database:
   - `docker-compose up -d postgres`
   - `cd backend && npx knex migrate:latest`
3. Copy env templates:
   - `cp .env.example .env`
   - `cp backend/.env.example backend/.env`
4. Run Locally:
   - Start local chain: `npm run hh:node`
   - Deploy contracts (new terminal): `npm run deploy`
   - Start backend (new terminal): `npm run backend`
   - Start frontend (new terminal): `npm run frontend`
   - Open `http://localhost:3000`

## 6. Demonstration Flows
1. **Register** a parcel from the Register page with parcel ID and owner DID (Requires two distinct authorized attestors).
2. **Transfer** ownership from the Transfer page using seller and buyer DIDs.
3. **Explore** timeline events via the Explorer and run hash mismatch demos.

## 7. Tamper-Proof Verification & Scalability
- **On-Chain / Off-Chain Consistency Check:** Provides an endpoint to cross-check off-chain event count against on-chain `historyLength`.
- **Database Indexes & Batch Indexing:** PostgreSQL configured for efficient high-concurrency workloads.
- **Gas Optimized:** Core contracts utilize packed structs and minimal storage writes to reduce transaction gas costs.
