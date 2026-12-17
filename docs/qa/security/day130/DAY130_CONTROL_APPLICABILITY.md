# Day 130 — Security control applicability

Status: **BASELINE LOCKED FOR PLANNING; execution evidence pending future Days**.

## Pinned sources

- OWASP ASVS **5.0.0 stable**, using versioned IDs in the form `v5.0.0-Vx.y.z`. The unversioned `master` branch is not the control denominator.
- OWASP MASVS categories and IDs from the official MAS site as observed on 2026-09-21.
- OWASP API Security Top 10 **2023**, API1…API10.

This mapping chooses controls appropriate to the PawMate architecture. It does not claim ASVS/MASVS certification or that every mapped control already passes.

## ASVS 5.0.0 baseline

| Versioned requirement(s) | Applicability to PawMate | Primary Days | N/A / scope rationale |
|---|---|---|---|
| `v5.0.0-V1.1.1`, `V1.2.2`, `V1.2.4`, `V1.3.3`, `V1.3.6`, `V1.5.2` | Canonicalization, URL/query/ORM/sanitization/deserialization for Fastify inputs, external links and media metadata | D135, D138, D144–145 | LDAP/XPath/LaTeX/JNDI controls are N/A unless such interpreter surfaces are later discovered |
| `v5.0.0-V2.1.1`, `V2.1.3`, `V2.2.1`, `V2.2.2`, `V2.3.1`–`V2.3.4`, `V2.4.1` | Validation at trusted service, business-state sequencing/idempotency and anti-automation | D133, D135, D137, D145 | Multi-user approval `V2.3.5` is N/A unless a high-value admin/safety override is introduced |
| `v5.0.0-V3.2.1`, `V3.4.2`, `V3.4.4`, `V3.5.8` | Browser handling/CORS/content interpretation for web callback and direct media assets | D132, D143 | DOM/CSP/front-end cookie controls are N/A for native Flutter unless the web callback or a future web client renders browser content |
| `v5.0.0-V4.1.1`–`V4.2.5` as applicable | HTTP method/message/content/body/header safety for all Fastify routes | D135, D143, D145 | GraphQL/WebSocket controls are N/A: no such source surface was discovered |
| `v5.0.0-V5.1.1`, `V5.2.1`–`V5.2.6`, `V5.3.1` | File purpose/type/bytes/pixels/metadata/storage/public-read policy | D132, D138, D141 | Archive/symlink requirements are N/A while archive upload is unsupported; retain as discovery trigger |
| `v5.0.0-V6.1.1`, `V6.2.1`–`V6.2.12` as product-supported, `V6.3`, `V6.4`, `V6.8.2` | Password/authentication, anti-enumeration, provider assertion signature and recovery contract | D131, D133–134 | MFA-specific requirements are N/A until MFA is a supported PawMate function |
| `v5.0.0-V7.1.1`–`V7.2.2`, `V7.3`, `V7.4`, `V7.5` as applicable | Access/refresh session lifecycle, concurrent sessions, revoke/logout and abuse response | D131, D133–134 | Cookie session requirements are N/A for bearer-based native sessions unless web auth adds cookies |
| `v5.0.0-V8.1.1`, `V8.1.2`, `V8.2.1`–`V8.2.3`, `V8.3` | Function-, object-, field- and state-level authorization for owner/participant/shelter/worker | D135–137 | Contextual adaptive authorization at L3 is not required unless product policy selects it |
| `v5.0.0-V9.1.1`–`V9.2.3` as applicable | JWT source/signature/algorithm/issuer/audience/type/time claims | D131, D134 | Encrypted self-contained token controls are N/A unless sensitive claims are intentionally placed in JWTs |
| `v5.0.0-V10.1.1`, `V10.1.2`, `V10.3.1`, `V10.3.3`, `V10.4.5`, `V10.4.8`, `V10.4.9` | Supabase/OAuth transaction binding, audience/subject and refresh replay/revoke | D131, D134 | Authorization-server-only controls are assigned to provider configuration or N/A where PawMate is only a relying party |
| `v5.0.0-V11.1.1`, `V11.1.2`, `V11.2`–`V11.4` as used | Secret/key algorithm, inventory, separation, rotation and password hashing | D131, D139, D142, D146 | No custom crypto design is authorized; unused primitive requirements are N/A |
| `v5.0.0-V12.1.1`, `V12.2.1`, `V12.2.2`, `V12.3.1`–`V12.3.4` | HTTPS/TLS client→API and service→service/provider communication | D143–145 | mTLS is not assumed mandatory; select only if deployment threat/architecture requires it |
| `v5.0.0-V13.1.1`, `V13.2.6`, `V13.4.2` | Environment/dependency/retry/debug configuration and fail-closed behavior | D131, D143–144 | Web-server extension rules only apply to actual deployed server/static media paths |
| `v5.0.0-V14.1.1`, `V14.1.2`, `V14.2.4`, `V14.2.5` | Data classification, protection, logging, retention, privacy and cache semantics | D132, D139–141, D143 | Legal certification is outside this technical mapping |
| `v5.0.0-V15.2.3`, `V15.3.4` | Production contains no test functionality; trusted proxy identity for rate/security decisions | D133, D142–144 | Native memory-safety controls apply through toolchain/dependency/artifact evidence, not JavaScript-only recipes |
| `v5.0.0-V16.1.1`, `V16.2.2`, `V16.2.4`, `V16.2.5`, `V16.3.2`, `V16.3.4`, `V16.4.1` | Audit inventory, timestamps/correlation, sensitive log redaction, security events and log injection | D142–143, D146–147 | User content/token/exact GPS must never be copied into acceptance artifacts as proof |
| V17 WebRTC | Not applicable | — | No WebRTC/signaling/media-server surface was discovered |

