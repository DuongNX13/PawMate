import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDirectory, "../../..");
const day = Number(process.argv[2]);
if (!Number.isInteger(day) || day < 73 || day > 78) {
  throw new Error(
    "Usage: node scripts/ci/final-cycle/build-day-evidence-manifest.mjs <73..78>",
  );
}
const dayKey = `day${day}`;
const output = path.join(root, "output-evidence", dayKey);
const manifestPath = path.join(output, `${dayKey}-evidence-manifest.json`);
const validationPath = path.join(
  output,
  `${dayKey}-evidence-manifest-validation.json`,
);
const normalize = (value) => value.replaceAll("\\", "/");
const sha256 = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");
const walk = (absolutePath) => {
  if (!fs.existsSync(absolutePath)) return [];
  const stat = fs.statSync(absolutePath);
  if (stat.isFile()) return [absolutePath];
  return fs
    .readdirSync(absolutePath, { withFileTypes: true })
    .flatMap((entry) => walk(path.join(absolutePath, entry.name)));
};
const isManifestOutput = (absolutePath) =>
  absolutePath === manifestPath || absolutePath === validationPath;
const docCandidates = walk(path.join(root, "docs")).filter((absolutePath) => {
  const relative = normalize(path.relative(root, absolutePath)).toLowerCase();
  return (
    relative.includes(`/${dayKey}`) ||
    path.basename(relative).startsWith(`${dayKey}_`) ||
    path.basename(relative).startsWith(`d${day}-`)
  );
});
const candidates = [
  ...walk(output),
  ...walk(path.join(root, "scripts", "ci", dayKey)),
  ...walk(path.join(root, "scripts", "ci", "final-cycle")),
  ...docCandidates,
]
  .filter((absolutePath) => !isManifestOutput(absolutePath))
  .filter((absolutePath, index, items) => items.indexOf(absolutePath) === index)
  .sort((left, right) =>
    normalize(path.relative(root, left)).localeCompare(
      normalize(path.relative(root, right)),
    ),
  );
if (candidates.length === 0) {
  throw new Error(`No evidence found for Day ${day}.`);
}

const textExtensions = new Set([
  ".cjs",
  ".csv",
  ".dart",
  ".html",
  ".js",
  ".json",
  ".md",
  ".mjs",
  ".ps1",
  ".txt",
  ".xml",
  ".yaml",
  ".yml",
]);
const secretPatterns = [
  { id: "JWT", pattern: /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\./gu },
  { id: "BEARER", pattern: /\bBearer\s+[A-Za-z0-9._-]{20,}/gu },
  {
    id: "ACCESS_TOKEN_JSON",
    pattern: /"accessToken"\s*:\s*"(?!REDACTED)[^"]{10,}"/gu,
  },
];
const findings = [];
const formatFindings = [];
const entries = candidates.map((absolutePath) => {
  const bytes = fs.readFileSync(absolutePath);
  const relative = normalize(path.relative(root, absolutePath));
  const extension = path.extname(absolutePath).toLowerCase();
  if (extension === ".json") {
    try {
      JSON.parse(bytes.toString("utf8").replace(/^\uFEFF/u, ""));
    } catch (error) {
      formatFindings.push({
        path: relative,
        type: "INVALID_JSON",
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }
  if (extension === ".png") {
    const signature = bytes.subarray(0, 8);
    const expected = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
    if (!signature.equals(expected)) {
      formatFindings.push({ path: relative, type: "INVALID_PNG" });
    }
  }
  if (textExtensions.has(extension)) {
    const text = bytes.toString("utf8");
    for (const secretPattern of secretPatterns) {
      const matches = [...text.matchAll(secretPattern.pattern)];
      for (const match of matches) {
        findings.push({
          path: relative,
          pattern: secretPattern.id,
          offset: match.index,
        });
      }
    }
  }
  return { path: relative, bytes: bytes.length, sha256: sha256(bytes) };
});
const fingerprintSha256 = sha256(
  Buffer.from(
    entries
      .map((entry) => `${entry.sha256} ${entry.bytes} ${entry.path}`)
      .join("\n"),
    "utf8",
  ),
);
const exitPath = path.join(
  root,
  "docs",
  "management",
  "gates",
  `D${day}-EXIT-20260731.json`,
);
const exit = fs.existsSync(exitPath)
  ? JSON.parse(fs.readFileSync(exitPath, "utf8").replace(/^\uFEFF/u, ""))
  : null;
const status =
  exit?.status === "PASS" &&
  findings.length === 0 &&
  formatFindings.length === 0
    ? "PASS"
    : "FAIL";
const manifest = {
  schemaVersion: 1,
  day,
  status,
  capturedAt: new Date().toISOString(),
  exitGate: exit
    ? normalize(path.relative(root, exitPath))
    : `MISSING_D${day}_EXIT`,
  files: entries.length,
  totalBytes: entries.reduce((sum, entry) => sum + entry.bytes, 0),
  fingerprintSha256,
  secretFindings: findings,
  formatFindings,
  entries,
};
fs.mkdirSync(output, { recursive: true });
fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

const hashMismatches = entries
  .map((entry) => {
    const absolutePath = path.join(root, entry.path);
    if (!fs.existsSync(absolutePath)) {
      return { path: entry.path, type: "MISSING" };
    }
    const bytes = fs.readFileSync(absolutePath);
    const actual = {
      bytes: bytes.length,
      sha256: sha256(bytes),
    };
    if (actual.bytes !== entry.bytes || actual.sha256 !== entry.sha256) {
      return { path: entry.path, expected: entry, actual };
    }
    return null;
  })
  .filter(Boolean);
const validationStatus =
  status === "PASS" && hashMismatches.length === 0 ? "PASS" : "FAIL";
const validation = {
  schemaVersion: 1,
  day,
  status: validationStatus,
  validatedAt: new Date().toISOString(),
  manifest: normalize(path.relative(root, manifestPath)),
  manifestBytes: fs.statSync(manifestPath).size,
  manifestSha256: sha256(fs.readFileSync(manifestPath)),
  filesChecked: entries.length,
  hashMismatches,
  secretFindings: findings.length,
  formatFindings: formatFindings.length,
  exitGateStatus: exit?.status ?? "MISSING",
};
fs.writeFileSync(validationPath, `${JSON.stringify(validation, null, 2)}\n`);
console.log(JSON.stringify(validation, null, 2));
if (validationStatus !== "PASS") process.exitCode = 1;
