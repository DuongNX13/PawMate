# Day 59 Preferences/privacy test matrix

| ID | Behavior | Evidence | Kết quả |
|---|---|---|---|
| D59-API-01 | Bốn route/method/owner auth/DTO giữ đúng locked contract | contract compatibility script + route tests | PASS |
| D59-DB-01 | Safe defaults, FK owner, version/check constraints, triggers, RLS | Supabase preflight/patch/postflight | PASS |
| D59-DB-02 | Update chỉ thành công với đúng expectedVersion | repository tests + cloud transactional smoke | PASS |
| D59-AUTH-01 | Thiếu bearer bị chặn trên cả bốn endpoint | parameterized route test 4/4 | PASS |
| D59-VAL-01 | Boolean/version/quiet-hours/unknown field invalid fail closed | service tests | PASS |
| D59-RULE-01 | Category off và quiet-hours qua nửa đêm chặn delivery | service tests | PASS |
| D59-RULE-02 | Privacy defaults truyền đúng cho create/comment/chat surfaces | service tests 3/3 | PASS |
| D59-MOB-01 | Mobile GET/PUT dùng bốn endpoint và expectedVersion | mobile API/provider tests | PASS |
| D59-MOB-02 | Provider account-scoped load/save; save lỗi giữ lastSuccessful để retry | mobile provider tests | PASS |
| D59-REG-01 | Full backend + mobile + analyze/build/lint/Prisma/audit | Day 59 verification | PASS |
