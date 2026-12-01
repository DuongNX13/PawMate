# PawMate threat model — Day 130 draft

Date: 2026-09-21  
Status: **DRAFT / SOURCE-GROUNDED / ASSUMPTIONS PENDING**  
This document models the repository. It does not claim that a production deployment, cloud policy or external control has been verified.

## Executive summary

PawMate is a Flutter consumer mobile application backed by a Fastify API, PostgreSQL/Prisma, Redis sessions, Supabase Auth/Storage/Admin integrations, background reminder processing and external map/intent providers. Its highest-value security properties are cross-account isolation, participant-only chat/media access, confidentiality of exact Rescue location and health data, session integrity, safe media handling, and fail-closed production configuration.

The most consequential source-grounded abuse paths are: private adoption-chat media exposed through public object URLs; cross-account/API/RLS drift; production config falling back to development/in-memory behavior; token/session replay and resource abuse without distributed quotas; and plaintext or retained private drafts/location/media on devices and backups. These map to the planned D131–147 controls and tests.

## Scope and assumptions

### In scope

- Flutter mobile application, its route/feature flags, local storage, device permissions, network stack, map/external intents and release configuration.
- Fastify HTTP routes, services, repositories, worker/trigger, authentication/session logic and media paths.
- Prisma data model and intended Postgres/Redis/Supabase boundaries.
- Build/CI/runtime/deployment controls needed to protect those components.

### Out of scope unless separately approved

- Production or user-data scanning/mutation, legal certification, malware payloads, unbounded load, third-party infrastructure penetration, payment flows, an admin portal and features not present in repository behavior.
- A claim of OWASP ASVS/MASVS certification.

### Assumptions requiring confirmation before finalization

1. PawMate is intended as a public consumer application with an Internet-reachable API and Supabase-backed services, but the exact deployed target and presence of real users/media are unverified.
2. User and shelter flows share the same consumer backend; a first-class shelter or operator role model is not yet proven.
3. Only synthetic fixtures may be used; production must not be probed. Disposable Postgres/Redis/Storage and test accounts must be named before mutation.
4. Android is supported; Mac/iOS signing/device capability and minimum supported versions are unverified.
5. Critical/High and P0/P1 findings are proposed as release-blocking, but the approver, expiry policy and independent reviewer are not yet confirmed.

## System model and trust boundaries

```mermaid
flowchart LR
  U[Pet owner / adopter] -->|credentials, IDs, content, GPS| M[Flutter mobile app]
  S[Shelter participant] -->|listing, decision, chat| M
  A[Anonymous / attacker] -->|public API and malformed requests| API[Fastify API]
  M -->|HTTPS intended; bearer/refresh credentials| API
  M -->|tiles and navigation intents| MAP[TomTom / OSM / Google / Waze]
  M -->|secure storage, prefs, files| DEV[Device storage / backup]
  API -->|Prisma queries| DB[(PostgreSQL)]
  API -->|session and quota state| REDIS[(Redis)]
  API -->|auth/JWKS| AUTH[Supabase Auth / OAuth providers]
  API -->|media objects / signed or public URL| STORE[Supabase Storage]
  SCH[Scheduler or trigger] --> WORKER[Reminder/notification worker]
  WORKER --> DB
  WORKER -->|notification side effects| EXT[Notification/provider boundary]
  CI[CI / signing / operator] -->|config, secrets, artifact| API
  CI --> M
```

Primary trust boundaries are client→API, API→data stores/providers, mobile→device storage, mobile→third-party maps/intents, scheduler→worker, and CI/operator→signed artifacts/deployment. Every crossing requires an independently observable authorization, validation, privacy, availability or provenance control.

## Assets and security objectives

| Asset | Confidentiality | Integrity | Availability / privacy objective |
|---|---|---|---|
| Access/refresh tokens and sessions | No disclosure or cross-user reuse | Rotation/revoke/type/audience correct | Recovery without reviving old sessions |
| Credentials and identity | Password/email/provider tokens protected | No account linking or role spoofing | Enumeration and lockout abuse bounded |
| Pet/health/reminder records | Owner-only private data | Only authorized owner/state changes | Durable and recoverable without stale cross-account cache |
| Exact Rescue location/contact | Private except explicitly authorized projection | Public marker derived without overwriting exact source | Minimized, retained and deleted by approved policy |
| Adoption request/chat/media | Participants/approved roles only | State transitions and sender/owner authentic | Media links/cache do not bypass membership/revocation policy |
| Vet review/report/media | Public/private fields per product contract | Author/report/helpful state cannot be forged | Upload processing and spam bounded |
| Preferences/consent | User-only | Server enforcement cannot be raised by client fields | Changes propagate and rollback safely |
| Secrets, signing keys and service roles | Never in app/evidence/logs | Versioned, rotated and least-privileged | Deployment/readiness fail closed |
| Audit/evidence | Redacted and access-controlled | Build/source/target binding and tamper evidence | Available for incident/release decisions |

