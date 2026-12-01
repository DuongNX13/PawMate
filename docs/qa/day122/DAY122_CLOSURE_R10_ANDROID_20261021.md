# Day122 — R10 Android canary: dừng ở bootstrap

**Kết quả: FAIL_TEST_DEFECT; Day122 BLOCKED, Day123 NOT_STARTED.**

## Kết quả đã xác minh

- Envelope được duyệt: 45 phút tổng từ 15:32:19 đến 16:17:19 (+07), một QA build,
  một emulator boot, một native entry tối đa; không correction/retry native.
- Preflight: 108 Node tests PASS, 0 skip; ba PowerShell file parse PASS.
- QA build thành công, exit 0, capture PASS. APK: 173.795.201 bytes,
  SHA-256 `6d0dfa028c104a00d05f46c18fa83033711101288864c84d8ae55022d112b8bf`.
- Emulator được tạo lúc 15:38:54; helper lỗi ngay sau Start-Process vì không resolve
  được `Get-FileHash`, trước khi lưu owner receipt và trước Setup.
- Build: 1; boot: 1; native entry: 0; screenshot/checkpoint: 0/3; correction: 0.
  Không cài APK lên emulator, không chạy driver, không có TalkBack/product proof.
- Coordinator và launcher đều exit 1; lỗi được giữ nguyên, không retry để lấy xanh.

## Nguyên nhân và giới hạn kết luận

Đã xác định điểm hỏng trực tiếp: `DeviceCanary.ps1` tạo emulator **trước** khi tính
hash cấu hình và ghi owner. Khi `Get-FileHash` không resolve, owner.json không được
tạo; khối finally của coordinator chỉ cleanup khi owner.json tồn tại nên bỏ sót
process vừa tạo. Đây là lỗi bootstrap/cleanup của harness, không phải lỗi UI,
frame-ID, GPS hoặc TalkBack.

Một PowerShell mới ở cùng máy resolve được Get-FileHash từ
Microsoft.PowerShell.Utility. Vì vậy chưa chứng minh nguyên nhân sâu của lookup
thất bại trong scope coordinator đã kết thúc; không quy kết thiếu module hoặc sửa
toolchain theo phỏng đoán. Parse và 108 test hiện có không bao phủ đường bootstrap
thực này. Bản frame-ID chưa được kiểm chứng native trong R10.

## Cleanup ngoại lệ có bằng chứng

Không dùng RestoreStop với một owner giả. Script cleanup riêng đọc coordinator
identity đã lưu, đối chiếu process cha/con thực, PID, creation time, executable,
command line, serial và chủ sở hữu cổng. Xác định root 28652, qemu 34880 là con của
coordinator 36280, đúng API35/5556/read-only/no-snapshot; sau đó chỉ gửi console
kill tới emulator-5556. Command exit 0.

Đã đọc lại: cả hai process, serial và cổng 5556/5557 vắng mặt; cấu hình AVD khớp
baseline; ADB dùng chung được giữ. Setup chưa được dispatch nên không có lệnh
đổi display/settings/permissions của lane. Không có settings baseline/readback;
**không claim restore settings PASS**. Cleanup verdict chỉ là
`PASS_OWNED_RESOURCE_CLEANUP_ONLY` cho process do R10 tạo, không sửa kết luận
cleanup INCONCLUSIVE lịch sử của R8.

## Bảo toàn và phần còn thiếu

852 protected files, source-copy/build pins, gate gốc và historical manifest được
finalizer kiểm tra lại. Không sửa production Flutter, backend, router/flags,
navigation/icon, lockfile, SRS hoặc Supabase. Không sửa gate Day122 gốc.

Không phát sinh responsive/TalkBack acceptance: 113 responsive, 7 TalkBack thật,
5 supplemental system-permission proofs, stress/visual severity và diagnostics
vẫn chưa đủ. Không tính build hoặc local tests thành product PASS.

## Bước tiếp theo chính xác

Trước mọi lượt Android mới, bootstrap cần test local với Start-Process giả:
dependency/hash phải hoàn tất trước spawn; owner identity phải được lưu ngay sau
spawn và cleanup phải có đường an toàn cho lỗi serialization. Phải chứng minh
đường thiếu dependency/ghi receipt lỗi không để orphan và lưu full ErrorRecord.
Không đổi driver hoặc tăng timeout. Đây là việc cần làm tiếp, **chưa được sửa
hoặc nghiệm thu trong R10**. R10 dừng tại first failure theo envelope, không tự
boot lại dù native entry chưa sử dụng.

Artifacts trong `output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r10`:
coordinator logs/result, build receipts/APK, preowner-cleanup ownership/command/
validation, acceptance-validation, cleanup-provenance-validation và manifest.

Quality limits: TypeScript LSP không có; dùng Node syntax/tests cho JS hẹp, không
cài global tool. Không chạy lại Flutter full regression/coverage do production
không đổi; không claim CI, independent review hoặc toàn app security PASS.
Backend audit ở lượt local trước có 20 moderate/0 high/critical, không phải audit
mới. Không upload raw evidence; finalizer chỉ scan credential patterns hữu hạn.

Rule retrospective: lỗi này thuộc quy tắc sẵn có “capture rollback/ownership
trước thay đổi, fail closed và cleanup dù setup lỗi”. Nên đưa oracle vào test
bootstrap, không thêm permanent rule/memory trùng lặp.
