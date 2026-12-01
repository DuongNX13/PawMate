import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDirectory, "../../..");
const outputDirectory = path.join(root, "output-evidence", "day69");
const baselinePath = path.join(
  outputDirectory,
  "day69-mobile-source-baseline.json",
);
const outputPath = path.join(
  outputDirectory,
  "day69-source-input-verification.json",
);

const normalize = (value) => value.replaceAll("\\", "/");
const sha256 = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");
const readJson = (absolutePath) =>
  JSON.parse(fs.readFileSync(absolutePath, "utf8").replace(/^\uFEFF/u, ""));
const inspectFile = (relativePath) => {
  const absolutePath = path.join(root, relativePath);
  if (!fs.existsSync(absolutePath)) {
    return { path: relativePath, exists: false, bytes: null, sha256: null };
  }
  const bytes = fs.readFileSync(absolutePath);
  return {
    path: relativePath,
    exists: true,
    bytes: bytes.length,
    sha256: sha256(bytes),
  };
};
const listFiles = (relativePath) => {
  const absolutePath = path.join(root, relativePath);
  if (!fs.existsSync(absolutePath)) return [];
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

const baseline = readJson(baselinePath);
const currentFiles = [...new Set(baseline.sourceRoots.flatMap(listFiles))].sort();
const baselineByPath = new Map(baseline.files.map((file) => [file.path, file]));
const currentByPath = new Map(
  currentFiles.map((relativePath) => [relativePath, inspectFile(relativePath)]),
);

const added = currentFiles.filter((relativePath) => !baselineByPath.has(relativePath));
const removed = baseline.files
  .map((file) => file.path)
  .filter((relativePath) => !currentByPath.has(relativePath));
const modified = baseline.files
  .map((file) => file.path)
  .filter((relativePath) => {
    const current = currentByPath.get(relativePath);
    const frozen = baselineByPath.get(relativePath);
    return (
      current &&
      (current.bytes !== frozen.bytes || current.sha256 !== frozen.sha256)
    );
  });

const immutableInputs = [
  {
    path: "docs/qa/pawmate_android_test_cases_v1.xlsx",
    expectedSha256:
      "dcddc1400812e7ebdd0174f3bb063a61a17cd8b1de3c709fd34159583cb50f86",
  },
  {
    path: "output-evidence/day65/day65-workbook-data.json",
    expectedSha256:
      "a40f2d3b5a08f6f229e1a71e02932ba7675e25ea911a5a177d966577af68dcc1",
  },
  {
    path:
      "output-evidence/day67/pawmate-day67-blocker-fixed-android-test-debug.apk",
    expectedSha256:
      "522315fd92b1fc6916ff1824533418c6f6991d36a6fd446e0aeef4e1fdb37f6e",
  },
].map((entry) => {
  const actual = inspectFile(entry.path);
  return {
    ...actual,
    expectedSha256: entry.expectedSha256,
    status:
      actual.exists && actual.sha256 === entry.expectedSha256 ? "PASS" : "FAIL",
  };
});

const sourceFingerprintSha256 = sha256(
  Buffer.from(
    [...currentByPath.values()]
      .sort((left, right) => left.path.localeCompare(right.path))
      .map((file) => `${file.sha256} ${file.bytes} ${file.path}`)
      .join("\n"),
    "utf8",
  ),
);
const status =
  added.length === 0 &&
  removed.length === 0 &&
  modified.length === 0 &&
  immutableInputs.every((item) => item.status === "PASS")
    ? "PASS"
    : "FAIL";

const result = {
  schemaVersion: 1,
  day: 69,
  status,
  capturedAt: new Date().toISOString(),
  rule:
    "Day 69 is a TEST lane. Production mobile source and immutable test inputs must not change after entry freeze.",
  source: {
    baselinePath: normalize(path.relative(root, baselinePath)),
    expectedFileCount: baseline.sourceFileCount,
    actualFileCount: currentFiles.length,
    expectedFingerprintSha256: baseline.sourceFingerprintSha256,
    actualFingerprintSha256: sourceFingerprintSha256,
    added,
    removed,
    modified,
  },
  immutableInputs,
};

fs.writeFileSync(outputPath, `${JSON.stringify(result, null, 2)}\n`, "utf8");
console.log(JSON.stringify(result, null, 2));
if (status !== "PASS") process.exitCode = 1;