## Attacker model

- Anonymous Internet client able to enumerate public routes, replay requests and submit malformed/large inputs.
- Authenticated user A attempting BOLA/IDOR, mass assignment, state transition abuse and disclosure of another user or shelter.
- Former/current chat participant or recipient who retains a bearer-style media URL.
- Malicious shelter/user abusing review, report, adoption, chat, upload, map/search or notification resources.
- Attacker with a lost/backup/restored device or access to unprotected local storage/cache.
- Compromised or misconfigured CI/operator credential, environment variable, service-role key or deployment.
- Third-party provider outage or response manipulation within the capabilities of the actual integration.

Not assumed: compromise of mobile OS/kernel, cryptographic primitive break, physical extraction defeating a correctly configured secure enclave, or control of provider infrastructure. Those require separate threat scope.

## Entry points

- 63 Fastify routes: 15 public, 2 public with optional bearer, 45 access-token protected and 1 refresh-token credential route.
- Six configured storage bucket purposes and two public asset paths.
- Two reminder/notification worker or trigger surfaces.
- 28 persistence models, including sessions, exact Rescue location, media upload/session, adoption request/chat participants/messages and outbox/idempotency state.
- 15 mobile local storage or file-related source paths.
- Supabase Auth/Storage/Admin, OAuth JWKS/token verification, TomTom/OSM and Google/Waze intents.
- Compile-time API base URL, proxy, initial route, QA auth, Rescue flags and map provider/key.
- CI, signing, environment configuration, container/runtime and operator access.

## Top abuse paths

1. **Private chat object bypass:** participant uploads chat media → completion writes public object and long cache URL → URL appears in client/log/share/cache → outsider fetches bytes without chat authorization.
2. **Cross-account resource substitution:** authenticated user replaces pet/case/request/thread/media ID → incomplete route/service/RLS control accepts it → private data read or state mutation and downstream notification/object effects.
3. **Fail-open production:** incomplete production env omits DB/Redis or uses dev/equal token secrets → API starts with weaker adapter/config → persistence/session/security guarantees differ from release expectation.
4. **Refresh/session replay:** stolen or concurrent refresh token is accepted after rotation/logout → session recreated or multiple active sessions persist across instances.
5. **Resource/provider exhaustion:** anonymous/authenticated actor automates register/resend/search/report/upload/chat/worker trigger → DB/Redis/storage/provider cost or availability is exhausted.
6. **Media parser/privacy path:** crafted bytes or image containing EXIF/GPS reaches review/chat/storage → declared MIME/size checks pass → metadata leaks or processing consumes excessive resources.
7. **Exact-location disclosure:** private Rescue coordinate/contact is included in response, event, log, public marker, notification or media metadata → unauthorised observer locates reporter/animal.
8. **Device account-switch leakage:** user A draft/chat/media/preferences persist in SharedPreferences/files/backup → logout and user B login → B sees or transmits stale A data.
9. **Worker privilege/replay:** normal bearer caller invokes a processing endpoint or repeated scheduler delivery → duplicate/incorrect notification side effects without a dedicated worker capability.
10. **Build/deployment compromise:** test API/proxy/QA launcher or secret-bearing config enters release artifact, CI action/runner leaks credentials, or mutable/unverified artifact is deployed.

## Threat register

