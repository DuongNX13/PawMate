# PawMate threat model — Day 130

Date: 2026-09-21  
Status: **FINAL FOR D130 SOURCE/CONTRACT BASELINE**  
This model is repository-grounded. It does not claim that production deployment, Supabase policies, iOS behavior or later security controls have been tested.

## Executive summary

PawMate is a Flutter consumer application backed by Fastify, PostgreSQL/Prisma, Redis and Supabase integrations. The highest risks are cross-account or cross-participant access, public-link disclosure of private chat media, exact Rescue-location leakage, weak production configuration/session handling, unsafe media, resource abuse and stale private data on devices. D131–147 contain the corresponding implementation and validation gates; Day 130 only freezes scope, ownership, fixtures and stop conditions.

## Scope and assumptions

- In scope: `mobile/lib`, Android/iOS release configuration, `backend/src`, `backend/prisma`, relevant tests, workers and CI/deployment definitions.
- Out of scope: production/user-data probing, third-party penetration, unbounded load, legal certification and features absent from repository behavior.
- PawMate is modeled as a public consumer product with an Internet-reachable API. This is an architectural assumption; deployed production identity/exposure is not proven.
- Only synthetic data on allowlisted disposable targets may be used. Day 130 proved one local run-owned target; it did not use `.env.local`, cloud or real user data.
- Android and iOS remain supported. Android is available on this Windows host; `DuongNX13` owns providing the external iOS lane before D141.
- User and shelter flows share the API, but a first-class shelter/worker authorization mechanism is not yet proven. D135–137 must validate or implement it.
- Critical/High/P0/P1 and missing mandatory proof block release. Medium/Low acceptance requires `DuongNX13` approval, a compensating control and expiry within 30 days or before D147.

Open readiness items that do not change this ranking: exact disposable Supabase project before D132/D136, approved quota/TTL values before D131/D133 and privacy retention policy before D140.

## System model

### Primary components

- Flutter mobile client and native Android/iOS platform surfaces: navigation, local storage, camera/files, location, maps and external intents (`mobile/lib`, `mobile/android`, `mobile/ios`).
- Fastify API and feature routes (`backend/src/app.ts`, `backend/src/routes`).
- Domain services/repositories with Prisma/PostgreSQL and Redis-backed sessions (`backend/src/services`, `backend/src/repositories`, `backend/src/infrastructure`).
- Supabase Auth/Admin/Storage and OAuth verification integrations (`backend/src/integrations`, `backend/src/infrastructure`).
- Reminder/notification jobs and deployment/CI operator boundary (`backend/src/jobs`, `.github`).

### Data flows and trust boundaries

- Internet/mobile client → Fastify API: credentials, IDs, GPS, text and media metadata over intended HTTPS; bearer/refresh authentication and route/service validation vary by surface; app-wide distributed limits are not yet proven.
- API → PostgreSQL/Redis: owner/participant state, exact location, sessions and outbox data through Prisma/ioredis; effective production grants/RLS and multi-instance behavior remain unverified.
- API → Supabase/Auth/OAuth/Storage: identity tokens and media objects over provider APIs; service-role authority and public/private object policy are security-critical.
- Flutter → device storage/backup: tokens, preferences, drafts and temp media; secure auth storage exists, while all feature purge/backup guarantees remain for D139–141.
- Flutter → map/intent providers: location query and external URI; platform policy and signed-release behavior remain for D144.
- Scheduler → worker → database/provider: reminder and notification effects; dedicated worker authority, replay and idempotency need D133/D135–137 proof.
- CI/operator → signed artifact/runtime: secrets, endpoints, flags and signing material; D142–147 must bind source, build and deployed evidence.

#### Diagram