## MASVS baseline

| MASVS group / control IDs | Applicability | Primary Days |
|---|---|---|
| `MASVS-STORAGE-1`, `MASVS-STORAGE-2` | Credentials, drafts, cached media, backup/data extraction and account switch/logout | D139–141 |
| `MASVS-CRYPTO-1`, `MASVS-CRYPTO-2` | Platform keystore/keychain and standard cryptographic APIs where local protection is required | D139–141 |
| `MASVS-AUTH-1`, `MASVS-AUTH-2`, `MASVS-AUTH-3` | Server-side auth/authorization, session termination and local-auth applicability | D131–137, D141 |
| `MASVS-NETWORK-1`, `MASVS-NETWORK-2` | HTTPS/certificate validation and endpoint/proxy configuration | D143–145 |
| `MASVS-PLATFORM-1`, `MASVS-PLATFORM-2`, `MASVS-PLATFORM-3` | Permissions, deep links, exported components, intents/sharing/notifications/UI disclosure | D141, D144 |
| `MASVS-CODE-1`–`MASVS-CODE-4` | Supported platform/toolchain, dependencies, input/error handling and release quality | D142, D144, D147 |
| `MASVS-RESILIENCE-1`–`MASVS-RESILIENCE-4` | Risk-based review of debug artifacts, signing, integrity/attestation/obfuscation | D142, D144–145 | Anti-tamper/attestation are not automatic requirements; adopt only when threat/risk justifies operational cost |
| `MASVS-PRIVACY-1`–`MASVS-PRIVACY-4` | Permission minimization, data visibility, consent/defaults and third-party disclosure | D139–141, D144 |

Android proof cannot substitute for iOS. Controls not applicable to a native Flutter app (for example, WebView-specific checks where no WebView exists) require an explicit source/artifact discovery note rather than silent omission.

## API Security Top 10 2023

| Risk | PawMate application | Primary Days |
|---|---|---|
| API1 Broken Object Level Authorization | Pet, health, Rescue, adoption request/chat/media IDs | D135–137 |
| API2 Broken Authentication | Password/provider/JWT/session/refresh/logout | D131–134 |
| API3 Broken Object Property Level Authorization | Owner/role/status/privacy/exact-location/server-owned response fields | D135–137 |
| API4 Unrestricted Resource Consumption | Register/resend, search, upload, chat, report, worker/provider cost | D133–145 |
| API5 Broken Function Level Authorization | Shelter and worker operations; normal-user access to operational trigger | D135–137 |
| API6 Sensitive Business Flows | Review/report, adoption request/decision/chat, Rescue publish/status | D133, D135, D145 |
| API7 SSRF | Executable only for server-side fetch surfaces found during D135; external mobile intents are validated separately | D135, D144–145 |
| API8 Security Misconfiguration | production fallback, secrets, proxy/TLS/log/container/storage policy | D131, D136, D142–144 |
| API9 Improper Inventory Management | 63-route source inventory, feature flags, deployed-version reconciliation | D130, D137, D145, D147 |
| API10 Unsafe Consumption of APIs | Supabase/OAuth/provider responses and map/external integration inputs | D131, D143–145 |

## Change rule

New route, model, bucket, worker, mobile storage path, external host or role invalidates the related denominator. The inventory validator must fail until the surface receives an owner, data class, trust boundary, applicability mapping, test case and validation Day.

