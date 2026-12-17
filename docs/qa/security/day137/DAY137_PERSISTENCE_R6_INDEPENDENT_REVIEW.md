# Day137 persistence r6 — independent review

Verdict: **CHANGES REQUESTED**, chỉ áp dụng persistence slice r6. Không kết luận toàn Day137, không chứng nhận release, không xác nhận lỗi production.

Reviewer: `/root/day137_persistence_review_r6`. Assigned independent reviewer, fresh context do coordinator cung cấp, cùng model với coordinator; không kế thừa implementation conversation, không đọc author's commentary, Knowledge Log, self-rating hoặc kết luận review cũ. Áp dụng independent-review, testing-qe audit và clean-code-review trực tiếp, không delegate.

Review ngày 2026-10-02; giới hạn 10 tool invocations / 8 phút. Chỉ đọc source và raw artifacts; không khởi động runtime, không gọi cloud/API, không sửa reviewed files. Chỉ ghi báo cáo này. Sáu target source hashes được đọc lúc đầu và kiểm tra lại cuối pass, không drift.

## Basis và scope

Original basis: `docs/management/pawmate_security_day_by_day_roadmap_v1_0_2026-09-21.md:310,319-322`: role/state API + independent persisted readback, expected fields/status, denied writes không data/effect, atomic effect count, stale/valid proof guard và owned cleanup. Đối tượng review là Pet/Health/Reminder r6 selected slice, không toàn route families hoặc toàn Day137. Supporting source: pets routes, ownership/CRUD/transition services, relevant Prisma stores/schema, shared anchored validator. Không coi descriptions/comments của implementation là authoritative acceptance.

## Material findings

### F1 — [P2] LIST assertions không chứng minh item ownership hoặc resource identity

- Location: `backend/scripts/day137-persistence-proof-r6.ts:85-87,162`; relevant output: owner HEALTH-LIST/REMINDER-LIST `fieldChecks` trong raw cross-role-results.
- Fact: successful LIST chỉ assert `/data/total`, `/data/limit`, SQL unchanged và outboxDelta=0. Không assert items length/id/petId/createdByUserId/title/status; LIST bị loại khỏi response-row identity check ở line 162.
- Scenario: response giữ total=1, limit=20 nhưng item là pet B/user outsider hoặc không có item phù hợp. SQL projection có row=null, unchanged=true, outboxDelta=0 vẫn thỏa toàn bộ LIST recipe. Pure probe dùng chính function recipeFields đọc từ source đã chấp nhận wrong-owner item và null row projection, exit 0.
- Impact: field/state/ownership coverage của positive LIST bị phóng đại; một sai lệch API item có thể không bị lane phát hiện. Với done excluded, total=0 cũng không chứng minh items là mảng rỗng.
- Basis: D137-V01 expected fields/state và D137-T02 independent readback.
- Disconfirmation: actual production stores hiện filter theo petId/deletedAt và map ownership fields (`prisma-health-record-store.ts:53-75`, `prisma-reminder-store.ts:62-95`); actual recorded responses có thể đúng. Điều này không thay cho assertion và **không phải bằng chứng product leak**.
- Proposed direction: freeze expected collection IDs/ownership/state; assert returned items length + each item fields; bind independent SQL collection/readback to cùng parent/query semantics, kể cả empty collection.
- Confidence: high. Classification: test-oracle defect / missing proof. Disposition: pending; không sửa trong review.

### F2 — [P2] Positive writes chỉ chứng minh target table thay đổi, không effect count hoặc exclusive target row

