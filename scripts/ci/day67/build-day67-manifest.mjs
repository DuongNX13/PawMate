import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDirectory, "../../..");
const evidenceRoot = path.join(root, "output-evidence", "day67");
const manifestName = "day67-evidence-manifest.json";
const validationName = "day67-evidence-manifest-validation.json";
const manifestPath = path.join(evidenceRoot, manifestName);
const textExtensions = new Set([
  ".json",
  ".log",
  ".md",
  ".txt",
  ".xml",
  ".yaml",
  ".yml",
]);
const secretPatterns = [
  {
    id: "BEARER_TOKEN",
    pattern: /Bearer\s+[A-Za-z0-9._~+/-]{20,}={0,2}/giu,
  },
  {
    id: "JWT",
    pattern:
      /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/gu,
  },
  {
    id: "SERVICE_ROLE_ASSIGNMENT",
    pattern:
      /\b(?:SUPABASE_SERVICE_ROLE_KEY|SUPABASE_ANON_KEY|PAWMATE_E2E_PASSWORD)\s*[:=]\s*["']?[^\s"',}]+/giu,
  },
  {
    id: "PRIVATE_KEY",
    pattern: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/gu,
  },
];

const normalize = (value) => value.replaceAll("\\", "/");
const sha256 = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");
const walk = (directory) =>
  fs
    .readdirSync(directory, { withFileTypes: true })
    .flatMap((entry) => {
      const absolutePath = path.join(directory, entry.name);
      return entry.isDirectory() ? walk(absolutePath) : [absolutePath];
    });

const findings = [];
const jsonFailures = [];
const invalidPngs = [];
const files = walk(evidenceRoot)
  .filter(
    (absolutePath) =>
      ![manifestName, validationName].includes(path.basename(absolutePath)),
  )
  .map((absolutePath) => {
    const bytes = fs.readFileSync(absolutePath);
    const relativePath = normalize(path.relative(root, absolutePath));
    const extension = path.extname(absolutePath).toLowerCase();
    if (
      extension === ".png" &&
      bytes.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a"
    ) {
      invalidPngs.push(relativePath);
    }
    if (extension === ".json") {
      try {
        JSON.parse(bytes.toString("utf8").replace(/^\uFEFF/u, ""));
      } catch (error) {
        jsonFailures.push({
          path: relativePath,
          message: error instanceof Error ? error.message : String(error),
        });
      }
    }
    if (textExtensions.has(extension)) {
      const text = bytes.toString("utf8");
      for (const secretPattern of secretPatterns) {
        const count = [...text.matchAll(secretPattern.pattern)].length;
        if (count > 0) {
          findings.push({
            path: relativePath,
            pattern: secretPattern.id,
            count,
          });
        }
      }
    }
    return {
      path: relativePath,
      bytes: bytes.length,
      sha256: sha256(bytes),
    };
  })
  .sort((left, right) => left.path.localeCompare(right.path));

const contentFingerprintSha256 = sha256(
  Buffer.from(
    files
      .map((file) => `${file.sha256} ${file.bytes} ${file.path}`)
      .join("\n"),
    "utf8",
  ),
);
const status =
  findings.length === 0 &&
  jsonFailures.length === 0 &&
  invalidPngs.length === 0
    ? "PASS"
    : "FAIL";
const manifest = {
  schemaVersion: 1,
  day: 67,
  status,
  generatedAt: new Date().toISOString(),
  commit: "b882788d575afb46a021285b211d1cc4b7f2a3a8",
  classification:
    "DAY67_PHASE1_ORIGINAL_AND_POST_EXECUTION_BLOCKER_CLOSURE_ANDROID_EVIDENCE",
  containsTestDataOnly: true,
  redactionStatus: findings.length === 0 ? "PASS" : "FAIL",
  validation: {
    files: files.length,
    bytes: files.reduce((sum, file) => sum + file.bytes, 0),
    pngFiles: files.filter((file) => file.path.endsWith(".png")).length,
    invalidPngs,
    jsonFiles: files.filter((file) => file.path.endsWith(".json")).length,
    jsonFailures,
    secretFindings: findings,
    contentFingerprintSha256,
  },
  sourcePolicy: {
    rawFailureEvidencePreserved: true,
    originalExitGatePreserved: true,
    blockerClosureRecordedAsAddendum: true,
    supersededOperatorCapturesMayRemainForAudit: true,
    claimsUseOnlyPathsBoundByDay67ExecutionResults: true,
    noRealEmailAddressOrLocationRequired: true,
    syntheticEmailDomain: "pawmate.test",
  },
  files,
};
fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(
  JSON.stringify(
    {
      status,
      manifest: normalize(path.relative(root, manifestPath)),
      validation: manifest.validation,
    },
    null,
    2,
  ),
);
if (status !== "PASS") process.exitCode = 1;
