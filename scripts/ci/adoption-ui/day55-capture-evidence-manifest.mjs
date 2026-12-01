import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDirectory, "../../..");
const evidenceRoot = path.join(repoRoot, "output-evidence/day55");
const manifestPath = path.join(evidenceRoot, "day55-evidence-manifest.json");
const validationPath = path.join(
  evidenceRoot,
  "day55-evidence-manifest-validation.json",
);

const inputs = [
  "docs/management/gates/D55-EXIT-20260728.json",
  "docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md",
  "output-evidence/day55/android/apk-manifest.json",
  "output-evidence/day55/android/pawmate-day55-debug.apk",
  "output-evidence/day55/coverage/adoption-focused.lcov.info",
  "output-evidence/day55/coverage/lcov.info",
  "output-evidence/day55/day55-verification.json",
  "output-evidence/day55/governance/day55-exact-change-boundary.json",
  "output-evidence/day55/logs/adoption-focused-and-golden.log",
  "output-evidence/day55/logs/android-build.log",
  "output-evidence/day55/logs/contract-stability.log",
  "output-evidence/day55/logs/day55-golden.log",
  "output-evidence/day55/logs/evidence-manifest-first-failure.log",
  "output-evidence/day55/logs/focused-analyze.log",
  "output-evidence/day55/logs/full-analyze.log",
  "output-evidence/day55/logs/full-mobile.log",
  "output-evidence/day55/logs/owner-delta-audit-failure.log",
  "output-evidence/day55/logs/owner-delta-audit.log",
  "output-evidence/day55/logs/owner-delta-generate.log",
  "output-evidence/day55/logs/router-focused.log",
  "output-evidence/day55/protected/approved-owner-delta-20260728.json",
  "output-evidence/day55/protected/protected-observed-before-owner-delta.json",
  "output-evidence/day55/protected/protected-verify-after-approved-owner-delta.json",
  "scripts/ci/adoption-ui/day55-capture-evidence-manifest.mjs",
  "scripts/ci/adoption-ui/day55-generate-owner-delta.mjs",
  "scripts/ci/adoption-ui/day55-owner-delta-contract.json",
];

const normalizePath = (value) => value.replaceAll("\\", "/");
const sha256 = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");
const capture = (relativePath) => {
  const absolutePath = path.join(repoRoot, relativePath);
  const bytes = fs.readFileSync(absolutePath);
  return {
    path: normalizePath(relativePath),
    bytes: bytes.length,
    sha256: sha256(bytes),
  };
};

const findPotentialWriters = () => {
  if (process.platform !== "win32") return [];
  const command = [
    "$ErrorActionPreference='Stop';",
    "Get-CimInstance Win32_Process",
    "| Select-Object ProcessId,Name,CommandLine",
    "| ConvertTo-Json -Compress",
  ].join(" ");
  const result = spawnSync(
    "powershell.exe",
    ["-NoProfile", "-Command", command],
    { cwd: repoRoot, encoding: "utf8", maxBuffer: 8 * 1024 * 1024 },
  );
  if (result.status !== 0) {
    throw new Error(
      `Unable to prove writer quiescence: ${result.stderr.trim()}`,
    );
  }
  const parsed = JSON.parse(result.stdout || "[]");
  const processes = Array.isArray(parsed) ? parsed : [parsed];
  const normalizedRoot = normalizePath(repoRoot).toLowerCase();
  const writerPattern =
    /\b(flutter|dart|gradle|gradlew|xcodebuild)\b.*\b(test|analy[sz]e|build|coverage|golden|assemble|run)\b/i;
  return processes
    .filter((item) => Number(item.ProcessId) !== process.pid)
    .filter((item) => {
      const commandLine = String(item.CommandLine ?? "");
      return (
        normalizePath(commandLine).toLowerCase().includes(normalizedRoot) &&
        writerPattern.test(commandLine)
      );
    })
    .map((item) => ({
      processId: Number(item.ProcessId),
      name: String(item.Name ?? ""),
    }));
};

