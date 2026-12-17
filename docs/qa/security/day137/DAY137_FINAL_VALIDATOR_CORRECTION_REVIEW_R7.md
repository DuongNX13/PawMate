# Day137 final validator — focused correction review R7

Verdict: **CHANGES REQUESTED**, scoped to semantic SQL/API resource association. Original F-R7-01 is **RESOLVED on R7**. One narrower residual fixture-to-HTTP resource association gap is **PENDING**. No whole-Day or product acceptance verdict.

Reviewer: `/root/day137_persistence_review_r6`, assigned independent reviewer, same model, retained isolated reviewer context for correction follow-up. No author implementation conversation/rationale used; no delegation. Original R6/R7 reports and old reviewer probe remain unchanged.

## Scope / basis

Original D137-V04 (roadmap line 322): stale/wrong-source proof, missing SQL oracle, skip and stale fixture rejected; valid proof accepted. The dispatch also explicitly requires exact semantic SQL/API resource, fixture and table binding. Reviewed NEW `scripts/qa/day137/validate-day137-persistence-r7.mjs`, its inherited R6 guard, author binding tests, own old probe as a reusable reviewer scaffold and the same immutable raw R6c/R6e packs. No general F1/F2 source, whole-Day scope, runtime/cloud/production review.

Maximum envelope: 8 top-level calls / 8 minutes; start 2026-10-02T19:12:10+07:00. Single execution of the new independent probe; no retries toward a preferred verdict or correction to reviewed files.

## Original finding F-R7-01 — RESOLVED

R7 lines 18-26 now derives table + expected UUID from the frozen fixture (API-minted ID for successful creates), compares the exact recorded SQL query and command argument, checks rawRow.id and exclusive target ID/table.

Fresh independent counterfactuals on BOTH frozen base R6c and exclusive R6e:
- Mutate only SQL WHERE UUID plus the matching command argument.
- Old R6: PASS_PERSISTENCE_SLICE.
- New R7: PARTIAL, SQL_EXACT_TARGET_QUERY.
- Valid R6c, valid exclusive R6e and combined campaign remain accepted.

Thus the original defect-restoring controls genuinely demonstrate the R7 correction, not merely a green author test. Wrong table, stale fixture header/seed ID and wrong exclusive table/target were also rejected. No existing source/evidence overwritten.

## F-R7C-01 — [P2] Successful concrete HTTP target is still not bound to the fixture UUID used for SQL

Location: `scripts/qa/day137/validate-day137-persistence-r7.mjs:11-26`, especially line 21; inherited R6 HTTP metadata comparisons at lines 20-26 of the R6 validator.

Fact: SQL expected UUID is taken from fixture.values[p.table] (except successful CREATE). R7 does not compare that UUID with the resource ID in the concrete URL for successful non-create single-resource requests. Inherited R6 ensures URLs agree with each other, not that the URL resource agrees with the fixture/SQL target.

Independent negative control against BOTH base/exclusive packs:
1. Select successful active-owner PET-GET.
2. Change only the HTTP URL resource to `00000000-0000-4000-8000-000000000777` consistently in case, corresponding frozen-plan object, contract path/concreteUrl and response/SQL projection URL metadata.
3. Leave the fixture, single-row SQL query/command, rawRow, SQL fields, exclusive row collection/target and all expected field values unchanged.
4. Both R7 results: **PASS_PERSISTENCE_SLICE, errors=[]**. Expected outcome for the explicit SQL/API association requirement: rejection.

The contradictory accepted pack describes an active successful request to Pet B while its fixture and SQL oracle still prove Pet A. Line 21 binds SQL to the fixture, but not fixture to the concrete successful HTTP resource. This is within the correction's semantic association scope, not a reopening of general field/ownership coverage.

Impact: coherent HTTP metadata can represent a different resource without breaking the SQL/fixture comparison; exact SQL-to-request association is not yet independently enforceable by this validator.

