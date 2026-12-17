# Day137 — Kế hoạch đóng nghiệm thu toàn bộ từ native4/local10

Ngày12/10/2026. **PLAN_READY_NOT_EXECUTED**. Kế hoạch thay phần công việc còn lại của bản09/10, không thay scope Day137, oracle nghiệp vụ hoặc gate lịch sử. Việc lập kế hoạch không cấp thêm cloud/reviewer budget.

## 1. Đích đến và nguyên nhân cần sửa cách làm

Đích đến là D137-T01…T05 và V01…V04 đạt đủ:325 canonical,59 state,quality,cleanup,review và early-security sign-off. Không dùng số test xanh làm số requirement đã nghiệm thu, không hứa phần mềm không còn mọi lỗi.

Nguyên nhân đã có bằng chứng:

1. Contract phản hồi Supabase bị lặp ở transport, synthetic fixture và closer. Native4 thất bại khi replay token; payload digest chứng minh otp_expired, nhưng HTTP status lịch sử không được lưu. Không backfill403 thành quan sát thật.
2. Sau sửa transport, local10 đi tới closer rồi FAIL `403 !== 400` tại close.mjs:98/112. Transport test xanh không chứng minh toàn đường acceptance đã đúng. Fixture local cũ chỉ có provider400 nên không bắt lỗi tương thích403.
3. Phản hồi Supabase và public API của PawMate bị nhập làm một: provider có thể400/403 cho otp_expired, nhưng API app vẫn phải400 theo oracle đã khóa. Không sửa toàn bộ400 thành403 hoặc chấp nhận mọi403.
4. Một số báo cáo/roadmap mở đầu vẫn nói chưa gọi native, dependency Critical còn mở hoặc old cleanup còn thiếu. Cần một trạng thái hiện hành có timestamp và raw anchors, giữ lịch sử nhưng không dùng nó làm blocker hiện tại.
5. Budget đã bị tiêu thụ; full rerun không còn nằm trong envelope cũ. Không reset guard/clock để né giới hạn.

## 2. Baseline phải giữ, không làm lại vô ích

| Hạng mục | Trạng thái hiện hành | Việc còn cần |
|---|---|---|
| Historical R32 |300/325 canonical,50/59 state có bindings, còn chờ review/validity |Revalidate reuse, không mặc định đã acceptance |
| Old notifications2 data |Đã xóa, readback và preservation PASS |Chỉ kiểm receipt/hash; không yêu cầu người dùng xóa lại |
| Handlebars |4.7.10; fresh audit0Critical/0High/20Moderate |Giữ patch, triageModerate có owner/rationale; không tuyên bốkhông còn lỗ hổng |
| Backend quality |598 PASS; coverage69 source đạt bốn metric≥80%; focused4DBsuites10 PASS |Đối chiếu đầy đủ mandatory inventory;10 focused không thay254mandatory lịch sử |
| TTL/replay proof |Có correction và scoped review với giới hạn |Giữ invariants; review delta mới nếu chạm closer, không dùng TTL verdict ký thay protocol |
| Current harness |232 testsPASS,lint13 filesPASS |Closer chưa đúng; current full-run/coverage chưa PASS |
| Native4 |FAIL; remote/local cleanupPASS;7 cloud,1 Auth,0 objects |Giữ nguyên first failure, không promote primarycase lẻ thành campaign cuối |
| Local10 |FAIL tại closer400/403;cleanupPASS;cloud0 |Dùng raw failure làm regression, không sửa evidence để xanh |

Source-candidate8 fingerprint: `f8f4e784063f8c8565f8923e350265300bcc17cb410a69d58e436f086525ec3c`,654 refs. Working harness được ghim riêng, không giả vờ candidate8 đã chứa mọi file mới. Gate R32 SHA `d31a2ef1d5e6b940962c35975c360618084cbbc9aba0f7c9b03d217dcd0db9ae` giữ nguyên.

## 3. Phạm vi thay đổi và quyền thực thi đề xuất

### Allowlist

