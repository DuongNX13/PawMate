# Day137 final persistence validator — independent review R7

Verdict: **CHANGES REQUESTED** for one semantic SQL-target association gap. HTTP concrete-query/resource binding, stale/source/case checks and reference-integrity negative controls passed within this scope. This is not a product defect finding or whole-Day acceptance verdict.

Reviewer: `/root/day137_persistence_review_r6`; assigned reviewer, same model, retained isolated review context for follow-up. No delegation, no author implementation rationale/self-rating used. Previous R6 and focused reports remain preserved.

## Scope and authority

D137-V04, security roadmap line 322: stale/wrong-source proof, missing SQL oracle, skipped evidence and stale fixture must be rejected; valid pack must pass. Current request additionally requires exact concrete query/resource and raw/reference identity association.

Reviewed frozen validator `scripts/qa/day137/validate-day137-persistence-r6.mjs`, effects helper, existing campaign test and frozen R6c/R6e packs. Did not re-review general F1/F2 production or proof source, whole Day137, current deployment, cloud or runtime behavior. Pure read-only validation only. Created separate reviewer probe/evidence and this report; no product/runtime/cloud/dependency mutations.

## Finding F-R7-01 — [P2] SQL WHERE resource is not bound to the concrete API/row target

Location: `scripts/qa/day137/validate-day137-persistence-r6.mjs:39-42,65-68`.

Observed fact: the validator binds raw SQL header run/case/source to the case and compares raw.sql_after to its projection. For the single-row SQL query it only requires command's last argument == raw.query and a `SELECT coalesce` substring. It does not compare the table/UUID predicate to the requested resource or rawRow.id/targetId.

Independent probes against both frozen R6c base and R6e exclusive pack changed only the SQL WHERE UUID and the matching command argument in an in-memory raw-reference overlay. HTTP URL, case/source metadata, rawRow and projected fields remained unchanged. Both validators returned **PASS_PERSISTENCE_SLICE**, errors=[] although the query now selects UUID `00000000-0000-4000-8000-000000000777` and the recorded row belongs to a different UUID. The R6e rowsAfter does not contain the wrong UUID. A separate disconfirmation check verified that the replacement actually changed the query, not a no-op.

Concrete R6e contradiction:
- HTTP: `/pets/22d97f5f-1e0a-4d59-82f9-824e96d5f6dc`.
- Recorded rawRow.id and targetId: `22d97f5f-1e0a-4d59-82f9-824e96d5f6dc`.
- Mutated recorded SQL: `SELECT coalesce((SELECT to_jsonb(t) FROM pets t WHERE id='00000000-0000-4000-8000-000000000777'::uuid),'null'::jsonb);`.
- Accepted verdict: PASS_PERSISTENCE_SLICE. The query/result target contradiction is not caught by exclusive rows recomputation.

Impact: a query/command payload for another resource can be accepted as the SQL oracle for this case when its surrounding metadata/projection is otherwise coherent. This prevents certification of exact semantic SQL-target binding, despite strong HTTP and reference-header binding.

Disconfirming evidence / boundary:
- Actual frozen packs are valid positives. There is no observed wrong SQL target in the real producer execution.
- Changing real file bytes while keeping its existing SHA/bytes reference is rejected; cross-run references are rejected. The probe does **not** bypass checksums or prove an attacker can alter a frozen trusted pack.
- The overlay first invokes the real loader (path/bytes/SHA validated), then alters deserialized content to exercise the validator's semantic checks, like the existing campaign tests. This is a controlled proof-defect mutation, not product execution.
- Existing raw case/run/source and projection URL mismatch guards do reject their corresponding probes.
- Finding is about semantic query/result consistency after reference loading, not absence of cryptographic signing or adversarial rewrites of every frozen file.

Confidence: high for the validator gap; no claim of current product corruption. Disposition: **pending**. Suggested direction: bind expected query table/UUID to frozen request/fixture or API-minted ID as appropriate; check recorded row identity against that target. Preserve command equality, reference checks and exact HTTP query equality. Add positive/negative controls for both ordinary and exclusive packs. No fix implemented by reviewer.

## Controls actually run

