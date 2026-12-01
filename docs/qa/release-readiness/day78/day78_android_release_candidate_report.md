# Day 78 — Android Release Build và Release Candidate Sign-off

- Status: **PASS / G8 PASS (INTERNAL ANDROID RC)**
- Open P0/P1/P2/harness: **0/0/0/0**
- Production rollout: **OUT OF SCOPE / NOT CLAIMED**

## Release artifacts

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| APK | 61563571 | `ad939b1cbdb8efa35ba8622a3305d5a440948911ae53e19920eb14e434570b61` |
| AAB | 48959024 | `0c9d10bdca76a9bd81fa688cdebe39effd49fe8525497490b5326774c0a86111` |

- Package/version: `com.pawmate.pawmate_mobile` / `1.0.0+1`.
- APK và AAB dùng cùng RC certificate `6254ea78b88a621237934ab30b25aca73f5bfa510c78124f0c60196a3d478ed2`.
- Certificate subject: `CN=PawMate Android RC, OU=Release Candidate, O=PawMate, L=Ho Chi Minh City, ST=Ho Chi Minh, C=VN`; Android Debug identity: **false**.
- Signing secret ở ngoài repo, password DPAPI-protected, ACL inheritance protected; evidence không chứa plaintext password.

## Production configuration

- API: `https://pawmate-api-yteu.onrender.com`; live health HTTP 200.
- Rescue browse/create: **false/false**; QA-only defines: **0**.
- Release build không có signing values đã fail-closed và không sinh artifact mới.

## Android RC verification

- Fresh API 35 install/launch: PASS; package non-debuggable.
- Cold start 2640 ms (threshold 8000 ms).
- PSS 58.27 MiB (threshold 512 MiB).
- Screenshot/UI tree PASS; plugin error/fatal-ANR/credential patterns: 0/0/0.
- Không login, không gọi write journey, không mutation cloud; emulator teardown PASS.

## Final regression

- Flutter 660 pass + 1 intentional skip; coverage 84.48%; hit-test warning 0.
- Backend 348 pass + 10 configured skip.
- Analyze, lint, build, Prisma validate và production dependency audit đều PASS.

Hai release P1 và bốn harness finding đã CLOSED; historical first failures được giữ immutable.