- Working harness `scripts/qa/day137/final-campaign/`:provider-response,provider-photo-transport,provider-photo-recipe,close,dispatch,controls/tests,contract/quality và wrapper khi có affected caller thật.
- Additive Day137 test fixtures/evidence/manifest, report, ledger, roadmap status và checklist bàn giao.
- Không sửa backend production,API response,DBschema,router,flags,UI,Supabase policy,bucket setting,existing object,toolchain hoặc lockfile. Product defect mới phải tách deviation có reproduction trước sửa.
- Mở deviation tiếp nối cho **toàn bộ protocol-to-closer correction**, bao gồm việc lớp lỗi400/403 đã lặp. Không gọi đây là retry ngầm của native4 hoặc local10.

### Một gói phê duyệt cho lượt thực thi mới

Gói này chỉ có hiệu lực khi người dùng giao thực thi rõ kế hoạch và envelope này; tạo artifact quyền từ lời duyệt thật, không tự ký thay.

| Giới hạn mới đề xuất | Giá trị |
|---|---:|
| Native campaign mới |1lượt, tối đa120 phút gồm setup→cleanup→freeze |
| Supabase cloud |91 requests tổng, gồm65 ordinary+26 cleanup |
| Local API trong native run |160 requests |
| Remote fixture mới |5 Auth,9 objects tối đa, đều exact-owned |
| Reviewer/model invocations |Tối đa3: preflight, một focused re-review nếu cần, final evidence review |
| Tool operations reviewer |30preflight,15re-review,30final; mọi lỗi/correction nằm trong các trần này |
| Application model/API evaluation |0 |
| Tổng thời gian execution mới |Hard cap7 giờ; native120 phút nằm trong7 giờ |

So với native4, cặp native4+lượt mới có trần98 cloud,6 Auth,9 objects; đây không phải tổng mọi campaign lịch sử của Day137. LocalAPI aggregate phải được đếm lại từ journal G0, không đoán. Các giới hạn reviewer cũ đã hết không được tái sử dụng. Native clock mới cần quyền mới, native4clock08:33:18.010Z→10:33:18.010Z không bị sửa.

Không giảm isolation hoặc biến canary thành một campaign riêng ngoài91 calls. Không tự bật full rerun thứhai nếu lượt native mới hỏng. Khi hết hardcap hoặc cùng failure tái diễn sau correction: lưu bằng chứng,cleanup,stop; không đổi label failure để xin thêm vòng tự động.

## 4. Thứ tự triển khai và cửa PASS

### G0 — Reconcile một lần, 20–30 phút

Owner:coordinator. Đọc raw checkpoint mới, R32, source8, native4/local10, quality receipt và authoritative roadmap. Không đọc lại toàn chat.

1. Tạo một worklist325 canonical/59 state cùng các gate T01…T05/V01…V04. Mỗirow có ID,role,state,oracle,source/config/environment,owner,evidence,status,nextaction.
2. Phân loại300/50 reuse thành valid/invalidated/needsreview bằng input hash và dependency impact. Chỉ rerun evidence bị ảnh hưởng; patch devdependency không tự vô hiệu mọi native proof nhưng phải có lý do reuse cụ thể.
3. Reconcile mandatory254 lịch sử với4 focusedDBsuite10 mới và full598: liệt kê exacttestIDs, conditional gate, skip. Nếu không đủ directDBproof cho một mandatorytest thì chạy chính suite đó trước cloud.
4. Đếm actualclaims native4,cleanup và remaining; lập approval/resource matrix mới. Backup dirty working files,không gitreset. Ghi deviation, protectedpath/hash và rollback.
5. Xác định ngay ai có authority ký early-security sign-off trong contract. Nếu cần human attestation thì chỉ người thật ký; không để đến cuối mới phát hiện prerequisite này.

**PASS G0:** Không còn blocker mơ hồ; mọi mục thiếu có testcase/file/oracle; budget và người ký sign-off rõ. Gate lịch sử và evidence đã FAIL giữ nguyên.

### G1 — Sửa trọn contract transport→journal→closer, 60–90 phút

1. Tách rõ hai contract:
   - Provider: firstverify200; replay400hoặc403 chỉ khi exactmachinecode otp_expired. Reject wrongcode,permission403,429,5xx,redirect,malformedJSON.
   - App: primary200; replay400 với codeAUTH_015/AUTH_017 theo existingoracle; không token/session/DB/TTLsideeffect mới.