Node v24.14.0.

1. `node --test scripts/qa/day137/day137-persistence-campaign-r6.test.mjs`: native exit 0, 4 tests passed, 0 failed/skipped, 2610.7361 ms.
2. `node --check output-evidence/security/day137/d137-review-r7-final-validator/review-probes.mjs`: exit 0.
3. `node output-evidence/security/day137/d137-review-r7-final-validator/review-probes.mjs`: **exit 1**, intentionally fail-closed because two expected-rejection controls were accepted. No repeat attempt toward green.
4. Read-only query replacement/disconfirmation probe: exit 0; confirmed different SQL UUID on both real packs and missing wrong UUID in R6e rowsAfter.

Independent reviewer outcomes: **21 controls, 19 met expectation, 2 unmet**.
- Three valid positives accepted: R6c, exclusive R6e, combined campaign.
- Sixteen negative controls rejected: different actual/contract/response query; different actual/SQL projection resource; stale results/plan source fingerprints; wrong raw SQL case/run/source; real raw SQL reference from another case; projection hash/byte mismatch; outside-run reference; missing SQL projection; wrong producer hash.
- Two negatives accepted: SQL WHERE UUID + matching command changed on R6c and exclusive R6e (F-R7-01).

Therefore the previously incomplete **HTTP concrete-query/resource negative-control review is now complete**, but final validator certification remains CHANGES REQUESTED for the SQL target gap. No broader F1/F2 reopening or whole-Day conclusion.

Raw reviewer output, including first assertion failure, is retained in `output-evidence/security/day137/d137-review-r7-final-validator/probe-output.txt`. The test-only probe is reproducible and does not modify frozen pack files.

## Version identity / drift

Initial and post-probe SHA256 values match:
- Validator, 8204 bytes: `919e639ace05a8fae62944c9de2bde93958d535833e8ade4ca874098f052bf87`.
- Effects helper, 1247 bytes: `f23405c4d28f78c9e627a15036c93c901e9cee5b680bf511a9ac7a50c3cb601b`.
- Campaign test, 1953 bytes: `38dfa09725151eb6ce61c1a08eec909d97be8051f1be5d19be2736171d2776f3`.
- Reviewer probe: `4036b26b5a770df0d2f2160d909ba835932adba6988c7e98cb79538d08af650d`.

Frozen inputs read/hash-verified:
- R6c preflight, 839 bytes: `04f6d8896ffcb2534d4859a242da7f561d5c99c99b531bc821a1c0c31fadde58`.
- R6c results, 988558 bytes: `5340aab1f76ca35942ecdf7e08d1fd629b4fb00eb39665ceccca21fe25bfc121`.
- R6e preflight, 838 bytes: `533f16a37143b84224093573298b576d37c28d354a072d27e09b3bdec1a99f3e`.
- R6e results, 134794 bytes: `67a467b383909f54ef3aa2b49917bedfec1557ae1af1574f4fb787ed252c8776`.

Every real reference loaded by the independent probe checks in-run containment, byte count and SHA before JSON interpretation. In-memory mutations are clearly labeled; original files unchanged.

## Limits / tooling / retrospective

Bound: maximum 8 top-level calls / 8 minutes, start 2026-10-02T19:02:38+07:00. Stopped after report and final verification within this envelope. No runtime/server/cloud/model API calls or dependency installation.

The configured TypeScript LSP is unavailable. The edit tool reported that diagnostic after creating the reviewer probe; filesystem read confirmed the file existed. One static import-path correction was applied before its first execution; this is preserved as reviewer tooling friction, not a product/test verdict. Node syntax check passed; no LSP installation attempted.

A narrow rg invocation used a Windows glob path that rg rejected; no conclusions were drawn from that missing search segment. Exact validator/campaign caller reads were available.

Current SUT/source-fingerprint recomputation outside the frozen evidence validator was not reviewed or executed. This review certifies tested frozen-pack binding behavior only, not live current source/deployment provenance.

Rule retrospective: deterministic query-to-resource binding belongs in this validator and its tests, not a new permanent global rule. Existing exact-source/oracle rules already cover the principle. No permanent rule update proposed or made.

