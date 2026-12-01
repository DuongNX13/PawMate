# Day 130 — Security surface and control matrix

Canonical inventory: `output-evidence/security/day-130/run-20260921-121500-r3/surface-inventory.json`  
Machine-readable control matrix: `output-evidence/security/day-130/run-20260921-121500-r3/surface-control-matrix.json`  
Case manifest v1: `output-evidence/security/day-130/run-20260921-121500-r3/day130-case-manifest-v1.json`

## Coverage summary

| Surface | Source denominator | Control rows | Planned case contracts | Primary owner / validation |
|---|---:|---:|---:|---|
| Fastify HTTP routes | 63 | 63 | 190 | Feature backend owners; D131–137 |
| Prisma models | 28 | 28 | 112 | Domain/database owners; D136–137 |
| Supabase bucket configurations | 6 | represented as storage policy surfaces | 24 | Media/platform; D132/D136/D138 |
| Workers and trigger paths | 2 | 2 | 6 | Notification/backend operations; D133/D135–137 |
| External integrations/hosts | 8 | 8 | 24 | Backend/platform/mobile; D131/D132/D136/D144 |
| Mobile storage/file paths | 15 | 15 | 60 | Mobile feature owners; D139–141 |
| **Total case contracts** | — | **116 control rows** | **416** | Exact target/build bound at execution |

The route denominator is independently re-parsed from `backend/src/routes/*.ts`; the persistence denominator is independently re-parsed from `backend/prisma/schema.prisma`. Generated rows retain source path and line. The case count is a contract, not executed test evidence.

## Trust boundaries

| Boundary | Inputs crossing it | Existing controls observed in source | Required follow-up |
|---|---|---|---|
| Mobile/external client → Fastify API | credentials, IDs, filters, text, media metadata, exact/public location | JWT/session checks, schema/service validation, owner checks on several features, response projections | Complete per-route role/field/state matrix and negative side-effect proof in D135–137 |
| Fastify → Postgres/Redis | identities, rows, sessions, idempotency, outbox, worker state | Prisma repositories, migrations/RLS patches, Redis session store | Effective grants/RLS/role/readiness on approved disposable target in D136–137 |
| Fastify → Supabase Auth/Storage/Admin | auth tokens, bucket/object operations, service role | provider adapters and bucket-purpose configuration | Fail-closed config, private chat media and least-privilege storage proof in D131–136 |
| Mobile → device storage | session tokens, preferences, drafts, media/temp data | secure storage for auth; SharedPreferences/files for some state | Data inventory, purge/TTL/backup/platform proof in D139–141 |
| Mobile → maps/external intents | map key/tile request, destination/coordinates, Waze/Google intents | compile-time provider selection and platform launch APIs | Release config, untrusted URI and privacy validation in D144 |
| Scheduler/HTTP trigger → notification worker | due reminder selection and notification side effects | job implementation and authenticated route | Dedicated worker identity, quota, replay/idempotency and audit proof in D133/D135–137 |
| CI/build/operator → artifacts/deployment | secrets, signing keys, env/config, images | existing lint/test/build and release configuration checks | Security CI/SBOM/runtime/deployment/rotation/restore proof in D142–147 |

## Configuration surfaces

- Backend environment keys: 32 source-discovered keys, including auth secrets/TTL/lockout/session bounds, DB/Redis, OAuth audiences, Supabase endpoint/keys/redirects and six bucket names.
- Mobile compile-time keys: 11, including API base URL, proxy, initial route, map provider/key, QA auth toggles and Rescue flags.
- Rescue feature flags exist in Flutter and default closed. Backend enforcement for direct API calls is not proven and is assigned to D135.
- Discovery is `SOURCE_DISCOVERY_ONLY_NOT_DEPLOYMENT_PROOF`: it does not assert which values, services, buckets or flags are live.

## Sensitive-data ownership

| Data class | Representative surfaces | Accountable owner | Mandatory proof |
|---|---|---|---|
| Credentials, tokens and sessions | auth routes, `User`, `Session`, secure storage, Supabase/OAuth | Identity/backend + mobile identity | D131–134 token/config/session proof |
| Pet and health data | pet/health/reminder/notification routes and models | Pet/health/notification backend | D135–137 owner and side-effect isolation |
| Exact Rescue location | `RescueCasePrivateLocation`, Rescue write/read, map/device location | Rescue backend/mobile + privacy owner | D135–141 projection, retention, device and role proof |
| Adoption request/chat/private media | adoption routes/models, media upload/session/storage | Adoption/chat/media backend + PO | D132–137 privacy/participant/direct-object proof |
| Vet reviews/reports/photos | Vet/review routes/models and review-photo asset path | Vet/media backend | D135/D138 validation, report ownership and sanitizer proof |
| Preferences and privacy defaults | `/me/*`, preference models/device caches | Preferences backend/mobile + privacy owner | D135/D139–141 propagation and account-switch proof |
| Operational/security evidence | worker, logs, CI, config/deployment | Operator/DevSecOps | D142–147 redaction, least privilege, incident and release proof |

## Current unresolved ownership semantics

- A first-class `shelterA/shelterB` authorization representation is not proven in the source inventory; it is a required target role owned by Adoption/backend + PO.
- The due-reminder HTTP trigger currently appears under normal bearer authentication. A dedicated worker/operations authorization model is required for decision/validation in D133/D135.
- Deployment owner, privacy approver, platform owner and independent release reviewer need named confirmation under DEC-01/05/07 before D130 can PASS.

