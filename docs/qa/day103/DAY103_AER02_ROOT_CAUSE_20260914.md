# Day 103 — AER-02 root-cause comparison

## Kết luận

Failure của `closure-20260914-1010-r3/AER-02-c4` được phân loại **DATA_OR_ENV_FAILURE trên clone API35**, không phải bằng chứng product defect.

## Chuỗi sự kiện lượt lỗi

1. `11:28:19.524`: picker bắt đầu GPS.
2. `11:28:19.918`: service chuyển sang `acquiringPosition`.
3. Khoảng `11:28:20`: `adb emu geo fix 106.7009 10.7769` trả `OK`.
4. Không có event `gps provider received location` mới và không có `D103_PICKER_GPS_RESULT`.
5. `11:28:26.529`: Android `system_server` ghi `Watchdog: WAITED_UNTIL_PRE_WATCHDOG`.
6. `11:28:26.914`: ActivityManager bắt đầu dump `/data/anr/anr_2026-09-14-11-28-26-896` cho PID system_server 641.
7. UI root sau đó không còn ổn định; screencap kéo dài khoảng 56 giây và pull thất bại `Input/output error`.

`dumpsys location` có fixture ở `last location`, nhưng event log chỉ ghi lần provider thực sự nhận/deliver cũ lúc `11:26:09`, không có delivery mới sau lệnh inject lúc `11:28:20`. Vì vậy không thể dùng `geo fix = OK` hoặc last-location cache làm bằng chứng app đã nhận vị trí.

## So với lượt từng thành công

- `deviation-20260907/aer02-gps-cold`: picker trả fixture sau 4218 ms.
- `lifecycle-20260907-r1/aer02-gps`: request granted trả fixture sau 3671 ms acquisition.
- Hai lượt thành công đều có `D103_PICKER_GPS_RESULT`; lượt hiện tại dừng ở `acquiringPosition` và đồng thời có pre-watchdog hệ thống.

## Quyết định

- Không sửa production GPS/picker từ failure này.
- Không retry tiếp trên clone đã phát pre-watchdog.
- Một lượt acceptance mới phải preflight system_server bằng minimal provider canary và loại clone ngay nếu không xuất hiện provider receive/deliver event sau injection.
- AER-02 và Day103 addendum vẫn không PASS; Day104 chưa được mở.

## Evidence

- Current: `output-evidence/ui-v033-v034-runtime/day-103/android-emulator/closure-20260914-1010-r3/AER-02-c4/logcat.txt`, `location.txt`, `commands.json`, `result.json`.
- Known-good: `output-evidence/ui-v033-v034-runtime/day-103/android-emulator/deviation-20260907/aer02-gps-cold/logcat.txt` và `lifecycle-20260907-r1/aer02-gps/logcat.txt`.