2. `provider-response.mjs` trả structured validated result tối thiểu:HTTPstatus,machinecode,bodydigest,contractversion. Lưu từ Response.clone(); không consume bodySDK hoặc sửa HTTPstatus. Redact/allowlist, không ghi token/email/credential/rawsensitivebody.
3. Transport ghi binding từ response thật vào RESULT, cùngactionID/run/lane/slot/attempt/timestamp. Chỉ code+status không đủ nếu không gắn được đúng request/response. Giữ failure status và primaryerror riêng khỏi cleanuperror; thất bại phải latch và ngăn action kế.
4. Closer đọc providerbinding, kiểm status+code+digest/identity+time theo contract, nhưng giữ app400 và tokenidentity/session/JWT/TTL nguyên. Không dùng accepted=true của producer làm soleoracle.
5. Shared protocol schema chỉ tránh duplication; testexpected độc lập bằng immutable rawfixtures. Closer phải tự xác minh field/binding, không tin boolean tự khai.
6. Rà toàn affected caller bằng search400/403/auth-verify/otp_expired, không chỉ vá đúng dòngstacktrace. Giữ legacy400fixture và thêm403fixture để contract cảhai nhánh còn được bảo vệ.

**Red/green bắt buộc:** rawlocal10 replay403 phải bị currentcloser từ chối; correctedcloser phải chấp nhận hợp lệ mà vẫnrejectwrongcode. Controlledmutations: dropcodecheck,loosenapp400,swapaction/run/slot,replacebodydigest,omitTTLproof đều phải bị suite phát hiện. At-runsourcehash +command/exit lưu trước test. Không chỉnh expected theo actual.

**PASS G1:** transport+closer đồng ý cùng semantic contract, negative cases fail closed, red/green có bằng chứng. Production/API không đổi.

### G2 — Local toàn đường cuối, 30–45 phút

1. Lint,strictentryTS,existing232 regression cộng tests mới,0requiredskip. Không dùng targettestcount làm exitgate.
2. Kiểm riêng errorpropagation,finallycleanup,missingbinding,wrongstatus và cleanupfailure để đảm bảo originalfailure không bị che.
3. Một lượt33 journeys qua **Invoke-FinalCampaign.ps1→entry→producer→closer→cleanup**, SQL/Redis thật,SDKsynthetic mode explicit. Dùng403fixture ở đườngreplay và400compatibility ở focusedsuite.
4. Expect33 unique,54 localAPI,85 syntheticSDK/139 claims nếu callgraph chưa đổi; nếu instrumentation làm tăng calls phải giải trình trước run, không sửa counts để hợp thức kết quả.
5. Current runtimehelpers coverage đủfile, bốnmetric aggregate≥80%; không trộn sourceversion hoặc nói mọifile≥80 khi chỉaggregate đạt. Review các nhánh failure mới chưa cover riêng.
6. Cleanup,sourcehash,ports/process/readback và terminalexit0 đều phải đạt. Không viết patch khi writer đang dùng frozenversion.

**PASS G2:** current-source entrypoint chạy qua closer thật, không phải standaloneunit hoặc additiveclose sau một runnerexit1. Nếu cùng failure class tái diễn sau một correction đã thống nhất,stop trước cloud. Một lỗi mới khác failure class chỉ có một bounded correction trong tổng 7 giờ; không thử framework khác.

### G3 — Review trước chạy thật và freeze, 30–45 phút

Reviewer fresh-context/cùngmodel theo independent-review; không inheritedimplementationconversation. Packet có requirement,rawfailednative4/local10,currentdiff,positive/negative/redgreen,authority/callinventory,sourcebindings,không chỉ tác giả kết luận.

