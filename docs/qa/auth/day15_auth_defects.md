# Day 15 - Auth Defect Ledger

## D15-AUTH-001 - Stale/expired session mo route bao ve

- Severity: `P0`.
- Status: `RESOLVED` (Day 16).
- Owner: `Day 16 - Auth/session`.
- Affected: launch gate, session restore, session expiry.
- Reproducibility: `2/2` bien the acceptance probe.

Preconditions va steps:

1. Dat `hasSeenOnboarding=true` va `hasActiveSession=true`.
2. Bien the A: secure session store khong co session.
3. Bien the B: secure session co refresh expiry trong qua khu.
4. Launch app va cho launch gate resolve.

Expected: xoa/trung hoa stale state va mo `/auth/login`.

Actual: ca hai bien the deu mo `/pets`.

Root cause da xac minh:

- `OnboardingGateScreen` chi doc hai boolean SharedPreferences.
- Tai `mobile/lib/features/onboarding/presentation/onboarding_gate_screen.dart:20-30`,
  `hasActiveSession=true` duoc tin tuong ma khong doc secure store va khong kiem
  tra expiry.

Evidence:

- `temp/proof/day15_20260714/day15-route-guard-probe.log`.
- Probe assertions tai
  `temp/proof/day15_20260714/diagnostics/day15_auth_route_guard_probe_test.dart`.

Day 16 acceptance:

- Launch gate chi vao protected flow khi secure session ton tai va con han.
- Stale preference bi clear/coherence-repair.
- Hai probe tren chuyen sang PASS va co regression test trong default suite.

Day 16 resolution evidence:

- Session lifecycle doc secure store, kiem tra access/refresh expiry va fail
  closed khi marker/session khong nhat quan.
- Regression tai
  `mobile/test/features/auth/auth_session_coordinator_test.dart` bao phu missing,
  expired, cold-process server validation, transient refresh failure va
  persistent cleanup failure.
- Backend access token gan voi server session qua claim `sid`; logout-all revoke
  session va protected API tu choi ca access token cu.
- Redis refresh rotation va logout/revoke la atomic; concurrent refresh chi co
  mot winner va refresh/logout race khong de lai session active. Proof tai
  `temp/proof/day16_20260715/auth-service-redis-concurrency-proof.log`.
- Android cold-start proof: guest bi chan tai Login; valid session duoc restore sau
  restart; logout xoa session va restart van o Login. Ket qua may doc duoc tai
  `temp/proof/day16_20260715/android/day16-final2-emulator-summary.json`.
- Client/server integration that tai
  `temp/proof/day16_20260715/auth-client-server-logout-integration-final4.log`.
- Focused Auth/Profile/Router: `68/68` pass tai
  `temp/proof/day16_20260715/auth-focused-final2.log`.

## D15-AUTH-002 - Protected route khong co redirect guard

- Severity: `P0`.
- Status: `RESOLVED` (Day 16).
- Owner: `Day 16 - Router/Auth`.
- Affected: `/pets` va cac route authenticated khac.
- Reproducibility: `1/1` acceptance probe.

Preconditions va steps:

1. User chua dang nhap va dang o Login.
2. Dieu huong/deep-link truc tiep toi `/pets`.

Expected: router redirect ve `/auth/login` va co the giu return URL.

Actual: `/pets` mo thanh cong.

Root cause da xac minh:

- `GoRouter` tai `mobile/lib/app/router/app_router.dart:29-68` khai bao route
  nhung khong co `redirect`/auth guard production.

Evidence:

- `temp/proof/day15_20260714/day15-route-guard-probe.log`.
- Probe assertion tai
  `temp/proof/day15_20260714/diagnostics/day15_auth_route_guard_probe_test.dart:48-64`.

Day 16 acceptance:

- Tat ca protected route dung mot guard thong nhat.
- Guest deep-link bi redirect; public Auth/Onboarding route khong loop.
- Co tests cho guest, valid session, expired session va logout transition.

Day 16 resolution evidence:

- `mobile/lib/app/router/app_router.dart` dung mot redirect guard cho moi route
  protected va giu `returnTo` noi bo hop le.
- `mobile/test/app/router/auth_route_guard_test.dart` bao phu guest, valid
  session, expired session va logout transition.
- `mobile/test/features/auth/auth_return_route_test.dart` chan absolute,
  protocol-relative, backslash va encoded slash destination; rejected route
  fallback ve `/pets`.
- Android proof voi initial route `/profile`: guest redirect ve Login; sau logout
  va cold restart van khong mo duoc Profile. Screenshot/XML va raw logcat nam tai
  `temp/proof/day16_20260715/android/`.
- Full mobile regression: `194` pass, `1` integration skip co chu dich tai
  `temp/proof/day16_20260715/full-mobile-coverage-final3.log`.

## Environment note - Public Supabase DNS

- Classification: external environment note, khong tinh la defect app Day 15.
- Observation: hostname Supabase public khong resolve tren may local
  (`ENOTFOUND`).
- Local emulator proof dung real PawMate backend + Prisma/PostgreSQL; proof
  launcher chi bo Supabase gateway config, khong sua production source va khong
  dung in-memory user store.
- Owner de kiem tra staging: Platform/Environment truoc release gate.
