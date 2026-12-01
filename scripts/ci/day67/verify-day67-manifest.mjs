import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDirectory, "../../..");
const manifestPath = path.join(
  root,
  "output-evidence",
  "day67",
  "day67-evidence-manifest.json",
);
const validationPath = path.join(
  root,
  "output-evidence",
  "day67",
  "day67-evidence-manifest-validation.json",
);
const sha256 = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const mismatches = [];
for (const expected of manifest.files) {
  const absolutePath = path.join(root, expected.path);
  if (!fs.existsSync(absolutePath)) {
    mismatches.push({ path: expected.path, reason: "MISSING" });
    continue;
  }
  const bytes = fs.readFileSync(absolutePath);
  const actual = { bytes: bytes.length, sha256: sha256(bytes) };
  if (actual.bytes !== expected.bytes || actual.sha256 !== expected.sha256) {
    mismatches.push({
      path: expected.path,
      reason: "HASH_OR_SIZE_MISMATCH",
      expected: { bytes: expected.bytes, sha256: expected.sha256 },
      actual,
    });
  }
}
const fingerprint = sha256(
  Buffer.from(
    manifest.files
      .map((file) => `${file.sha256} ${file.bytes} ${file.path}`)
      .join("\n"),
    "utf8",
  ),
);
const status =
  manifest.status === "PASS" &&
  mismatches.length === 0 &&
  fingerprint === manifest.validation.contentFingerprintSha256
    ? "PASS"
    : "FAIL";
const validation = {
  schemaVersion: 1,
  day: 67,
  status,
  verifiedAt: new Date().toISOString(),
  manifest: "output-evidence/day67/day67-evidence-manifest.json",
  manifestGeneratedAt: manifest.generatedAt,
  expectedFiles: manifest.files.length,
  verifiedFiles: manifest.files.length - mismatches.length,
  mismatches,
  expectedContentFingerprintSha256:
    manifest.validation.contentFingerprintSha256,
  actualContentFingerprintSha256: fingerprint,
};
fs.writeFileSync(validationPath, `${JSON.stringify(validation, null, 2)}\n`);
console.log(JSON.stringify(validation, null, 2));
if (status !== "PASS") process.exitCode = 1;
