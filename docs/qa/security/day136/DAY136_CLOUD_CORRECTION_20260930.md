# Day 136 cloud correction — 2026-09-30

## Outcome so far

- The first cloud forward migration failed before commit with PostgreSQL `42501` while attempting a restricted `ALTER ROLE` attribute change.
- A byte-verified post-failure readback returned the frozen baseline fingerprint `a5676147f935fe90657a5cf7c2e206ab`; the failed transaction rolled back atomically and left no detected cloud drift.
- Live metadata confirms the SQL Editor session is `postgres` with `CREATEROLE=true` and `SUPERUSER=false`. The existing `pawmate_scheduler` role already has all elevated attributes disabled.
- The migration now validates elevated attributes and fails closed instead of attempting restricted `ALTER ROLE` mutations. It only changes `LOGIN/NOLOGIN` and `NOCREATEROLE`, which the Supabase executor is allowed to change for roles it administers.

## Counterfactual and local acceptance

Run `local-20260930-r11` completed with exit code `0`:

- restricted `ALTER ROLE ... NOSUPERUSER`: RED, exit `1`;
- compatible `ALTER ROLE ... LOGIN NOCREATEROLE`: GREEN, exit `0`;
- Day 136 postflight: PASS;
- 22 checks completed;
- data and grant fingerprints matched after rollback;
- PostgreSQL process, port and run-owned data directory were cleaned.

The prior failed cloud execution remains preserved and is excluded from PASS evidence.

## Current gate

`READY_REQUIRES_FRESH_ACTION_CONFIRMATION`.

The corrected forward migration changes Supabase roles, grants, RLS policies and default ACLs. It must not be run until the user confirms this corrected source at action time. Day 137 remains closed until Day 136 has complete cloud postflight, direct-role and Storage proof, runtime credential/deployment proof, rollback readiness and cleanup evidence.
