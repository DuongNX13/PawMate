# Day 140 – D140-V01 log redaction

- Finding: Fastify request logs wrote query-string coordinates (lat/lng/latitude/longitude) from /vets/nearby, /rescue/cases, /adoption/listings.
- Fix: backend/src/infrastructure/logger-options.ts (req serializer redacts location params), wired in backend/src/index.ts.
- RED→GREEN: backend/tests/day140-log-redaction.test.ts; day137 entrypoint contract updated.
- Gates 01/12/2026: typecheck clean, lint clean, jest 623 passed / 10 skipped / 0 failed.
- Checked, no leak: rescue public mapper (approximate coords only), adoption mapper (distanceKm only).
