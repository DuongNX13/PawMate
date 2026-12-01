import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../..",
);
const output = path.join(root, "output-evidence", "day77");
const readJson = (relativePath) =>
  JSON.parse(fs.readFileSync(path.join(root, relativePath), "utf8"));
const sha256 = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");

const day76Exit = readJson("docs/management/gates/D76-EXIT-20260731.json");
const day76Manifest = readJson(
  "output-evidence/day76/day76-evidence-manifest-validation.json",
);
const day76Baseline = readJson(
  "output-evidence/day76/day76-production-source-baseline.json",
);
const day76Entry = readJson("docs/management/gates/D76-ENTRY-20260731.json");
const day68Exit = readJson("docs/management/gates/D68-EXIT-20260730.json");
if (
  day76Exit.status !== "PASS" ||
  day76Exit.releaseGate !== "PASS" ||
  day76Manifest.status !== "PASS" ||
  day76Exit.productDefects.openP0 !== 0 ||
  day76Exit.productDefects.openP1 !== 0
) {
  throw new Error("Day 76 is not a clean dependency for Day 77.");
}
const expectedFindings = ["D67-P2-002", "D67-HARNESS-001"];
for (const finding of expectedFindings) {
  if (!day68Exit.deferredNonblocking.includes(finding)) {
    throw new Error(`Missing historical final-stabilization finding ${finding}.`);
  }
}
const files = day76Baseline.files.map((file) => {
  const bytes = fs.readFileSync(path.join(root, file.path));
  return { path: file.path, bytes: bytes.length, sha256: sha256(bytes) };
});
const fingerprint = sha256(
  Buffer.from(
    files.map((file) => `${file.sha256} ${file.bytes} ${file.path}`).join("\n"),
  ),
);
if (fingerprint !== day76Baseline.sourceFingerprintSha256) {
  throw new Error("Production source drifted after Day 76.");
}
const openedAt = new Date().toISOString();
const branch = execFileSync("git", ["branch", "--show-current"], {
  cwd: root,
  encoding: "utf8",
}).trim();
const head = execFileSync("git", ["rev-parse", "HEAD"], {
  cwd: root,
  encoding: "utf8",
}).trim();
const baseline = {
  schemaVersion: 1,
  day: 77,
  status: "FROZEN",
  capturedAt: openedAt,
  branch,
  head,
  sourceRoots: day76Baseline.sourceRoots,
  sourceFileCount: files.length,
  sourceFingerprintSha256: fingerprint,
  files,
};
const gate = {
  schemaVersion: 1,
  gateId: "D77-ENTRY-20260731",
  day: 77,
  lane: "FIX/INTEGRATION/GATE_PREP",
  status: "PASS",
  openedAt,
  objective:
    "Close the two remaining non-blocking Day 67 findings, then run final full automated regression, coverage, Android critical journeys and assemble the release-candidate evidence pack.",
  dependency: {
    exit: "docs/management/gates/D76-EXIT-20260731.json",
    status: day76Exit.status,
    releaseGate: day76Exit.releaseGate,
    manifestValidation: day76Manifest.status,
    openP0: day76Exit.productDefects.openP0,
    openP1: day76Exit.productDefects.openP1,
  },
  findingsToClose: [
    {
      id: "D67-P2-002",
      type: "PRODUCT_P2",
      title: "Vet result count can contradict rendered fallback cards",
      owner: "Day 77",
    },
    {
      id: "D67-HARNESS-001",
      type: "HARNESS_P2",
      title: "320x568 login golden taps an offscreen CTA",
      owner: "Day 77",
    },
  ],
  exactInputBuild: day76Entry.exactBuild,
  sourceBaseline: {
    path: "output-evidence/day77/day77-production-source-baseline.json",
    files: files.length,
    sha256: fingerprint,
  },
  productAllowlist: [
    "mobile/lib/features/vets/application/vet_finder_session_provider.dart",
  ],
  testAllowlist: [
    "mobile/test/features/vets/vet_finder_session_provider_test.dart",
    "mobile/test/features/vets/vet_screens_test.dart",
    "mobile/test/visual/phase1_entry_golden_test.dart",
    "mobile/test/visual/goldens/day13/p1-02-login-error-320x568.png",
  ],
  evidenceAllowlist: [
    "scripts/ci/day77/**",
    "scripts/ci/final-cycle/**",
    "output-evidence/day77/**",
    "docs/qa/release-readiness/day77/**",
    "docs/engineering/day77_final_stabilization_status.md",
    "docs/management/gates/D77-*.json",
    "docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md",
  ],
  denylist: [
    "backend/src/**",
    "backend/prisma/**",
    "mobile/pubspec.lock",
    "backend/package-lock.json",
    "output-evidence/day65/**",
    "output-evidence/day66/**",
    "output-evidence/day67/**",
    "output-evidence/day68/**",
    "output-evidence/day69/**",
    "output-evidence/day70/**",
    "output-evidence/day71/**",
    "output-evidence/day72/**",
    "output-evidence/day73/**",
    "output-evidence/day74/**",
    "output-evidence/day75/**",
    "output-evidence/day76/**",
  ],
  requiredVerification: [
    "Focused regression proves both historical findings closed",
    "No visual golden warning and no unapproved golden drift",
    "Full Flutter test with line coverage >=80%",
    "Full backend coverage plus lint/build/Prisma/audit PASS",
    "Fresh Android API 35 adoption plus five integration journeys PASS",
    "Final synthetic cleanup, source allowlist, defect ledger and manifest PASS",
  ],
  stopConditions: [
    "Stop if any production change is outside the exact one-file allowlist.",
    "Stop if any P0/P1 remains open.",
    "Do not open Day 78 until D77 exit and evidence manifest validation PASS.",
    "Do not claim release signing or G8 in Day 77.",
  ],
  branch,
  head,
  iosVoiceOver: "G4C_OUT_OF_SCOPE",
};
fs.mkdirSync(output, { recursive: true });
fs.writeFileSync(
  path.join(output, "day77-production-source-baseline.json"),
  `${JSON.stringify(baseline, null, 2)}\n`,
);
fs.writeFileSync(
  path.join(root, "docs", "management", "gates", "D77-ENTRY-20260731.json"),
  `${JSON.stringify(gate, null, 2)}\n`,
);
console.log(
  JSON.stringify(
    {
      status: "PASS",
      sourceFiles: files.length,
      fingerprint,
      findingsToClose: expectedFindings,
      productAllowlist: gate.productAllowlist,
    },
    null,
    2,
  ),
);
