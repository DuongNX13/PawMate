# Day137 persistence r6c/r6e — focused independent re-review

Reviewer: `/root/day137_persistence_review_r6`, same model, retained independent-review context for focused re-review; no author history inherited, no delegate. Original r6 report preserved. Scope only original F1/F2/F3 against D137-V01/V02. No runtime startup/cloud/API/production edits by reviewer.

Verdict: **INCONCLUSIVE for final validator certification; original F1/F2/F3 source repairs verified, with raw evidence below.** This is not whole-Day acceptance.

## Finding dispositions

- F1: source repair confirmed in r6e `recipeFields`: exact items length (including done excluded empty collection), item id/petId/createdByUserId/title and reminder status, plus persisted row fields. R6c adds identity but not all collection length/title checks; use R6e supplemental evidence, not R6c alone. Frozen R6e references and field-presence/anchored replay independently checked when available below. No product leak established.
- F2: source repair confirmed in r6e: independent SQL rowsBefore/rowsAfter; exclusiveEffect rejects zero-delta overwrite, requires minted ID absent before CREATE, +1 create/0 update-delete counts, and unchanged non-target rows. The source asserts valid before writing case PASS. Pure counterfactual tests passed 3/3 (native exit 0, 59.3653 ms), including old table-only gate accepting overwrite while new effect gate rejects it. Raw SQL effect recomputation below is separate from producer verdict. No product corruption established.
- F3: original false-negative repaired in r6c: requirement.path excludes query while concreteUrl retains full request. Hash-verified R6c legacy anchored replay PASS with no missing IDs, including all five includeDone roles. Final persistence validator source was read only after freeze, but bounded review ended before a separate manual line-by-line analysis and additional reviewer-generated final-validator negative controls could be completed. Keep final query binding certification open; do not infer it merely from valid campaign output.

## Checks and raw observations

`node --test scripts/qa/day137/day137-persistence-effects-r6.test.mjs`: 3 passed, 0 failed/skipped, exit 0. `git diff --no-index` source reads return conventional difference exit 1; this is not test failure.

Hash-verified R6c `validateAnchoredFields` replay: PASS_ANCHORED_FIELD_PROOF, no missing IDs, native exit 0. R6c raw: 335 case PASS, 339 requests, cloudCalls=0, cleanup all six flags true. No reviewer-started runtime.

After freeze, read-only Node probe replayed R6e anchored contract with reference bytes/SHA256 verification, checked expected concrete URLs, verified list assertion IDs, recomputed exclusiveEffect directly from raw SQL rows for non-list cases, and captured native-exit artifacts. Results:

```json
{
  "proof": {
    "verdict": "PASS_ANCHORED_FIELD_PROOF",
    "missingRequirementIds": [],
    "failures": []
  },
  "cases": 17,
  "pass": 17,
  "requestCount": 21,
  "cloudCalls": 0,
  "verdict": "PASS_PERSISTENCE_SLICE",
  "effects": 11,
  "concrete": 17,
  "listLength": 6,
  "listItems": 5,
  "cleanup": {
    "processOwned": true,
    "postgresStopped": true,
    "portReleased": true,
    "dataRemoved": true,
    "redisStopped": true,
    "redisPortReleased": true
  },
  "fixtureCleanup": {
    "remainingRows": 0,
    "redisRemaining": 0
  }
}
```

Captured native-exit data and final-validator test output are retained in the review tool transcript. A successful probe process exit proves the probe ran, not whole-Day acceptance. Any absent summary/null above means the proof probe did not complete and affected runtime closure remains open.

## Version identity (SHA256/bytes)

Initial source hashes r6c/r6e/effects/tests remained identical at the pre-freeze second read. Final capture below permits comparison. Validator was read only after freeze; its pre/post stability was not independently sampled twice within the remaining call budget.

```jsonl
{"path":"backend/scripts/day137-persistence-proof-r6c.ts","bytes":17957,"sha256":"97a51d2ec3f290225e5a5a6977452e8509547b3b1e5d774b4247589c615a2cc1"}
{"path":"backend/scripts/day137-persistence-proof-r6e.ts","bytes":18994,"sha256":"5d67888396eaa21c44e111d928114d0129ab43e50d4b6af8a4f94a7ed28237d5"}
{"path":"scripts/qa/day137/day137-persistence-effects-r6.mjs","bytes":1247,"sha256":"f23405c4d28f78c9e627a15036c93c901e9cee5b680bf511a9ac7a50c3cb601b"}
{"path":"scripts/qa/day137/day137-persistence-effects-r6.test.mjs","bytes":1600,"sha256":"8cc08aca7107011d811876e34891f7f394fd2db33a2f944ff24760a8b260d263"}
{"path":"scripts/qa/day137/validate-day137-persistence-r6.mjs","bytes":8204,"sha256":"919e639ace05a8fae62944c9de2bde93958d535833e8ade4ca874098f052bf87"}
{"path":"output-evidence/security/day137/d137-local-persist-20261002-r6e/cross-role-results.json","bytes":134794,"sha256":"67a467b383909f54ef3aa2b49917bedfec1557ae1af1574f4fb787ed252c8776"}
{"path":"output-evidence/security/day137/d137-local-persist-20261002-r6e/anchored-contract.json","bytes":110940,"sha256":"f818701d2e6051505857ec81b63ede8f9be1457b544a9bbaeaf2bfa70a40a9af"}
{"path":"output-evidence/security/day137/d137-local-persist-20261002-r6e/cleanup.json","bytes":161,"sha256":"618661b759489573a921140ebb2ab37c91ddb05131d1d79217aad3b45dbaa755"}
{"path":"output-evidence/security/day137/d137-local-persist-20261002-r6e/fixture-cleanup.json","bytes":6260,"sha256":"c961b4b4a910a0d4bb4478c9eb7a434bb8d7ea1a32f46b51b77138f22e296f7d"}
{"path":"output-evidence/security/day137/d137-persistence-20261002-r6/native-exits.json","bytes":231,"sha256":"d367dc82f66ec24d41cf52124151df525da4509d4c8e70124a13c4bcfa2a40d2"}
```

R6c raw hashes: cross-role-results 5340aab1f76ca35942ecdf7e08d1fd629b4fb00eb39665ceccca21fe25bfc121; preflight-references 04f6d8896ffcb2534d4859a242da7f561d5c99c99b531bc821a1c0c31fadde58; anchored-contract b9e1415bbfacf8f605523fad27f8971af8f7dd8d5a48fca979b1b78845fac189; cleanup 618661b759489573a921140ebb2ab37c91ddb05131d1d79217aad3b45dbaa755.

## Limits / next action

Bounded 6 top-level tool invocations (including one wait) / 5 minutes; final read and report preservation were composed in one invocation. No fixes made, no broad campaign verdict used as oracle. Source repair and raw slice proof do not certify every resource/role family, cloud effects or whole Day137. Final validator/query-binding negative-control certification remains explicitly open pending a further focused allowance. Original report not overwritten. Rule retrospective: existing oracle/counterfactual rules already cover the lesson, no permanent rule proposed.