- Review trọng tâm: providerstatus/code binding,publicAPI unchanged,TTL/JWT/noeffect,secretredaction,failure/cleanup,originalcause,caps/sourceproof. Review cả producer→consumer, không chỉ một helper.
- Nếu findings: sửa đúng phạm vi,rerunaffectedchecks rồi tối đa một focusedre-review. Không tác giả tự dismiss hoặc nâng INCONCLUSIVE thànhPASS.
- Chuẩn bị packet gọn/đủ trước reviewer để không đốttoolcap vào broadreads. Nếu capacity unavailable,dừng review dispatch,không ngầm đổi model.
- Freeze toàn workingharness,SDK/config/source,reviewreceipt. Readiness chỉ READY_FOR_NATIVE_NOT_DAY_PASS. Native chưa bắt đầu khi review/authority/cleanup chưa đủ.

### G4 — Một campaign thật, tối đa120 phút

Project duy nhất`qeoowayxfqyhfcgnrfnv`. Không policy/bucket/schema mutation. RemoteAdmin chỉcho provisioning/readback/cleanup fixture đúng inventory; roleAPI vẫn chạy đúng usertoken, không thay bằng adminclient để lấyPASS.

| Lane | Journeys | Cloudcap ordinary/cleanup | APIcap | Ownedfixture |
|---|---:|---:|---:|---|
| Provider |15|32/13|80|5 Auth+2 objects |
| Photo |5|8/2|40|4 objects |
| Private |13|25/11|40|3 objects |
| Tổng |33|65/26=91|160|5 Auth+9 objects |

T0–10setup;10–40provider;40–55photo;55–85private;85–105 cleanup/validators;105–120freeze. Mộtclock và mộtguard; không request/setup/retry ngoài sổ. Freeze/cleanupreserve được bảo toàn.

- C011 anonymous là firstslice trong cùngcampaign, không thêmcanaryaccount/calls: providerfirst200→replay400/403otp_expired→app400→noeffect. Chạy verifier hẹp của slice ngay để phát hiện journal/closer mismatch trước bốnrolecòn lại; không dùng full33closer trên packet chưađủ.
- Chỉ chuyển lane khi requiredoracle và lifecycle preconditionsđạt. Các thuộc tính405/permission/network không tự retry thànhtokenexpired.
- Không sửa frozenrunner khi campaign đang chạy; nếu failure lưuactualstatus/redactedmachinecode/command/effect;cleanup và giữFAIL. No additionalfullcampaign tự động.
- BoundAuth/objectID ngay khi tạo, ghi durable trướcactiontiếp; uncertaincreate không được xóa bằng prefix phỏngđoán hoặc coi absent khôngbằngchứng làcleanupPASS.

**PASS G4:**25 canonical+9 state có native proof mới và cleanup, không promote synthetic. Native4 không được tái ghi thành PASS.

### G5 — Đóng toàn Day, 45–60 phút

1. Merge325 unique và59 unique từ reuse-valid và nativefinal. Mọi binding phải linkrole/resource/state,APIresponse,SQL/Redis/objecteffects và requiredprivacy.33 journeys không tự đổi thành34observations; stateAUTH có dedicatedassertion dùngC011+replay.
2. Chạy acceptancevalidator và cleanupprovenancevalidator độc lập. Positivefinalpacket phảiPASS; mutationnegative missingcase,duplicate,stalehash,wrongrole,missingSQL,syntheticnative,unclosedwriter,orphanresource,lateclosure phảiFAIL.
3. Reusebackendbuild/test/coverage/audit chỉ khi inputs tươngđương. Nếu dependency/source/config đổi,rerunaffectedgates. Moderate20 phải có documentedtriage; P0/P1/High/Critical unresolved=0.
4. Finalfresh-context review evidence/delta trong invocation thứba tốiđa; review native run khác gì bản đã freeze, source/data validity và325/59fullmatrix. Không dùng scopedTTLreport thaywholeDayreview.
5. Lập early-security sign-off đúngowner và security-delta checklistD113–126:auth/session/route/RLS/storage/privacy/flags/quota,triggerinvalidate,testphảirun,owner vàD138/147gate.
6. Chỉ khi mọi bắtbuộcPASS mới tạo finalgate/report; cập nhật ledger/roadmap/currentstatus cùngdecision. GiữR32 vàfailures. Roadmap tiếp **D113–126→D138–147→D127–129**; D138 cầnD126 PASS, không nhảy trực tiếp từ137sang138.

## 5. Matrix native phải đóng

