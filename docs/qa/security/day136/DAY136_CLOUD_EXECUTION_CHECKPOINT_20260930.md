# Day 136 — Cloud execution checkpoint 2026-09-30

## Kết quả đã xác minh

- Corrected forward migration ran on Supabase project `qeoowayxfqyhfcgnrfnv` and returned `DAY136_LEAST_PRIVILEGE_PATCH_PASS`.
- Postflight returned `PASS`: three application roles have no superuser, createdb, createrole, replication or bypass-RLS attribute; no forbidden direct application-table grant remains; runtime/worker grant and RLS-policy inventories are complete.
- Direct SQL probes for `anon`, `authenticated` and `service_role` all failed with PostgreSQL `42501` on `public.users`, as required.
- `rls_auto_enable()` remains the only application-owned SECURITY DEFINER function and has `search_path=pg_catalog`. PostGIS extension functions are recorded separately.
- Four real PostgreSQL conditional integration suites were rerun on a fresh run-owned database: 4/4 suites and 10/10 tests passed after reconciling the generated geography column to the approved schema. The first test-harness run and its two distance-query failures remain preserved.
- Real Redis quota and auth-session proofs were rerun on the current source: both processes exited 0; owned key count returned to zero; the owned process and port were cleaned.

## Blockers that remain before Day 136 PASS

1. Supabase SQL Editor `postgres` is a member of the new roles only with `admin_option=true`, `set_option=false`. Therefore it cannot execute runtime/worker direct-role allow/deny probes without a new, transaction-scoped membership change or a separately provisioned credential.
2. The current Storage contract is server-only and live `storage.objects` policy count is zero. Day 136 still needs a fresh run-owned API/Storage fixture proof against the current state; Day 132 authorization is not silently reused.
3. `pawmate_runtime` is LOGIN but intentionally has no password. No deployed backend/worker has yet been proven to use the least-privilege identities. Credential/secret provisioning is outside the migration confirmation already received.

Day 136 remains `BLOCKED_PENDING_EXPLICIT_CLOUD_SCOPE`; Day 137 remains closed.
