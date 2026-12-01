import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDirectory, "../../..");
const outputDirectory = path.join(root, "output-evidence", "day70");
const gatePath = path.join(
  root,
  "docs",
  "management",
  "gates",
  "D70-ENTRY-20260731.json",
);
const baselinePath = path.join(
  outputDirectory,
  "day70-backend-source-baseline.json",
);
fs.mkdirSync(outputDirectory, { recursive: true });

const normalize = (value) => value.replaceAll("\\", "/");
const sha256 = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");
const readJson = (relativePath) =>
  JSON.parse(
    fs
      .readFileSync(path.join(root, relativePath), "utf8")
      .replace(/^\uFEFF/u, ""),
  );
const inspect = (relativePath) => {
  const bytes = fs.readFileSync(path.join(root, relativePath));
  return { path: normalize(relativePath), bytes: bytes.length, sha256: sha256(bytes) };
};
const listFiles = (relativePath) =>
  fs
    .readdirSync(path.join(root, relativePath), { withFileTypes: true })
    .flatMap((entry) =>
      entry.isDirectory()
        ? listFiles(path.posix.join(normalize(relativePath), entry.name))
        : [path.posix.join(normalize(relativePath), entry.name)],
    );

const day69Exit = readJson("docs/management/gates/D69-EXIT-20260731.json");
const day69Results = readJson(
  "output-evidence/day69/day69-execution-results.json",
);
if (
  day69Exit.releaseGate !== "FAIL" ||
  day69Results.defects?.[0]?.id !== "D69-P1-001" ||
  day69Results.defects[0].status !== "OPEN"
) {
  throw new Error("Day 70 cannot open: D69-P1-001 is not the frozen open blocker.");
}

const sourceFiles = listFiles("backend/src")
  .sort()
  .map(inspect);
const sourceFingerprintSha256 = sha256(
  Buffer.from(
    sourceFiles
      .map((file) => `${file.sha256} ${file.bytes} ${file.path}`)
      .join("\n"),
    "utf8",
  ),
);
const baseline = {
  schemaVersion: 1,
  day: 70,
  status: "FROZEN",
  capturedAt: new Date().toISOString(),
  sourceRoot: "backend/src",
  sourceFileCount: sourceFiles.length,
  sourceFingerprintSha256,
  files: sourceFiles,
};
fs.writeFileSync(baselinePath, `${JSON.stringify(baseline, null, 2)}\n`, "utf8");

const gate = {
  schemaVersion: 1,
  gateId: "D70-ENTRY-20260731",
  day: 70,
  lane: "FIX/INTEGRATION",
  status: "PASS",
  openedAt: new Date().toISOString(),
  dependency: {
    day69Exit: inspect("docs/management/gates/D69-EXIT-20260731.json"),
    day69Results: inspect(
      "output-evidence/day69/day69-execution-results.json",
    ),
    blocker: "D69-P1-001",
    failedCases: [
      "TC-IMP-023-P",
      "TC-IMP-025-P",
      "TC-IMP-026-P",
      "TC-IMP-042-P",
      "TC-IMP-043-P",
    ],
  },
  sourceBaseline: {
    path: normalize(path.relative(root, baselinePath)),
    files: sourceFiles.length,
    sha256: sourceFingerprintSha256,
  },
  allowlist: {
    production: ["backend/src/infrastructure/prisma.ts"],
    tests: [
      "backend/tests/infrastructure.test.ts",
      "backend/tests/day70.prisma-transaction.integration.test.ts",
    ],
    support: [
      "scripts/ci/day70/**",
      "output-evidence/day70/**",
      "docs/qa/android/day70/**",
      "docs/engineering/day70_phase2_fix_retest_status.md",
      "docs/management/gates/D70-*.json",
      "docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md",
      "D:/My Playground/Knowledge log/knowledge_*.md",
    ],
  },
  denylist: [
    "mobile/**",
    "backend/prisma/**",
    "backend/package.json",
    "backend/package-lock.json",
    "all backend/src files except backend/src/infrastructure/prisma.ts",
  ],
  rollback: {
    productionFile: inspect("backend/src/infrastructure/prisma.ts"),
    testFile: inspect("backend/tests/infrastructure.test.ts"),
    rule:
      "Restore only allowlisted files to these entry hashes; never reset the dirty worktree.",
  },
  requiredProof: [
    "First-failure reproduction on portable PostgreSQL",
    "Real PostgreSQL regression for interactive transactions",
    "Focused Rescue/Adoption retest",
    "Backend full test/lint/build/audit",
    "Mobile full regression/analyze",
    "New exact APK build/install and five-case Android retest",
    "No data loss, permission leak, source drift, or leaked test secret",
  ],
  branch: execFileSync("git", ["branch", "--show-current"], {
    cwd: root,
    encoding: "utf8",
  }).trim(),
  head: execFileSync("git", ["rev-parse", "HEAD"], {
    cwd: root,
    encoding: "utf8",
  }).trim(),
  dirtyEntries: execFileSync("git", ["status", "--short"], {
    cwd: root,
    encoding: "utf8",
  })
    .split(/\r?\n/u)
    .filter(Boolean).length,
};
fs.writeFileSync(gatePath, `${JSON.stringify(gate, null, 2)}\n`, "utf8");
console.log(JSON.stringify({ gate: gate.status, blocker: "D69-P1-001", source: gate.sourceBaseline, allowlist: gate.allowlist }, null, 2));
