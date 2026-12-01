import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDirectory, "../../..");
const manifestPath = path.join(
  root,
  "output-evidence",
  "day69",
  "day69-evidence-manifest.json",
);
const validationPath = path.join(
  root,
  "output-evidence",
  "day69",
  "day69-manifest-validation.json",
);
const normalize = (value) => value.replaceAll("\\", "/");
const sha256 = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");
const listFiles = (relativePath) => {
  const absolutePath = path.join(root, relativePath);
  const stat = fs.statSync(absolutePath);
  if (stat.isFile()) return [normalize(relativePath)];
  return fs
    .readdirSync(absolutePath, { withFileTypes: true })
    .flatMap((entry) =>
      entry.isDirectory()
        ? listFiles(path.posix.join(normalize(relativePath), entry.name))
        : [path.posix.join(normalize(relativePath), entry.name)],
    );
};
const decodeText = (bytes) => {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) {
    return bytes.subarray(2).toString("utf16le");
  }
  return bytes.toString("utf8").replace(/^\uFEFF/u, "");
};

const explicitFiles = [
  "docs/qa/android/day69/day69_phase2_android_execution_report.md",
  "docs/qa/android/day69/day69_phase2_defect_list.md",
  "docs/management/gates/D69-ENTRY-20260730.json",
  "docs/management/gates/D69-EXIT-20260731.json",
];
const files = [
  ...listFiles("output-evidence/day69"),
  ...listFiles("scripts/ci/day69"),
  ...explicitFiles,
]
  .filter(
    (relativePath) =>
      !relativePath.endsWith("day69-evidence-manifest.json") &&
      !relativePath.endsWith("day69-manifest-validation.json") &&
      !relativePath.endsWith("day69-build-manifest.raw.txt"),
  )
  .sort();

const textExtensions = new Set([
  ".cjs",
  ".dart",
  ".json",
  ".md",
  ".mjs",
  ".ps1",
  ".txt",
  ".xml",
]);
const secretPatterns = [
  {
    id: "bearer-token",
    regex: /Bearer\s+[A-Za-z0-9._-]{20,}/giu,
  },
  {
    id: "jwt",
    regex: /eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/gu,
  },
  {
    id: "long-secret-assignment",
    regex:
      /(password|access[_-]?token|refresh[_-]?token)\s*[=:]\s*["'][^"']{12,}/giu,
  },
];
const findings = [];
const artifacts = files.map((relativePath) => {
  const bytes = fs.readFileSync(path.join(root, relativePath));
  const extension = path.extname(relativePath).toLowerCase();
  if (textExtensions.has(extension)) {
    const text = decodeText(bytes);
    for (const pattern of secretPatterns) {
      const count = [...text.matchAll(pattern.regex)].length;
      if (count > 0) {
        findings.push({ pattern: pattern.id, path: relativePath, count });
      }
    }
  }
  return {
    path: relativePath,
    bytes: bytes.length,
    sha256: sha256(bytes),
  };
});
const totalBytes = artifacts.reduce((total, artifact) => total + artifact.bytes, 0);
const manifest = {
  schemaVersion: 1,
  day: 69,
  status: findings.length === 0 ? "PASS" : "FAIL",
  releaseGate: "FAIL",
  generatedAt: new Date().toISOString(),
  baseline: {
    commit: "b882788d575afb46a021285b211d1cc4b7f2a3a8",
    branch: "feature/day40-rescue-create-20260723",
  },
  execution: {
    testcases: 63,
    passed: 58,
    failed: 5,
    openDefect: "D69-P1-001",
  },
  storage: {
    artifactCount: artifacts.length,
    totalBytes,
    containsTestDataOnly: true,
    passwordStored: false,
    tokenStored: false,
    redactionStatus: findings.length === 0 ? "PASS" : "FAIL",
    secretScanFindings: findings,
  },
  artifacts,
};
fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");

const frozenManifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const mismatches = frozenManifest.artifacts
  .map((artifact) => {
    const absolutePath = path.join(root, artifact.path);
    if (!fs.existsSync(absolutePath)) {
      return { path: artifact.path, reason: "MISSING" };
    }
    const bytes = fs.readFileSync(absolutePath);
    if (bytes.length !== artifact.bytes || sha256(bytes) !== artifact.sha256) {
      return { path: artifact.path, reason: "HASH_OR_SIZE_MISMATCH" };
    }
    return null;
  })
  .filter(Boolean);
const validation = {
  schemaVersion: 1,
  day: 69,
  status:
    frozenManifest.status === "PASS" && mismatches.length === 0
      ? "PASS"
      : "FAIL",
  validatedAt: new Date().toISOString(),
  manifest: {
    path: normalize(path.relative(root, manifestPath)),
    bytes: fs.statSync(manifestPath).size,
    sha256: sha256(fs.readFileSync(manifestPath)),
  },
  checkedArtifacts: frozenManifest.artifacts.length,
  mismatches,
};
fs.writeFileSync(
  validationPath,
  `${JSON.stringify(validation, null, 2)}\n`,
  "utf8",
);
console.log(
  JSON.stringify(
    {
      manifestStatus: manifest.status,
      validationStatus: validation.status,
      artifacts: artifacts.length,
      totalBytes,
      findings: findings.length,
      manifest: normalize(path.relative(root, manifestPath)),
      validation: normalize(path.relative(root, validationPath)),
    },
    null,
    2,
  ),
);
if (validation.status !== "PASS") process.exitCode = 1;