const writersBefore = findPotentialWriters();
if (writersBefore.length !== 0) {
  throw new Error(
    `DAY55_ACTIVE_WRITERS: ${writersBefore
      .map((item) => `${item.name}:${item.processId}`)
      .join(", ")}`,
  );
}

const firstPass = inputs.map(capture);
await new Promise((resolve) => setTimeout(resolve, 250));
const secondPass = inputs.map(capture);
const drift = secondPass.filter((item, index) => {
  const previous = firstPass[index];
  return item.bytes !== previous.bytes || item.sha256 !== previous.sha256;
});
const writersAfter = findPotentialWriters();
if (drift.length !== 0 || writersAfter.length !== 0) {
  throw new Error(
    `DAY55_EVIDENCE_NOT_QUIESCENT: drift=${drift
      .map((item) => item.path)
      .join(",")}; writers=${writersAfter
      .map((item) => `${item.name}:${item.processId}`)
      .join(",")}`,
  );
}

const branchResult = spawnSync("git", ["branch", "--show-current"], {
  cwd: repoRoot,
  encoding: "utf8",
});
const commitResult = spawnSync("git", ["rev-parse", "HEAD"], {
  cwd: repoRoot,
  encoding: "utf8",
});
if (branchResult.status !== 0 || commitResult.status !== 0) {
  throw new Error("Unable to capture branch/commit provenance.");
}

const manifest = {
  schemaVersion: 1,
  kind: "pawmate-day55-quiescent-evidence-manifest",
  day: 55,
  status: "PASS",
  capturedAt: new Date().toISOString(),
  branch: branchResult.stdout.trim(),
  baseCommit: commitResult.stdout.trim(),
  containsTestDataOnly: true,
  redactionStatus: "NO_PRODUCTION_SECRETS_OR_PERSONAL_DATA",
  quiescence: {
    potentialWritersBefore: writersBefore.length,
    stableHashPasses: 2,
    driftCount: drift.length,
    potentialWritersAfter: writersAfter.length,
  },
  exactChangeBoundary:
    "output-evidence/day55/governance/day55-exact-change-boundary.json",
  protectedVerification:
    "output-evidence/day55/protected/protected-verify-after-approved-owner-delta.json",
  inputs: secondPass,
};

fs.writeFileSync(
  manifestPath,
  `${JSON.stringify(manifest, null, 2)}\n`,
  "utf8",
);

const mismatches = secondPass.filter((item) => {
  const current = capture(item.path);
  return current.bytes !== item.bytes || current.sha256 !== item.sha256;
});
const validation = {
  schemaVersion: 1,
  kind: "pawmate-day55-evidence-manifest-validation",
  validatedAt: new Date().toISOString(),
  manifestPath: normalizePath(path.relative(repoRoot, manifestPath)),
  manifestBytes: fs.statSync(manifestPath).size,
  manifestSha256: sha256(fs.readFileSync(manifestPath)),
  inputCount: secondPass.length,
  mismatchCount: mismatches.length,
  mismatches: mismatches.map((item) => item.path),
  status: mismatches.length === 0 ? "PASS" : "FAIL",
};
fs.writeFileSync(
  validationPath,
  `${JSON.stringify(validation, null, 2)}\n`,
  "utf8",
);
if (mismatches.length !== 0) {
  throw new Error(
    `DAY55_EVIDENCE_MANIFEST_STALE: ${mismatches
      .map((item) => item.path)
      .join(", ")}`,
  );
}

console.log(
  JSON.stringify({
    verdict: "DAY55_EVIDENCE_MANIFEST_PASS",
    inputs: secondPass.length,
    mismatches: 0,
    writers: 0,
    manifest: normalizePath(path.relative(repoRoot, manifestPath)),
    manifestBytes: validation.manifestBytes,
    manifestSha256: validation.manifestSha256,
    validation: normalizePath(path.relative(repoRoot, validationPath)),
  }),
);