- Location: `backend/scripts/day137-persistence-proof-r6.ts:91-94,128-141,162`; seed existing child at lines 78-79.
- Fact: changedOnlyTargetTable là changed.length===1 && changed[0]===table. CREATE lấy ID từ API rồi lookup và kiểm tra field equality; không assert target count +1, ID chưa tồn tại trước request, hay non-target rows giữ nguyên. UPDATE/DELETE tương tự không loại trừ collateral writes trong cùng bảng.
- Scenario: HEALTH-CREATE thay vì tạo mới ghi đè seed health row thành expected title/owner/parent, trả seed ID với 201. SQL field recipe và response-row identity đều thỏa; table count vẫn 1. Pure probe đọc actual recipe chấp nhận chính scenario này, exit 0. Một additional same-table mutation cũng không làm changedOnlyTargetTable false.
- Impact: chưa chứng minh CREATE insert đúng một dòng hoặc write chỉ chạm concrete target; V02 atomic effect count chưa được bảo vệ bởi new slice.
- Basis: D137-V02 persisted effect count/atomicity; scope contract exact persisted row/effect oracle.
- Disconfirmation: production create services hiện randomUUID và save record (`health-record-service.ts:369-386`, `reminder-service.ts:399-415`), và current runtime không quan sát overwrite/collateral writes. Finding chỉ là khả năng wrong implementation vượt qua oracle, **không cáo buộc product đang sai**. Rejected-write all-table unchanged check mạnh hơn và không bị finding này phủ nhận.
- Proposed direction: snapshot exact row IDs/data before request; CREATE require +1 and minted ID absent before; UPDATE/DELETE require row-count invariant, expected target transition và tất cả non-target rows unchanged, cùng outbox/effect oracle.
- Confidence: high. Classification: test-oracle defect / missing proof. Disposition: pending.

### F3 — [P2] Real includeDone query cases bị shared anchored matcher từ chối dù concrete request/projection giống nhau

- Location: `scripts/qa/day137/day137-persistence-plan-r6.mjs:51`; `backend/scripts/day137-persistence-proof-r6.ts:106,170-171`; imported validator route checks at `scripts/qa/day137/validate-day137-completion-r5.mjs:52,80`.
- Fact: r6 contract path chứa `?includeDone=true`. Hash-verified pure replay của actual frozen contract/results trả PARTIAL với đúng 5 missing requirement IDs (mỗi role một includeDone case). Calling shared matchesRoute(req,case) và matchesRoute(req,projection) đều false dù req.path==case.url==projection.url và methods đều GET.
- Runtime raw evidence: 335 cases ghi PASS, 339 requests, cloudCalls=0, nhưng overall verdict FAIL; first-failure ghi assertion actual PARTIAL vs expected PASS_ANCHORED_FIELD_PROOF. Runner stderr ghi Cross-role proof exit 1. Không thể báo gate PASS từ per-case green.
- Impact: r6 slice completion không đạt valid-pack guard; positive query proof hiện bị false-negative. Đây là integration defect của proof harness, không phải status/response failure của product.
- Disconfirmation: shared guard vẫn kiểm tra concrete method/url equality và 30 pure guard tests PASS; nó có cơ chế stale/wrong-target rejection. Those tests không phủ lỗi integration actual query-bearing requirement path này. Không đề xuất bỏ query identity để lấy green.
- Proposed direction: normalize route-pattern/path matching đúng cách cho query-bearing requirement nhưng giữ exact concrete URL/query binding; add positive actual-shape includeDone proof cùng negative different-parent/different-query controls, rerun scoped guard.
- Confidence: high, reproduced against raw hashed pack. Disposition: pending.

## Proof đã kiểm tra

Reviewer commands, Node v24.14.0:

- `node --test scripts/qa/day137/day137-persistence-plan-r6.test.mjs`: native exit 0, 4 passed, 0 failed/skipped, 60.5402 ms.
- `node --test scripts/qa/day137/validate-day137-completion-r5.test.mjs`: native exit 0, 30 passed, 0 failed/skipped, 77.4478 ms. Pure fixtures, không runtime proof.
- `node --input-type=module -e <read-only recipe probe>`: native exit 0; output `{"cases":335,"list_wrong_item_accepted":true,"list_no_row_readback_accepted":true,"create_reuses_seed_id_and_zero_count_delta_accepted":true}`. Probe extracts function from the exact source, strips TS `: any`, injects imported expectedRowFields and deterministic fixture. No production calls/files modified.
- `node --input-type=module -e <hash-verified pack replay>`: native exit 0; validateAnchoredFields returned PARTIAL, missing=5, all REMINDER-LIST-done-<role>-includeDone. Every reference loaded verifies bytes + SHA256 before JSON parsing. The command exited 0 because replay ran successfully, **not** because the validation gate passed.