| ID | Threat | Asset / boundary | Existing source control | Gap / consequence | Planned treatment |
|---|---|---|---|---|---|
| TM-001 | BOLA/IDOR across owner/participant/shelter resources | API→service→DB/Storage | Bearer auth plus owner/participant checks in multiple features | Incomplete route-wide proof can leak/write another account and side effects | D135–137 per-route roles, DB/outbox/object readback |
| TM-002 | Public URL bypass for adoption chat media | API→Storage | Chat API participant checks | Direct object bytes may remain public/cached | D132 redesign/migrate; D134 outsider/expiry validation |
| TM-003 | Weak/fail-open production configuration | Operator/CI→API/DB/Redis | Required secrets in production for some keys | Optional adapters/dev/equal secrets can weaken behavior | D131 fail-closed config/JWT; D134 real production-mode proof |
| TM-004 | Token/refresh replay and concurrent rotation | Client→auth/session store | Signature/session/revocation checks | Cross-instance race/rotation semantics incomplete | D131/D133 implementation; D134 validation |
| TM-005 | Abuse/resource exhaustion and provider spend | Public/API/worker/provider | Login attempts, pagination and some byte bounds | No complete distributed action/cost/concurrency policy proven | D133 quotas and budgets; D145 bounded abuse |
| TM-006 | Malformed media/metadata leakage | Upload→processor→Storage/device | Rescue sanitizer stronger than review path | Fake MIME, excessive pixels/CPU, EXIF/GPS | D138 common sanitizer; D141 corpus/device proof |
| TM-007 | Exact location/contact disclosure | Rescue API/DB/log/event/map | Private-location model and blurred public projection | Projection/log/event/notification/retention may drift | D135–141 authorization/privacy/lifecycle proof |
| TM-008 | Local plaintext/stale private data | Flutter→device storage/backup | Auth secure storage, owner-scoped keys in places | SharedPreferences/files/cache can survive logout/account switch | D139 storage lifecycle; D141 Android/iOS proof |
| TM-009 | Worker privilege, replay or duplicate effects | Trigger→worker→DB/provider | Job implementation and authenticated HTTP route | Dedicated worker identity, rate and idempotency not proven | D133/D135–137 worker contract and side-effect oracle |
| TM-010 | Role/mass-assignment/state abuse | Client→API | Validation and service state checks exist by feature | User-controlled owner/role/status/verified fields may escape route-wide audit | D135 DTO allowlist/state/idempotency; D137 cross-role |
| TM-011 | RLS/grant/service-role drift | API/service-role→DB/Storage | Historical RLS/revoke migrations and repositories | Effective deployed grants unknown; service key can bypass isolation | D136 direct-role/grant/RLS/storage probes; D137 regression |
| TM-012 | External intent/map privacy or unsafe URI | Mobile→third parties | Platform launch APIs and configured providers | Location query/URI/release key handling not fully proven | D144 signed-artifact platform/network validation |
| TM-013 | Secret/log/evidence leakage | Runtime/CI/test evidence | Some redaction conventions and secret-safe review | No end-to-end canary proof across logs/artifacts | D142–143 CI/runtime redaction; D147 final scan |
| TM-014 | Supply-chain/artifact provenance failure | CI/signing→release | Lint/tests/build and release checks exist | Security scans/SBOM/pinning/artifact binding incomplete | D142 security CI/SBOM; D144 artifact proof; D147 gate |
| TM-015 | Retention/deletion/consent mismatch | DB/Storage/device/backups | Privacy defaults and selected cleanup | Product policy and actual purge/backup behavior not closed | D140 policy/enforcement; D141 proof |
| TM-016 | Incident/backup/rotation recovery failure | Operator→deployment/data | No current full drill proof | Restore grants/data/privacy or key rollback can fail silently | D143/D146 staging drills; D147 review |

## Control applicability

- **OWASP ASVS 5.0.0:** applicable to API architecture, authentication, session, authorization, validation, cryptography/secrets, logging, data protection, communications and configuration. Browser-only rendering/DOM controls are N/A unless an actual web surface uses them; rationale must be recorded per requirement.
- **OWASP MASVS:** applicable to Flutter/native storage, crypto/key use, auth/session handling, network config, platform permissions/intents, code/release resilience and privacy. Platform-specific controls need separate Android and iOS proof; emulator/mock cannot substitute for unavailable iOS evidence.
- **OWASP API Security Top 10 2023:** all categories are screening-applicable to the API; SSRF receives executable cases only for server-side fetch surfaces actually found. API4 resource consumption explicitly covers request rate, bytes, concurrency, processing time and third-party spend.

These baselines guide requirement selection; they are not certification claims. Versioned control IDs and N/A rationale are locked in the Day 130 machine-readable control contract before their implementation Day.

## Review priorities

1. Confirm deployment/data reality and owners (DEC-01/05/07).
2. Fail closed production config and sessions (D131), then remove public chat-media bypass (D132) and add distributed abuse controls (D133).
3. Validate those on approved disposable services (D134), close route-wide authorization/input gaps (D135), effective DB/storage privileges (D136) and cross-role persistence (D137).
4. Complete media, device/privacy, CI/runtime/platform, pentest and recovery controls (D138–147) before release Days 127–129.