Nămrole:anonymous,owner_adopter,outsider,shelter_A,shelter_B. Tênrole không tự quyếtđịnhquyền; oracle đãkhóa quyếtđịnh.

| Canonical | Số | Oracle chính |
|---|---:|---|
| C011 verifyemail |5|Sameprovideridentity,verifiedfalse→true,JWT/session/TTLvàreplaynoeffect |
| C053 uploadticket |5|Anon401/noeffect;allowedticket owner/key/expiry/DB/idempotency |
| C054 complete |5|Ownershipdeny;validsanitizerbytes/hash/dimensions,metadatastrip,stagingdelete,verifiedDB/idempotency |
| C060 reviewphoto |5|Anon401/REVIEW_005;authenticated201 đúngDTO/objectbytes/vet/user,noextraneousSQLeffect |
| Privateread |5|Owner/shelter_A200exactbytes;anon401;outsider/shelter_B404,deny khôngStorageeffect/cacheleak |

Chínstate giữnguyên IDs:PRIVATE_MEDIA:staging,verified,wrong_thread,nonmember,expired,revoked,direct_public_bypass,cleaned;AUTH:provider_verified. Mỗistate cóowningcase,trigger,expectedstatus/fields/effects,recovery/cleanup vàrawproof. Publicbypass phải requestURL/objectthật và chứngminh objectcòntồn tại/đọcđượcđúngquyền; không suy từbucketsetting.

## 6. DoD và lịch dự kiến

Ước lượng5–7 giờ làm tập trung khi provider/reviewer/quyền sẵn sàng; hardcap7 giờ cho lượt mới. Đây không phải lời hứaPASS tại một giờ cốđịnh. Không chờ ngầm quádeadline khiexternalblocked.

- [ ]325/325 canonical và59/59 state accepted,không chỉpendingreview.
- [ ]33finalnativejourneys đóng25 canonical+9 state,đúngidentity/role/privacy/noeffect.
- [ ]T01…T05/V01…V04 đều cóevidence,không required skip; toàn bộ mandatory DB inventory được đối chiếu.
- [ ]Productionquality/reusevalidity đầyđủ; noP0/P1/High/Criticalunresolved; Moderate dispositionminhbạch.
- [ ]Protocoltransport→closer RED/GREEN vàentrypointcuốiPASS trênfrozenversion.
- [ ]Acceptance+cleanupvalidators riêngđềuPASS;byte/hashstable,writersclosed,noownedresourceresidual.
- [ ]Independentpreflight/finalreview hoàn tất;khôngfindingsrequiredchưađóng,không tác giả ký thay reviewer.
- [ ]Earlysecuritysignoff vàD113–126deltachecklist đủ; gate/report/ledger/roadmap nhất quán.
- [ ]Khônghistoricalmutation,budgetreset,syntheticpromotion hoặc đổiAPIexpectedđểxanh.

## 7. Artifacts bàn giao và nguồn

Giữ một worklist và mộtworkingharness. Finalrun mới chỉ đượctạo sauG3; thấtbạigiữriêng. Deliverables:protocolcontract+tests,RED/GREEN,localentry/coverage,reviewreports,approvedbudget/ownership,33rawjourneys,325/59bindings,2validators,signoff/checklist,finalgate/report.

Raw anchors đãđọc khi lậpplan:

- `docs/management/gates/D137-SECURITY-PROGRESS-20261008-R32.json` vàroadmapsecurity2026-09-21(T01…T05/V01…V04).
- `output-evidence/security/day137/d137-full-closure-20261007/final-campaign-preflight-20261009/provider-status-correction-20261012/REPORT.md`,regression/lint vàlocal10campaign-close.stderr.log.
- Native4 cleanup/clock/terminal,dependency-correction/readiness,source8; `scripts/qa/day137/final-campaign/provider-photo-transport.mjs`,close.mjs98/112.

Không chạytest/cloud hoặc sửaimplementation trong lượtplan này. Khôngclaimindependentreview của plan. Testing-QE khiến plan thêmrequirement→oracle→effect mapping vàfullentry gate; không dùngunitcounts làmDoD. Retrospective: phòngngừa bằngsharedcontract+end-to-end403fixture trongrepo; không thêmglobalrule/personal memory trùnglặp.
