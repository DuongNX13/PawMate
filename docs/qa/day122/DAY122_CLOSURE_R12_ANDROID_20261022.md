# Day122 — R12: batch mới dừng đúng first failure

## Kết quả

R12 không hoàn tất batch6journeys. Auth thu2/5checkpoint được validate/ACK; checkpoint3 Register đã lưu PNG/request/window trước khi parser từ chối. Nămjourneys Vet,Health,Notifications,Rescue,AdoptionChat **NOT_RUN**. Không có journey mới đủ điều kiện PASS, không cộng responsive/TalkBack/system denominator. Day122 **BLOCKED**, Day123 **NOT_STARTED**, T003active.

## Nguyên nhân có bằng chứng

`native/tb-auth-360/runtime-result.json` giữ lỗi `Missing ime source`, driverexit1,firstfailure. Tại `3-register-empty-disabled-windows.txt:207`, Android có IME source nhưng chèn `visibleFrame=[0,2256][1080,2400]` giữa `frame` và `visible`; regex cũ yêu cầu hai trường đứng liền nên bỏ sót. Đây là **TEST_DEFECT parser**, không phải Android thiếuIME.

Còn một vấn đề độc lập: Flutter packet của Register ghi IME909physicalpx/303dp, PNG thấy keyboard, nhưng dumpsys lấy sau PNG ghi IMEvisible=false. Sửa regex thôi không thể làm capture này hợp lệ. Giữ guard exactmetrics, không bỏ hoặc thay Expected theo Actual. Cần proof local parser đúng và phát hiện mismatch, sau đó QA capture-stage phải chờ native metrics ổn định trong lượt retest riêng; không gọi replay là native PASS.

## Phạm vi, rollback và provenance

- Envelope35phút tính cả chuẩn bị:04:30Z–05:05Z22Oct2026;0build mới,1boot,tối đa6entries,0nativecorrection/model/API. Thực tế chỉ1entryAuth;dừng toànbatch khi lỗiđầu,không retry/resetbudget.
- Tái sử dụng APK173795201bytes/SHA2566d0dfa028c104a00d05f46c18fa83033711101288864c84d8ae55022d112b8bf.1334inputpins/45assets kiểm tra trướcdispatch,installedhashmatch. Mỗijourney cópmclear đúng QApackage trênread-onlyAVDđể bridge sạch;không externaluser data.
- API35 serial5556 software renderer,ownerreceipt và snapshot settings/display trước setup. Native04:38:30–04:39:13Z;restore/readback+ownedcleanupPASS04:39:17Z. SharedADB/AVDgốc/gate/protectedsource giữnguyên;R8INCONCLUSIVE không thayđổi.
- Fresh108NodePASS0FAIL0skip,coverageNode88.87%line/93.53%branch/77.78%function;4PSparsePASS. Không có fullapp/PScoverage,newbuild hoặc independentreview. LSPTypeScript/YAML/Biome unavailable,không install.

## Visual và diagnostics

BaPNGoriginal đượcxem;Onboarding endpointđầuContinue cắtbởi viewport nhưng sau scroll endpointvalidation cóContinue/Skip đầyđủ. Không tựkếtluận productbug từảnhscrollđầu. Register PNGvớiIME không đượcaccept vìmismatch;Backgầnstatusbar làobservation cầnretest,không xóafindingcũ hoặcclaimallclear. Patternscanfatal/ANR theo rawlog,khôngclaimfullDaydiagnostics;logcat intentionalownedstop exit1 giữrõ. Mọi fatalmatchnếu có phảihiệntrong diagnostics-validation,khôngbỏtheopackage.

## Trạng thái tiếp tục

R11nativeHomePet3/3 vẫn giữ nguyên. R12 scoped finalizer seal cả failure+NOT_RUN và cleanup/provenance riêng; rawcheckpoint3 không đượccộng vào2ACKed. Sau khi đóngR12, localparserfix phải cóactualfixtureRED/GREEN và guardmismatchtiếptụctừchối;không sửaproduction hoặc native retrytrongR12. Còn113responsive(including8stress),7genuineTalkBack,5system vàvisual/diagnosticgaps theo contract gốc.