Reproduction core for F1/F2 (read-only, run at repository root):

```js
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {buildPersistencePlan,expectedRowFields} from './scripts/qa/day137/day137-persistence-plan-r6.mjs';
import {resolvePointer} from './scripts/qa/day137/validate-day137-completion-r5.mjs';
const s=fs.readFileSync('backend/scripts/day137-persistence-proof-r6.ts','utf8');
const raw=s.slice(s.indexOf('function recipeFields('),s.indexOf('for (const c of plan) requirements.push'));
const f={pet:'pet-A',otherPet:'pet-B',health:'health-A',reminder:'reminder-A',missingPet:'missing',missingChild:'child-missing',users:{owner_adopter:'owner',outsider:'outsider'},reminderAt:'2030-01-01T00:00:00.000Z',snoozeAt:'2030-01-02T00:00:00.000Z'};
const recipe=new Function('expectedRowFields','f',raw.replaceAll(': any','')+';return recipeFields;')(expectedRowFields,f);
const plan=buildPersistencePlan(f);
function accepts(c,response,sql){try{const q=recipe(c);for(const [p,v] of Object.entries(q.response))assert.deepEqual(resolvePointer(response,p),v);for(const [p,v] of Object.entries(q.sql))assert.deepEqual(resolvePointer(sql,p),v);return true;}catch{return false;}}
const list=plan.find(c=>c.operation==='HEALTH-LIST'&&c.role==='owner_adopter'&&c.state==='active');
assert(accepts(list,{data:{total:1,limit:20,items:[{id:'unrelated',petId:'pet-B',createdByUserId:'outsider',title:'wrong'}]}},{row:null,unchanged:true,outboxDelta:0}));
const create=plan.find(c=>c.operation==='HEALTH-CREATE'&&c.role==='owner_adopter'&&c.state==='active');
const e=expectedRowFields(create,f),row={...e,id:f.health,deleted:false};
const response={data:{id:f.health,petId:f.pet,createdByUserId:'owner',title:e.title}};
assert(accepts(create,response,{row,changedOnlyTargetTable:true,outboxDelta:0,beforeCount:1,afterCount:1}));
assert.equal(row.id,response.data.id);
```

Observed runtime artifacts do not originate from a reviewer-run runtime. Reviewer independently read raw files and replayed proof. Cleanup artifact all six flags=true; fixture-cleanup remainingRows=0, redisRemaining=0, cloudCalls=0. No failed-cleanup evidence in this run. Runner refuses occupied ports, verifies PostgreSQL executable/data identity and Redis PID, reserves cleanup time for claimed requests, validates removal containment and exits nonzero when cleanup flags fail. Global deadline across every synchronous setup/DB4 phase and cleanup failure paths were not fault-injected; static safeguards are not claimed as complete runtime safety certification.

## Requirement fit / limits

- Good within inspected scope: expectations constructed before API observation; owner/parent from fixture, not foreign supplied payload; exact SQL target readback for successful non-list operations; literal/producer/reference binding; denied cases assert absent data, all-table hash/count unchanged, outboxDelta=0; delete/completion timestamps checked in DB request window; historical source fingerprint checked before and after.
- Concrete non-list response/row association is checked; no material wrong-parent oracle defect found there. F1 collection gap remains distinct.
- The two shelter identities are distinct authenticated users, but this selected ownership API lane does not certify role-specific shelter/adoption behavior elsewhere.
- No review of whole-Day completeness, cloud providers, full field/state matrix, actual production data or runtime startup. Existing four DB suites are not independently re-executed or certified by this review. No new product defect confirmed.
- Maintenability/Ponytail: no material simplification found. Do not remove validation or cleanup checks to shorten code.
- Rule retrospective: existing testing-qe basis/oracle/fault-detection guidance and global verification gates already cover these lessons; no permanent rule change proposed.

## Version identity

SHA256, six reviewed targets (stable across initial/final read):

