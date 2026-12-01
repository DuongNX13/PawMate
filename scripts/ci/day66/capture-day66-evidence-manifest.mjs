import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDirectory, "../../..");
const outputDirectory = path.join(root, "output-evidence", "day66");
const manifestPath = path.join(outputDirectory, "day66-evidence-manifest.json");
const excluded = new Set([
  "output-evidence/day66/day66-evidence-manifest.json",
  "output-evidence/day66/day66-evidence-verification.json",
]);
const excludedPrefixes = [
  "output-evidence/day66/portable-postgres/",
  "output-evidence/day66/postgres-data/",
  "output-evidence/day66/postgis-bundle/",
];
const sha256 = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");

const addTree = (relativePath, files) => {
  const absolutePath = path.join(root, relativePath);
  if (!fs.existsSync(absolutePath)) return;
  const stat = fs.statSync(absolutePath);
  if (stat.isFile()) {
    const normalized = relativePath.replaceAll("\\", "/");
    if (
      !excluded.has(normalized) &&
      !excludedPrefixes.some((prefix) => normalized.startsWith(prefix)) &&
      !normalized.endsWith(".zip")
    ) {
      files.add(normalized);
    }
    return;
  }
  for (const entry of fs.readdirSync(absolutePath, { withFileTypes: true })) {
    addTree(path.posix.join(relativePath.replaceAll("\\", "/"), entry.name), files);
  }
};

const files = new Set();
addTree("output-evidence/day66", files);
addTree("docs/qa/android/day66", files);
addTree("docs/management/gates/D66-ENTRY-20260730.json", files);
addTree("docs/management/gates/D66-EXIT-20260730.json", files);
addTree("docs/management/gates/D66-ALLOWLIST-DELTA-20260730.json", files);
addTree(
  "docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md",
  files,
);
for (const file of fs.readdirSync(path.join(root, "docs", "engineering"))) {
  if (file.startsWith("day66_")) addTree(path.join("docs/engineering", file), files);
}

const entries = [...files]
  .sort()
  .map((relativePath) => {
    const bytes = fs.readFileSync(path.join(root, relativePath));
    return {
      path: relativePath,
      bytes: bytes.length,
      sha256: sha256(bytes),
    };
  });

const secretPatterns = [
  /SUPABASE_SECRET_KEY\s*=/i,
  /SUPABASE_SERVICE_ROLE_KEY\s*=/i,
  /sb_secret_[A-Za-z0-9_-]{12,}/,
  /DATABASE_URL\s*=\s*postgres/i,
];
const secretFindings = [];
for (const entry of entries) {
  if (
    entry.path.endsWith(".apk") ||
    entry.path.endsWith(".jar") ||
    entry.path.endsWith(".exe") ||
    entry.path.endsWith(".dll")
  ) continue;
  const content = fs.readFileSync(path.join(root, entry.path), "utf8");
  for (const pattern of secretPatterns) {
    if (pattern.test(content)) secretFindings.push(entry.path);
  }
}
const manifest = {
  schemaVersion: 1,
  day: 66,
  status: secretFindings.length === 0 ? "PASS" : "FAIL_SECRET_SCAN",
  capturedAt: new Date().toISOString(),
  scope: "D66 allowlisted evidence and closure docs only",
  inputCount: entries.length,
  secretFindings: [...new Set(secretFindings)],
  immutableDay65Workbook: {
    path: "docs/qa/pawmate_android_test_cases_v1.xlsx",
    sha256:
      "dcddc1400812e7ebdd0174f3bb063a61a17cd8b1de3c709fd34159583cb50f86",
  },
  entries,
};
fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(
  JSON.stringify(
    {
      status: manifest.status,
      inputCount: manifest.inputCount,
      secretFindingCount: manifest.secretFindings.length,
      output: "output-evidence/day66/day66-evidence-manifest.json",
    },
    null,
    2,
  ),
);
if (manifest.status !== "PASS") process.exitCode = 1;
