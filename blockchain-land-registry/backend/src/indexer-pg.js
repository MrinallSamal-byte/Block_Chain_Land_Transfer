const { ethers } = require("ethers");
const db = require("./db");

const BATCH_SIZE = Number(process.env.INDEXER_BATCH_SIZE) || 50;
const FLUSH_INTERVAL_MS = Number(process.env.INDEXER_FLUSH_MS) || 500;
const MAX_RETRIES = 3;

function parseParcelId(rawId) {
    try {
        return ethers.decodeBytes32String(rawId);
    } catch {
        return rawId;
    }
}

let eventBuffer = [];
let flushTimer = null;
let flushing = false;

async function flushEvents() {
    if (flushing || eventBuffer.length === 0) return;
    flushing = true;
    const batch = eventBuffer.splice(0, eventBuffer.length);
    let retries = 0;
    while (retries < MAX_RETRIES) {
        try {
            await db('events').insert(batch);
            break;
        } catch (err) {
            retries++;
            if (retries >= MAX_RETRIES) {
                console.error(`Failed to batch-insert ${batch.length} events after ${MAX_RETRIES} retries:`, err);
                // Re-queue events so they are not lost
                eventBuffer.push(...batch);
            } else {
                // Exponential backoff before retry
                await new Promise(resolve => setTimeout(resolve, 100 * Math.pow(2, retries - 1)));
            }
        }
    }
    flushing = false;
}

function scheduleFlush() {
    if (flushTimer) return;
    flushTimer = setTimeout(async () => {
        flushTimer = null;
        await flushEvents();
    }, FLUSH_INTERVAL_MS);
}

async function appendEvent(parcelId, eventType, data) {
    eventBuffer.push({
        parcel_id: parcelId,
        event_type: eventType,
        data: JSON.stringify(data)
    });
    if (eventBuffer.length >= BATCH_SIZE) {
        await flushEvents();
    } else {
        scheduleFlush();
    }
}

function startIndexer(registry) {
    registry.on("ParcelRegistered", (parcelId, ownerDid, cid, attestorA, attestorB) => {
        const id = parseParcelId(parcelId);
        appendEvent(id, "ParcelRegistered", { ownerDid, cid, attestorA, attestorB, at: Date.now() });
    });

    registry.on("ParcelTransferred", (parcelId, fromDid, toDid, cid) => {
        const id = parseParcelId(parcelId);
        appendEvent(id, "ParcelTransferred", { fromDid, toDid, cid, at: Date.now() });
    });

    registry.on("AttestationAdded", (parcelId, attestor, cid, timestamp) => {
        const id = parseParcelId(parcelId);
        appendEvent(id, "AttestationAdded", { attestor, cid, timestamp: Number(timestamp), at: Date.now() });
    });

    registry.on("DisputeFlagged", (parcelId, authority, reason, flagged) => {
        const id = parseParcelId(parcelId);
        appendEvent(id, "DisputeFlagged", { authority, reason, flagged, at: Date.now() });
    });

    return {
        async getParcelHistory(parcelId, { limit = 100, offset = 0 } = {}) {
            await flushEvents();
            const rows = await db('events')
                .where({ parcel_id: parcelId })
                .orderBy('created_at', 'asc')
                .limit(limit)
                .offset(offset);
            return rows.map(r => typeof r.data === 'string' ? JSON.parse(r.data) : r.data);
        },
        async getParcelEventCount(parcelId) {
            await flushEvents();
            const [{ count }] = await db('events')
                .where({ parcel_id: parcelId })
                .count('id as count');
            return Number(count);
        },
        flushEvents
    };
}

module.exports = { startIndexer };