| File | SHA256 |
|---|---|
| backend/scripts/day137-persistence-proof-r6.ts | b8d08d3d270fb360a02006786d34ca608ab7809751fb1e695059f221c334eb9e |
| backend/scripts/day137-persistence-budget-r6.mjs | df24391e7d189bf82442bc3dc43819f693f6a71d02cc2ef1b40a0937680bf29b |
| scripts/qa/day137/day137-persistence-plan-r6.mjs | 279f5ec1846c637b565cbc374058ff9ea91b504b2ee6359916b0121c34d437f9 |
| scripts/qa/day137/day137-persistence-plan-r6.test.mjs | 191a2133c964d5dffaa5b307256eb1e2df150a8f9f11472cc6479fd14782b77f |
| scripts/qa/day137/Invoke-Day137PersistenceMatrix-r6.ps1 | 0c8bc58a33333b878297548fafa3d724d9ffbd608a0538d40b0afb236584d853 |
| scripts/qa/day137/day137-local-persistence-contract-r6.json | 2a35ba0175b50d28188a9b7702dc90961871f982e3974fbd4549e0561fb684a3 |

Supporting source hashes:

| File | SHA256 |
|---|---|
| backend/src/routes/pets.ts | 4f6f8be3ea35d79d357443951322aa32098072eaa8da7d5df37978e7fa87a471 |
| backend/src/services/pets/pet-service.ts | c1ca6766f423582385fb2c316c1de451b49c5d77bd7472f769cfd089a4f51499 |
| backend/src/services/health/health-record-service.ts | f819f4d367f2201f5934f6bc61fda6c889c9b11415efbd49deee6da2ccd03456 |
| backend/src/services/reminders/reminder-service.ts | 7e1884025702779a8e7d216989945c61d63da4b3b6507781036bcc78769f7ccb |
| backend/src/repositories/prisma-pet-store.ts | 49fbbbfa5b23352c3e8e5e8cac87286c84127117b81feef5ae945d81346da105 |
| backend/src/repositories/prisma-health-record-store.ts | 6d327366d3c3e4069d3c0988fcf63395067ca6cdf1a4d8c8983cbf42e50bedb9 |
| backend/src/repositories/prisma-reminder-store.ts | 1de967ae4eb4f10dbf0c639565f71a23fe76c5f38f2182189a24165daf485961 |
| backend/prisma/schema.prisma | 7539ec2316978c074480206b9b0994afa32952b7b665cb8b8afe0d66dee06b7f |
| scripts/qa/day137/validate-day137-completion-r5.mjs | 15bcea73828ab2c3425164566558d1f42664d423a8de43ded2699fcbe3dadf1c |
| scripts/qa/day137/validate-day137-completion-r5.test.mjs | 83bfb47529d8f6ed98cd97142d05575cb3277d6049451bedf8e35726b553036d |

Raw artifacts under `output-evidence/security/day137/d137-local-persist-20261002-r6/`, captured stable 2026-10-02T18:31-18:32+07:00:

| File | Bytes | SHA256 |
|---|---:|---|
| cross-role-results.json | 955886 | 8a8cfc3435d4e5fdd6f5376a362ba0ccbedb647df2a8b27234f956d73e12447a |
| preflight-references.json | 836 | d7e0d9643b080346323e2050e8be84c9ba61095bce0ac2c4233c4eddb6bc40e3 |
| anchored-contract.json | 557526 | d0e38b79f5b0ed85c2b359999fb14cfed4c4d5991896e983a49e3513a3a45c97 |
| first-failure.json | 227 | d5f2683bc3d8b3f677bd2db4bfaf9d1cee88fbf278d9143b6b54cf158f4ae9a0 |
| cleanup.json | 161 | 618661b759489573a921140ebb2ab37c91ddb05131d1d79217aad3b45dbaa755 |
| fixture-cleanup.json | 6259 | 4219297324d8f743a338e8d9328887852cd4c79e0324c1a71a55ca06c825955c |

Next scoped action: repair only proof harness/oracles on a separately versioned source, preserve r6 first-failure, then focused re-review with positive/negative controls and actual native exit + cleanup. No production change authorized by this report.
