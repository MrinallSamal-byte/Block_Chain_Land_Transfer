# Database migrations — troubleshooting guide

> December 2026 documentation note #022 for **Blockchain Land Transfer**, dated 2026-03-15.
> Part of the December 2026 documentation improvement series (docs-only; no code changes).

## Overview

This note collects the practical troubleshooting guide for the database migrations area of
Blockchain Land Transfer. The primary file for this area is `blockchain-land-registry/backend/src/db/migrations/20240215000000_create_events.js`; start there, then follow
its imports/exports to the surrounding modules listed under "Related files".

Keeping this information in the repository (rather than in chat or a ticket)
means a new contributor can work through it without asking for tribal knowledge.

## What to check

- List the most common failure symptom seen for this area.
- Give the first diagnostic check to run before changing any code.
- Separate configuration problems from code problems in the steps below.
- Record a known-good state to compare against when debugging.
- End with the escalation path if the first checks do not resolve it.

## Related files

- `blockchain-land-registry/backend/src/db/migrations/20240215000000_create_events.js` — primary implementation for this area
- `README.md` — project overview, setup, and scripts
- `CHANGELOG.md` — what changed, per release/PR series
- `docs/dec-2026-notes/` — the rest of this December 2026 documentation series

## Suggested follow-ups

- If any step above no longer matches the code, open a small docs PR to correct it.
- If a check fails repeatedly, convert it into an automated test or CI check.
- Link this note from any runbook or issue that touches this area.

## Companion checklist

See the [companion checklist](022-database-migrations-troubleshooting-guide-checklist.md) for the tick-box version of "What to check".