```mermaid
flowchart LR
  User["Pet owner or adopter"] --> Mobile["Flutter app"]
  Shelter["Shelter participant"] --> Mobile
  Attacker["Anonymous client"] --> API["Fastify API"]
  Mobile --> API
  Mobile --> Device["Device storage"]
  Mobile --> Maps["Map and intent providers"]
  API --> DB["PostgreSQL"]
  API --> Redis["Redis"]
  API --> Identity["Auth and OAuth"]
  API --> Storage["Object storage"]
  Scheduler["Scheduler"] --> Worker["Reminder worker"]
  Worker --> DB
  Operator["CI and operator"] --> API
  Operator --> Mobile
```

## Assets and security objectives

| Asset | Why it matters | Security objective (C/I/A) |
|---|---|---|
| Credentials, tokens and sessions | Account takeover and replay expose all owner data | C, I, A |
| Pet, health and reminder records | Sensitive owner data and safety-relevant history | C, I, A |
| Exact Rescue location/contact | Disclosure can create physical privacy harm | C, I |
| Adoption requests, chat and media | Private participant communications | C, I, A |
| Vet reviews/reports/media | Public trust plus abuse and upload risk | I, A, privacy |
| Preferences and consent | Client choice must match server enforcement | I, C |
| Service-role/signing/config secrets | Compromise bypasses ordinary user controls | C, I |
| Release artifacts and evidence | Release decisions require source/target provenance | I, A |

## Attacker model

### Capabilities

- Anonymous client can enumerate public routes, replay and send malformed or large requests.
- Authenticated user can substitute another resource ID, race state transitions, retain URLs and automate costly actions.
- Former/current chat participant can retain cached media links.
- Attacker may obtain a lost/restored device or unprotected local files.
- Misconfigured or compromised operator/CI credentials can alter runtime or artifacts.
- Third-party providers can fail, time out or return unexpected data.

### Non-capabilities

- No assumed mobile OS/kernel compromise, cryptographic primitive break or provider-infrastructure control.
- No assumed direct production/cloud access in this programme.
- No assertion that a source-level gap is exploitable in production without target-bound proof.

## Entry points and attack surfaces

| Surface | How reached | Trust boundary | Notes | Evidence (repo path / symbol) |
|---|---|---|---|---|
| 63 HTTP routes | Public, optional bearer, bearer or refresh credential | Client → API | Route-wide auth and side-effect matrix frozen | `backend/src/routes`; `surface-inventory.json` |
| Authentication/session | Register/login/OAuth/refresh/logout | Client → API → Redis/DB/providers | Rotation, production fail-closed and quotas continue D131–134 | `backend/src/services/auth/auth-service.ts`; `redis-auth-session-store.ts` |
| Rescue | Case, exact/private location, comments, status, media | Client → API → DB/Storage | Public projection must never reveal exact source | `backend/src/routes/rescue.ts`; `schema.prisma` |
| Adoption/chat | Listing, request, decision, participant message/media | Client → API → DB/Storage | Shelter role and direct object revocation need proof | `backend/src/routes/adoption*.ts`; `features/chat` |
| Vet review/report/upload | Reviews, helpful/report actions, photos | Client → API → DB/Storage | Spam, MIME/decode/metadata and moderation state | `backend/src/routes/vets.ts`; `review-photo-storage.ts` |
| Worker/trigger | Scheduler or authenticated processing route | Scheduler/client → worker | Dedicated authority/replay not yet proven | `backend/src/jobs`; `routes/notifications.ts` |
| Mobile local data | Secure storage, preferences, drafts, files/cache | Flutter → device/backup | Owner switch, purge and backup proof at D139–141 | `mobile/lib/features`; `flutter_secure_storage`/`shared_preferences` usages |
| External providers/intents | OAuth/JWKS, Supabase, maps and navigation | App/API → third party | Bound timeouts, safe URI, key handling required | `backend/src/integrations`; `mobile/lib/core/network` |
| CI/release config | Build, signing, environment and deployment | Developer/operator → artifact/runtime | Provenance, secret and test-mode exclusion | `.github`; `mobile/android`; `mobile/ios`; `backend/Dockerfile` |

## Top abuse paths

