# Plan 008 — Resilience, Security, E2E
Test malformed inputs, long text, duplicates, source failures, invalid IDs, and prompt injection. If fetching URLs, block private/local addresses, unsafe protocols, and unsafe redirects. Add happy-path and failure-path E2E tests; inspect logs for secret leakage. Acceptance: offline demo works; single source failure does not crash app.
