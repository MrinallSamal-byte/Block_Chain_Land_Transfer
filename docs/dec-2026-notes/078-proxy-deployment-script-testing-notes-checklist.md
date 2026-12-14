# Proxy deployment script — testing notes: companion checklist

> Companion to [078-proxy-deployment-script-testing-notes.md](078-proxy-deployment-script-testing-notes.md) — Blockchain Land Transfer, 2026-09-27.

## Checklist

- Identify the existing automated tests that already cover this area.
- Note the manual happy-path steps a reviewer can run in a few minutes.
- List edge cases worth adding a test for next (empty, large, and invalid input).
- Record how to run just this area's tests without running the full suite.
- Note any fixtures or seed data the tests depend on.
