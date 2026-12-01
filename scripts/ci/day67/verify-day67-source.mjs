import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDirectory, "../../..");
const outputDirectory = path.join(root, "output-evidence", "day67");
const baselinePath = path.join(
  root,
  "output-evidence",
  "day66",
  "day66-mobile-source-manifest.json",
);
const resultPath = path.join(
  outputDirectory,
  "day67-mobile-source-revalidation.json",
);

const sha256 = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");
const listFiles = (relativePath) => {
  const absolutePath = path.join(root, relativePath);
  const stat = fs.statSync(absolutePath);
  if (stat.isFile()) return [relativePath.replaceAll("\\", "/")];
  return fs
    .readdirSync(absolutePath, { withFileTypes: true })
    .flatMap((entry) =>
      entry.isDirectory()
        ? listFiles(
            path.posix.join(relativePath.replaceAll("\\", "/"), entry.name),
          )
        : [path.posix.join(relativePath.replaceAll("\\", "/"), entry.name)],
    );
};

const baseline = JSON.parse(fs.readFileSync(baselinePath, "utf8"));
const files = [...new Set(baseline.sourceRoots.flatMap(listFiles))]
  .map((filePath) => {
    const bytes = fs.readFileSync(path.join(root, filePath));
    return { path: filePath, bytes: bytes.length, sha256: sha256(bytes) };
  })
  .sort((left, right) => left.path.localeCompare(right.path));
const fingerprint = sha256(
  Buffer.from(
    files
      .map((file) => `${file.sha256} ${file.bytes} ${file.path}`)
      .join("\n"),
    "utf8",
  ),
);
const baselineByPath = new Map(
  baseline.files.map((file) => [file.path, file]),
);
const currentByPath = new Map(files.map((file) => [file.path, file]));
const missing = baseline.files
  .filter((file) => !currentByPath.has(file.path))
  .map((file) => file.path);
const added = files
  .filter((file) => !baselineByPath.has(file.path))
  .map((file) => file.path);
const changed = files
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
  }));
const currentHead = execFileSync("git", ["rev-parse", "HEAD"], {
  cwd: root,
  encoding: "utf8",
}).trim();
const status =
  missing.length === 0 &&
  added.length === 0 &&
  changed.length === 0 &&
  fingerprint === baseline.sourceFingerprintSha256
    ? "PASS"
    : "FAIL";
const result = {
  schemaVersion: 1,
  day: 67,
  status,
  verifiedAt: new Date().toISOString(),
  baseline: "output-evidence/day66/day66-mobile-source-manifest.json",
  baselineCapturedAt: baseline.capturedAt,
  baseCommit: baseline.baseCommit,
  currentHead,
  baselineFingerprintSha256: baseline.sourceFingerprintSha256,
  currentFingerprintSha256: fingerprint,
  baselineFileCount: baseline.files.length,
  currentFileCount: files.length,
  missing,
  added,
  changed,
};
fs.mkdirSync(outputDirectory, { recursive: true });
fs.writeFileSync(resultPath, `${JSON.stringify(result, null, 2)}\n`);
console.log(JSON.stringify(result, null, 2));
if (status !== "PASS") process.exitCode = 1;