1. Attacker obtains a public/cached adoption-chat media URL → bypasses participant API checks → reads private bytes.
2. User A substitutes user B's pet/case/request/thread ID → incomplete authorization accepts it → private data or side effects cross accounts.
3. Production starts without strong DB/Redis/token configuration → fallback semantics differ from release expectations → session/persistence controls weaken.
4. Stolen refresh credential races logout/rotation → cross-instance session state accepts replay → account persists after revocation.
5. Automated registration/search/report/upload/chat/worker requests exhaust database, storage or provider budget → service degradation or cost.
6. Crafted image or metadata passes declared MIME checks → decode/EXIF path leaks location or consumes resources.
7. Exact Rescue coordinate enters a public DTO, notification, log or media metadata → observer locates reporter/animal.
8. User A draft/cache survives logout and restore → user B sees or submits stale private content.
9. User bearer invokes/replays worker processing → duplicate or unauthorized notifications are emitted.
10. Test endpoint/proxy/QA entrypoint or secret-bearing config enters signed artifact → release traffic or credentials are compromised.

## Threat model table

| Threat ID | Threat source | Prerequisites | Threat action | Impact | Impacted assets | Existing controls (evidence) | Gaps | Recommended mitigations | Detection ideas | Likelihood | Impact severity | Priority |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| TM-001 | Authenticated user | Valid account and another resource ID | BOLA across owner/participant/shelter resources | Cross-account disclosure or mutation | Pet, health, Rescue, adoption/chat | Bearer auth and feature owner checks (`backend/src/routes`, services) | No final route-wide/side-effect proof; shelter role incomplete | DTO allowlists, centralized authorization, DB/outbox/object readback tests D135–137 | Denied-access audit by actor/resource owner | High | High | high |
| TM-002 | Former participant or URL recipient | Media URL retained or leaked | Fetch private chat media outside membership | Private conversation disclosure | Chat media | Participant checks at chat API (`features/chat`) | Direct storage URL/cache lifecycle can bypass API | Private objects, short signed links, revocation/migration D132–134 | Direct-object denial and stale-link metrics | High | High | high |
| TM-003 | Misconfiguration/operator error | Missing or weak production env | Start with weak secrets or optional persistence/session adapters | Authentication/persistence guarantees differ | Sessions, all account data | Some production secret checks (`config/env.ts`) | Complete equal-secret, DB/Redis and readiness fail-closed proof absent | Production config schema and startup rejection D131 | Startup config-class metrics without secret values | Medium | High | high |
| TM-004 | Token thief or racing client | Refresh token obtained | Replay around rotation/logout | Account takeover or revived session | Tokens, sessions | JWT/session/revocation logic (`auth-service.ts`, Redis store) | Atomic multi-instance rotation semantics unproven | Token family rotation/reuse detection D131–134 | Reuse, concurrent-refresh and revoke anomalies | Medium | High | high |
| TM-005 | Anonymous/authenticated bot | Public or inexpensive endpoint | Exhaust register/search/report/upload/chat/worker resources | Outage or provider cost | API, DB, Redis, storage | Login attempts, pagination and byte limits in feature code | No app-wide distributed action/spend policy | Redis-backed rate/concurrency/byte/provider budgets D133 | Rate-limit outcomes, spend and queue depth | High | High | high |
| TM-006 | Malicious uploader | Upload-capable route | MIME/decode/EXIF/polyglot abuse | Resource exhaustion or metadata leak | Media, GPS/privacy | Rescue sanitizer (`rescue-media-sanitizer.ts`) | Review/chat consumers not yet uniform | Shared byte/decode/metadata pipeline D138 | Rejection reason and processing budget metrics | Medium | High | high |
| TM-007 | Outsider or logging recipient | Public projection/log/event path | Recover exact Rescue location/contact | Physical privacy harm | Exact GPS/contact | Private-location model and blurred projection (`schema.prisma`, Rescue services) | Cross-surface projection/retention not fully proven | Field allowlists, privacy transforms, lifecycle D135–141 | Exact-coordinate canary in public/log scans | Medium | High | high |
| TM-008 | Next account/device holder | Local draft/cache/backup remains | Read or submit previous owner's data | Private content disclosure | Drafts, media, preferences/session | Secure auth storage and some owner keys | SharedPreferences/files/backup purge incomplete | Owner-scoped storage, TTL, late-write guards D139–141 | Logout purge and restored-backup tests | Medium | High | high |
| TM-009 | Normal user or repeated scheduler | Worker endpoint/delivery reachable | Invoke or replay privileged job | Duplicate/wrong notification effects | Reminders, notifications, outbox | Job code and idempotency-related models | Dedicated worker capability and full replay proof missing | Worker identity, quotas and idempotency D133–137 | Trigger actor, replay and recipient mismatch alerts | Medium | Medium | medium |
| TM-010 | CI/operator compromise or error | Build/deploy access | Ship test config, leak secret or deploy unbound artifact | System-wide compromise or unsafe traffic | Secrets, artifacts, users | Existing lint/test/release checks | Required security CI/SBOM/signed-artifact binding incomplete | D142–147 CI, runtime, signing and final provenance gates | Secret canaries, artifact diff and deployment audit | Medium | High | high |

