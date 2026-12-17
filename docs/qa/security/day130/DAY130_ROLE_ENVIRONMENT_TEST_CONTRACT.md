# Day 130 — Role, environment and test contract

Status: **LOCKED FOR D130**. Implementation gaps remain scheduled for later Days and are not represented as runtime controls.

## Role matrix

| Role | Purpose | Positive scope | Mandatory negative controls | Fixture requirement |
|---|---|---|---|---|
| Anonymous | Public discovery and auth entry | Public health/web/auth entry, public Vet read, public media intended by policy, optional-auth Rescue projection | No private fields, writes, sessions, participant chat, owner data or worker trigger | Fresh client without access/refresh credentials |
| User A | Normal authenticated owner/adopter | Own pets, health, reminders, notifications, Rescue resources, adoption request/chat participation, preferences | Cannot act as user B/shelter/worker or set server-owned fields | Unique email/user ID; owns fixture set A |
| User B | Cross-account outsider | Own independent fixture set B | Cannot read/write A resources, chat, exact location, sessions or media | Unique email/user ID; owns fixture set B |
| Shelter A | Adoption listing owner/participant | Own listing, decisions and related chat according to approved product contract | Cannot operate shelter B resources or invent role/ownership | Dedicated shelter fixture; current role mechanism is **UNVERIFIED** |
| Shelter B | Cross-shelter outsider | Own independent shelter fixture | Cannot access shelter A private request/chat/admin operations | Dedicated shelter fixture; current role mechanism is **UNVERIFIED** |
| Worker | Scheduled reminder/notification processing | Only the explicitly provisioned job/queue/operational capability | No interactive end-user authority; normal bearer token must not imply worker privilege | Non-user runtime identity and trigger method are **UNVERIFIED** |

The repository does not yet provide proof of a first-class shelter or worker authorization model. Those rows are required target roles, not a statement that they are currently implemented.

## Environment classification

| Environment | Allowed in current lane | Data | Mutations | Status |
|---|---:|---|---|---|
| Repository/source | Yes | Source and generated inventory only | Docs/evidence/scripts | Confirmed |
| Local disposable API/Postgres/Redis | `D130-LOCAL-run-20260921-145048-r9` and future fresh run IDs | Synthetic fixtures only | Allowed within case cleanup contract | **D130 READINESS PASS**; API health, PostGIS schema, Redis PING, distinct identities and cleanup read back |
| Run-scoped local storage contract fixture | Six bucket-purpose directories under the run evidence root | Synthetic canary bytes only | Allowed; delete only run-owned object/root | **D130 READINESS PASS**; not Supabase policy or signed-URL proof |
| Disposable Supabase/Storage staging | Only after project/bucket identity and no-real-data status are allowlisted for D132/D136 | Synthetic media/rows only | Allowed within object/row quota | OWNER `DuongNX13`; target due before D132; still unverified |
| Android emulator/device | Current Windows host; fresh clone/artifact binding at platform Day | Synthetic accounts/location | Test-only | Owner `DuongNX13`; fresh Day-specific target required |
| macOS/iOS simulator/device | External Mac/signing/simulator-or-device lane supplied by `DuongNX13` before D141 | Synthetic fixtures | Test-only | Required and scheduled; currently unavailable on this host |
| Production | No | Must not be read or mutated by this programme without a separate explicit authorization | Forbidden | Not in scope |

## Fixture contract v1

- Identity fixtures: anonymous client, user A/B, shelter A/B and worker identity; each has unique IDs and no reused production email/token.
- Domain fixtures: pet A/B; health/reminder/notification A/B; Vet review/report A/B; Rescue draft/case/private location/comment/status/media A/B; adoption listing/request/chat/thread/media for both shelters.
- Public location fixture: `10.7769, 106.7009` only. It is a public test coordinate and not user location data.
- Object keys include run ID, owner ID and purpose. Cleanup removes only keys created by the run after independent reference checks.
- Test database and storage project IDs must be read back and compared with the allowlist before any mutation.
- Each denied operation must prove both response denial and absence of DB/outbox/object/notification side effect.

## Case contract and denominator v1

The machine-readable manifest is built from the canonical inventory; case families are fixed before implementation:

| Family | Base denominator | Oracle |
|---|---:|---|
| HTTP route contract | Every discovered method/path with role cases based on auth class | HTTP result plus DB/outbox/storage side-effect readback where applicable |
| Persistence isolation | Every Prisma model × applicable anon/A/B/shelter/worker roles | Direct role/API query and row/grant/RLS readback |
| Storage/bucket policy | Six configured bucket purposes × applicable roles and URL lifecycle states | List/read/write/complete/object-byte oracle |
| Worker/trigger | Every worker or HTTP trigger × user and worker identities × replay/outage | Job state, idempotency, recipient and outbox effects |
| Mobile local data | Every discovered storage/file path × account switch/logout/restart/backup states | Files/key namespace/UI state and purge readback |
| External integration | Every integration × success/failure/timeout/invalid-input state | Bounded request/intent and safe recovery; no credential in evidence |

Concrete IDs and counts are generated into `day130-case-manifest-v1.json`; a missing route/model/storage/worker must make the validator fail.

## Mutation and cleanup contract

1. Snapshot target identity, schema/config version, row/object counts and settings before a case.
2. Create run-scoped fixtures only after allowlist readback.
3. Capture first failure before any correction.
4. Stop writers; verify file/object stability; hash evidence; scan secrets/PII.
5. Delete only run-owned fixtures, restore settings, then independently read back zero residual rows/objects and original permission/network state.
6. Cleanup failure is a separate failing verdict and cannot be converted into acceptance PASS.

## Conditional proof carried forward

D112 reported one mobile live-backend skip and ten database-integration skips. They remain outstanding and are not counted as PASS. D134/D137 must run fresh on the same final source/build and approved disposable services.
