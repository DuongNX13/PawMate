import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDirectory, "../../..");
const baselinePath = path.join(
  root,
  "output-evidence",
  "day66",
  "day66-mobile-source-manifest.json",
);
const resultPath = path.join(
  root,
  "output-evidence",
  "day67",
  "day67-blocker-allowlist-verification.json",
);
const allowedProductionChanges = new Set([
  "mobile/lib/features/pets/presentation/pet_detail_screen.dart",
]);
const expectedTestChanges = [
  "mobile/integration_test/day21_auth_home_pet_profile_gate_test.dart",
  "mobile/test/features/pets/pet_screens_day18_test.dart",
];
const sha256 = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");
const normalize = (value) => value.replaceAll("\\", "/");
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

const baseline = JSON.parse(fs.readFileSync(baselinePath, "utf8"));
const currentFiles = [...new Set(baseline.sourceRoots.flatMap(listFiles))]
  .map((filePath) => {
    const bytes = fs.readFileSync(path.join(root, filePath));
    return { path: filePath, bytes: bytes.length, sha256: sha256(bytes) };
  })
  .sort((left, right) => left.path.localeCompare(right.path));
const baselineByPath = new Map(
  baseline.files.map((file) => [file.path, file]),
);
const currentByPath = new Map(
  currentFiles.map((file) => [file.path, file]),
);
const missing = baseline.files
  .filter((file) => !currentByPath.has(file.path))
  .map((file) => file.path);
const added = currentFiles
  .filter((file) => !baselineByPath.has(file.path))
  .map((file) => file.path);
const changed = currentFiles
  .filter((file) => {
    const previous = baselineByPath.get(file.path);
    return (
      previous &&
      (previous.bytes !== file.bytes || previous.sha256 !== file.sha256)
    );
  })
  .map((file) => ({
    path: file.path,
    before: baselineByPath.get(file.path),
    after: file,
    allowed: allowedProductionChanges.has(file.path),
  }));
const unexpectedChanged = changed.filter((file) => !file.allowed);
const allowedChanged = changed.filter((file) => file.allowed);
const gitChangedTests = execFileSync(
  "git",
  ["diff", "--name-only", "--", ...expectedTestChanges],
  { cwd: root, encoding: "utf8" },
)
  .split(/\r?\n/u)
  .filter(Boolean)
  .map(normalize)
  .sort();
const expectedSorted = [...expectedTestChanges].sort();
const testChangesMatch =
  JSON.stringify(gitChangedTests) === JSON.stringify(expectedSorted);
const scopedDiffCheck = execFileSync(
  "git",
  [
    "diff",
    "--check",
    "--",
    ...allowedProductionChanges,
    ...expectedTestChanges,
  ],
  { cwd: root, encoding: "utf8" },
).trim();
const status =
  missing.length === 0 &&
  added.length === 0 &&
  unexpectedChanged.length === 0 &&
  allowedChanged.length === allowedProductionChanges.size &&
  allowedChanged.every((item) => allowedProductionChanges.has(item.path)) &&
  testChangesMatch &&
  scopedDiffCheck.length === 0
    ? "PASS"
    : "FAIL";
const result = {
  schemaVersion: 1,
  day: 67,
  status,
  verifiedAt: new Date().toISOString(),
  baseline: "output-evidence/day66/day66-mobile-source-manifest.json",
  baselineFileCount: baseline.files.length,
  currentFileCount: currentFiles.length,
  missing,
  added,
  allowedProductionChanges: [...allowedProductionChanges],
  allowedChanged,
  unexpectedChanged,
  expectedTestChanges: expectedSorted,
  gitChangedTests,
  testChangesMatch,
  scopedDiffCheck: scopedDiffCheck || "PASS",
  note:
    "The Day 66 aggregate source fingerprint is expected to change because one production file was explicitly authorized. All other 185 protected mobile source files remain unchanged.",
};
fs.writeFileSync(resultPath, `${JSON.stringify(result, null, 2)}\n`);
console.log(JSON.stringify(result, null, 2));
if (status !== "PASS") process.exitCode = 1;
