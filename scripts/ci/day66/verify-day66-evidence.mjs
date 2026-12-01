import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDirectory, "../../..");
const outputDirectory = path.join(root, "output-evidence", "day66");
const manifestPath = path.join(outputDirectory, "day66-evidence-manifest.json");
const resultPath = path.join(
  outputDirectory,
  "day66-evidence-verification.json",
);
const sha256 = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const mismatches = [];
for (const entry of manifest.entries) {
  const absolutePath = path.join(root, entry.path);
  if (!fs.existsSync(absolutePath)) {
    mismatches.push({ path: entry.path, reason: "missing" });
    continue;
  }
  const bytes = fs.readFileSync(absolutePath);
  const actual = {
    bytes: bytes.length,
    sha256: sha256(bytes),
  };
  if (actual.bytes !== entry.bytes || actual.sha256 !== entry.sha256) {
    mismatches.push({
      path: entry.path,
      expected: { bytes: entry.bytes, sha256: entry.sha256 },
      actual,
    });
  }
}
const result = {
  status: mismatches.length === 0 && manifest.status === "PASS" ? "PASS" : "FAIL",
  verifiedAt: new Date().toISOString(),
  manifestCapturedAt: manifest.capturedAt,
  inputCount: manifest.entries.length,
  mismatchCount: mismatches.length,
  mismatches,
};
fs.writeFileSync(resultPath, `${JSON.stringify(result, null, 2)}\n`);
console.log(JSON.stringify(result, null, 2));
if (result.status !== "PASS") process.exitCode = 1;
