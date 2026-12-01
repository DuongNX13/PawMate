import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDirectory, "../../..");
const outputDirectory = path.join(root, "output-evidence", "day66");
const outputPath = path.join(outputDirectory, "day66-mobile-source-manifest.json");

const sourceRoots = [
  "mobile/lib",
  "mobile/assets",
  "mobile/android/app/src",
  "mobile/android/app/build.gradle.kts",
  "mobile/android/build.gradle.kts",
  "mobile/android/settings.gradle.kts",
  "mobile/android/gradle.properties",
  "mobile/android/gradle/wrapper/gradle-wrapper.properties",
  "mobile/android/gradle/wrapper/gradle-wrapper.jar",
  "mobile/pubspec.yaml",
  "mobile/pubspec.lock",
  "mobile/config/day40-rescue-create-staging.json",
];

const sha256 = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");

const listFiles = (relativePath) => {
  const absolutePath = path.join(root, relativePath);
  if (!fs.existsSync(absolutePath)) {
    throw new Error(`Missing Day 66 build input: ${relativePath}`);
  }
  const stat = fs.statSync(absolutePath);
  if (stat.isFile()) return [relativePath];
  return fs
    .readdirSync(absolutePath, { withFileTypes: true })
    .flatMap((entry) => {
      const child = path.posix.join(
        relativePath.replaceAll("\\", "/"),
        entry.name,
      );
      return entry.isDirectory() ? listFiles(child) : [child];
    });
};

const files = [...new Set(sourceRoots.flatMap(listFiles))]
  .map((relativePath) => {
    const normalized = relativePath.replaceAll("\\", "/");
    const bytes = fs.readFileSync(path.join(root, normalized));
    return {
      path: normalized,
      bytes: bytes.length,
      sha256: sha256(bytes),
    };
  })
  .sort((left, right) => left.path.localeCompare(right.path));

const baseCommit = execFileSync("git", ["rev-parse", "HEAD"], {
  cwd: root,
  encoding: "utf8",
}).trim();
const status = execFileSync(
  "git",
  [
    "status",
    "--porcelain=v1",
    "--",
    "mobile/lib",
    "mobile/assets",
    "mobile/android",
    "mobile/pubspec.yaml",
    "mobile/pubspec.lock",
    "mobile/config/day40-rescue-create-staging.json",
  ],
  { cwd: root, encoding: "utf8" },
)
  .split(/\r?\n/)
  .filter(Boolean);

const fingerprintPayload = files
  .map((file) => `${file.sha256} ${file.bytes} ${file.path}`)
  .join("\n");
const manifest = {
  schemaVersion: 1,
  day: 66,
  status: "PASS",
  capturedAt: new Date().toISOString(),
  baseCommit,
  sourceFingerprintSha256: sha256(Buffer.from(fingerprintPayload, "utf8")),
  fileCount: files.length,
  sourceRoots,
  scopedGitStatus: status,
  files,
};

fs.mkdirSync(outputDirectory, { recursive: true });
fs.writeFileSync(outputPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(
  JSON.stringify(
    {
      status: manifest.status,
      baseCommit,
      sourceFingerprintSha256: manifest.sourceFingerprintSha256,
      fileCount: manifest.fileCount,
      scopedDirtyEntryCount: status.length,
      output: path.relative(root, outputPath).replaceAll("\\", "/"),
    },
    null,
    2,
  ),
);
