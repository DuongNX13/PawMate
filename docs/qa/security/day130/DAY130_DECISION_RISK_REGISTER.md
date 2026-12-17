# Day 130 — Decision and risk register

Status: **D130 REQUIRED DECISIONS LOCKED**. Later-Day decisions remain open at their stated gates. No entry here authorizes production/cloud mutation or manufactures a finding waiver.

## Decision register

| ID | Decision required | Owner | Deadline | Current state | Fail-closed outcome |
|---|---|---|---|---|---|
| DEC-01 | Exact disposable local/staging API, Postgres, Redis, Storage; fixture accounts; deployment metadata access; real-data presence | Codex lead + `DuongNX13` workspace operator | D130 exit | **LOCKED — local disposable D130 target** `D130-LOCAL-run-20260921-145048-r9`; four isolated synthetic identities; zero real-user rows; local six-bucket contract fixture; production and `.env.local` not used; cleanup PASS | D132/D136 still require a separately allowlisted disposable Supabase/Storage target before live policy testing; this local fixture is not cloud-policy proof |
| DEC-02 | Public/private media by purpose, participant/revocation semantics, signed-link lifetime, legacy chat object handling | PO + security owner | Before D132 | **LOCKED — authenticated proxy for `adoption_chat`**; audience is the current thread participants only; authorization is evaluated on every read; responses are `private, no-store`; no signed bearer URL is issued; public pet/Rescue/adoption-listing media remains unchanged; legacy public chat objects are inventory/dry-run only until a separately authorized staging/live migration | A user removed from or unable to access the thread loses new media reads immediately at the API; bytes already downloaded cannot be recalled; no live bucket mutation or deletion is authorized by this decision |
| DEC-03 | Access/refresh TTL, rotation overlap, per-action quotas, trusted proxy, provider cost cap | Backend + operator + PO | Before D131/D133 | OPEN | D131/D133 cannot open their affected tests |
| DEC-04 | GPS/chat/request/log/backup retention, deletion/export, shared-resource rules, consent/support SLA | PO/privacy owner | Before D140 | OPEN | D140 blocked; no invented delete/export function |
| DEC-05 | Supported Android/iOS platforms, Mac/iOS signing/device availability | `DuongNX13` / Product Owner-operator | Confirm at D130; ready before D141 | **LOCKED** — Android and iOS remain supported; current Windows host owns Android preparation; owner must supply an external Mac/signing/simulator-or-device lane before D141 | Missing iOS lane blocks D141; Android evidence never substitutes for iOS |
| DEC-06 | Staging deployment/incident target, RTO/RPO, alert test channel, rotation rollback | Operator | Before D143/D146 | OPEN | No external control-plane mutation |
| DEC-07 | Release-blocking severities, risk acceptance owner/expiry, independent reviewer | Risk owner and independent reviewer: `DuongNX13` / Product Owner-operator; technical executor: Codex lead | D130 exit | **LOCKED** — Critical/High/P0/P1 and missing mandatory proof block release; Medium/Low require a separate written decision, compensating control and expiry no later than 30 calendar days or D147, whichever is earlier | Executor cannot waive or downgrade its own finding; no Day 130 finding is risk-accepted |

## Seed risk register

Severity is provisional and source-grounded; it is not CVSS and not proof of exploitation in production.

| Risk | Asset / threat path | Current evidence/control | Severity rationale | Mitigation / validation | Owner |
|---|---|---|---|---|---|
| SEC-01 | Private adoption chat media → public object URL/cache → outsider disclosure | Participant API checks exist, but `adoption_chat` completion uses public storage path | High: private communication bytes can outlive API authorization | D132 private-media design/migration; D134 direct-object outsider/expiry proof | Adoption + media backend |
| SEC-02 | Crafted review photo or EXIF/GPS → storage/consumer/privacy impact | Review path bounds declared type/base64/size; Rescue sanitizer is stronger | High until all upload consumers share byte/decode/metadata policy | D138 sanitizer unification; D141 platform/media corpus | Media backend |
| SEC-03 | Production missing/weak config → in-memory/dev fallback or token weakness | Some production secret presence checks; DB/Redis optional and dev values possible | High: deployment misconfiguration can alter authorization/persistence guarantees | D131 fail-closed config/JWT; D134 production-mode proof | Backend + operator |
| SEC-04 | Register/resend/search/upload/chat/report/worker abuse → resource/provider exhaustion | Login lockout, pagination and some upload bounds exist; no app-wide distributed quota proven | High for availability/cost; actual edge protection unknown | D133 rate/budget controls; D145 bounded abuse validation | Backend + operator |
| SEC-05 | Plaintext private drafts/cache/backup → cross-account/device disclosure | Session uses secure storage; some drafts use SharedPreferences and cleanup is incomplete | High/Medium depending retention and backup behavior | D139 device-storage lifecycle; D141 real platform proof | Mobile + privacy owner |
| SEC-06 | Release endpoint/proxy/platform settings → insecure transport or test behavior in release | CI release config checks exist; runtime/build guards not uniformly proven | Medium, High if release artifact is misconfigured | D144 signed-artifact network/platform proof | Mobile/platform |
| SEC-07 | API/service-role/RLS/storage drift → cross-account data access | Owner/participant checks and migrations exist; fresh deployment-wide effective grants unverified | High because isolation is core confidentiality boundary | D135 API authorization, D136 grants/RLS, D137 cross-role proof | Backend + database operator |
| SEC-08 | CI/runtime/log gaps → vulnerable artifact, secret/log leak, weak deploy rollback | Lint/tests/build exist; no complete required security CI/SBOM/deploy proof | Medium/High supply-chain and operations exposure | D142 security CI; D143 runtime/log; D146 drills | Platform/DevSecOps |
| SEC-09 | Exact GPS/chat/media retention/consent/report lifecycle unclear → privacy harm | Location projection/privacy defaults exist; lifecycle policy incomplete | High for exact location/private communication; product/legal decisions required | D140 lifecycle policy/enforcement; D141 privacy proof | PO + privacy owner |

## Release policy locked by DEC-07

- Critical/High or P0/P1 in mandatory scope: release blocking; no risk acceptance for missing mandatory evidence.
- Medium/Low: may be time-bound only with named owner, reason, compensating control, expiry and independent approver.
- `SKIP`, `NOT_RUN`, `INCONCLUSIVE` and `REVIEW_REQUIRED` are evidence gaps, not risks that can be accepted as PASS.