Disconfirming evidence / limits:
- Actual frozen packs are valid positives, and their original plan/fixture URLs are consistent. No such contradiction was observed in the original runtime.
- A single changed case/projection URL, wrong SQL UUID/table, stale fixture or changed file bytes under the old reference is rejected.
- This control mutates several deserialized HTTP metadata objects coherently. Every reference is first loaded by the real containment/bytes/SHA loader; original files remain untouched. It is a semantic malformed-pack test, **not** a bypass of frozen checksums or an attack on current trusted evidence.
- The gap could be accepted only if a separately verified upstream plan-to-fixture target guard is the explicit trust boundary. The reviewed R6 loader/R7 validator do not provide that guard. Existing source-generating recipes can be correct without making the verifier enforce this invariant.
- Expected HTTP target can intentionally differ from the seeded SQL readback for rejected missing-resource states; do not apply the successful-resource rule indiscriminately to those cases.

Confidence: high for acceptance of the contradictory metadata; no product defect claimed. Disposition: **PENDING**, preserve any scope/trust-boundary disagreement. Suggested focused correction: for successful non-create single-resource operations, bind the relevant concrete URL ID to the fixture/SQL target; for lists, separately bind parent and selected fixture; retain explicit rejected-write seeded-readback semantics and successful CREATE API-minted ID handling. No fix implemented and no additional automatic cycle requested.

## Checks / exact outcomes

Node v24.14.0.

- `node --test scripts/qa/day137/day137-persistence-binding-r7.test.mjs`: native exit 0, 4 passed, 0 failed/skipped, 2203.7417 ms. Supplementary author tests, not reviewer certification by themselves.
- `node --check output-evidence/security/day137/d137-review-r7-correction-final-validator/correction-probes.mjs`: exit 0.
- `node output-evidence/security/day137/d137-review-r7-correction-final-validator/correction-probes.mjs`: **exit 1** because two expected rejections were accepted. One execution; first failure preserved.

Independent controls: **30 total, 28 met expectation, 2 unmet**:
- 3 valid-positive checks accepted.
- 23 negative controls rejected, covering inherited query/resource/source/SQL/reference protections plus SQL table, fixture and exclusive-target checks.
- 2 fresh old-accept/new-reject counterfactuals met expectation.
- 2 coherent HTTP-resource/fixture contradictions were accepted (F-R7C-01).

Raw output and the failure assertion are preserved at `output-evidence/security/day137/d137-review-r7-correction-final-validator/correction-output.txt`; the new probe is separate from the immutable original probe.

## Version identity

Initial and post-execution hashes match:
- New validator, 3119 bytes: `0edd739f9a60fec95b7a95288defb8fdd4c806e8884c3dc4c80a9fd042029e06`.
- Author binding test, 2217 bytes: `b37a2e43210cde62d1aa7a70dec21ed016de10921400eb98b92766d3f91f92de`.
- Old R6 validator remains `919e639ace05a8fae62944c9de2bde93958d535833e8ade4ca874098f052bf87`.
- New independent probe: `fd15c3bfa4ffb249eb0a743b42b5c5943c5895c83334935ca4b5ccfd7fd5c229`.

Frozen input hash captures:
- R6c preflight 839 bytes: `04f6d8896ffcb2534d4859a242da7f561d5c99c99b531bc821a1c0c31fadde58`.
- R6c results 988558 bytes: `5340aab1f76ca35942ecdf7e08d1fd629b4fb00eb39665ceccca21fe25bfc121`.
- R6e preflight 838 bytes: `533f16a37143b84224093573298b576d37c28d354a072d27e09b3bdec1a99f3e`.
- R6e results 134794 bytes: `67a467b383909f54ef3aa2b49917bedfec1557ae1af1574f4fb787ed252c8776`.

## Limits / stop disposition

No server, database, Redis, provider, cloud or model API startup/calls. No production, runtime, dependency or reviewed-source writes. Only separate reviewer evidence/report created. Every original reference was hash/bytes/path verified before controlled in-memory mutation. LSP diagnostic unavailable after probe creation; file existed and Node syntax check passed; no installation or repair of shared runtime attempted.

No live current-SUT provenance check, whole-Day verdict, or broader schema/role acceptance. After the one scoped correction re-review, report and stop with F-R7C-01 pending; do not loop toward green. Prior finding closure and new residual finding remain separate.

Rule retrospective: this is a deterministic validator/test invariant, not a justification for a new global rule. Existing source/oracle/counterfactual principles already cover it; no permanent rule changed.