## Criticality calibration

- **Critical:** realistic broad compromise or irreversible severe harm, such as pre-auth service-role theft, auth bypass for all accounts, or malicious signed artifact distribution.
- **High:** cross-account private chat/GPS/health disclosure, persistent refresh replay, public private-media access, or low-cost outage/provider-cost attack.
- **Medium:** targeted duplicate notification effects, limited metadata disclosure, or abuse requiring an authenticated participant and constrained resource.
- **Low:** low-sensitivity diagnostic disclosure, noisy abuse with immediate bounded recovery, or hardening gap without an attacker-controlled path.

Critical/High/P0/P1 and missing mandatory proof block release. Medium/Low examples are not accepted automatically; every exception needs explicit owner, compensating control and expiry.

## Focus paths for security review

| Path | Why it matters | Related Threat IDs |
|---|---|---|
| `backend/src/config/env.ts` | Production fail-closed secrets, adapters and provider configuration | TM-003, TM-010 |
| `backend/src/services/auth/` | Token issuance, refresh, revoke and identity linking | TM-003, TM-004 |
| `backend/src/repositories/redis-auth-session-store.ts` | Atomic session/rotation behavior | TM-004, TM-005 |
| `backend/src/routes/` | Route authentication, validation and authorization denominator | TM-001, TM-005, TM-009 |
| `backend/src/features/adoption/` | Shelter/request state and cross-role access | TM-001 |
| `backend/src/features/chat/` | Participant membership, message/media and read state | TM-001, TM-002 |
| `backend/src/infrastructure/rescue-media-*` | Upload byte/decode/metadata and object lifecycle | TM-006, TM-007 |
| `backend/src/infrastructure/review-photo-storage.ts` | Review-photo validation and public object policy | TM-005, TM-006 |
| `backend/prisma/schema.prisma` | Sensitive relations, exact location, session/outbox/idempotency | TM-001, TM-007, TM-009 |
| `mobile/lib/features/auth/` | Token lifecycle and account-switch coordination | TM-004, TM-008 |
| `mobile/lib/features/rescue/` | Exact GPS, drafts, media and public projection | TM-007, TM-008 |
| `mobile/lib/features/adoption/` | Request/chat drafts, participants and media cache | TM-001, TM-002, TM-008 |
| `mobile/android` and `mobile/ios` | Backup, permissions, intents, network and signing | TM-008, TM-010 |
| `.github` | CI credentials, dependency checks and artifact provenance | TM-010 |

Quality check: all inventory categories are represented; every named trust boundary appears in at least one threat; runtime, test fixture and CI/dev contexts are separated; user non-response to the original questions is recorded as adoption of the fail-closed defaults after the instruction to continue resolving blockers; unresolved cloud/iOS readiness is explicitly scheduled and is not counted as proof.
