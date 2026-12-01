import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const sourcePath = path.join(
  scriptDirectory,
  "day54-generate-owner-delta.mjs",
);
const expectedSourceSha256 =
  "05ebf1ac2bf73a45ab9159fc2c7b73ac2280a5270add87b91d62145e3f9aea58";
const sha256 = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");

const sourceBytes = fs.readFileSync(sourcePath);
const observedSourceSha256 = sha256(sourceBytes);
if (observedSourceSha256 !== expectedSourceSha256) {
  throw new Error(
    `Day 54 governance generator drifted: expected ${expectedSourceSha256}, got ${observedSourceSha256}. Review before carrying it into Day 56.`,
  );
}

let runtimeSource = sourceBytes
  .toString("utf8")
  .replaceAll("day54", "day56")
  .replaceAll("Day54", "Day56")
  .replaceAll("Day 54", "Day 56")
  .replaceAll("day: 54", "day: 56")
  .replaceAll("DAY54", "DAY56");

const originalDirectoryDeclaration =
  "const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));";
const fixedDirectoryDeclaration = `const scriptDirectory = ${JSON.stringify(
  scriptDirectory,
)};`;
if (!runtimeSource.includes(originalDirectoryDeclaration)) {
  throw new Error("Unable to bind the Day 56 runtime to the source directory.");
}
runtimeSource = runtimeSource.replace(
  originalDirectoryDeclaration,
  fixedDirectoryDeclaration,
);

const originalScopeSelection =
  /  const statusEntries = gitStatusEntries\(\);\r?\n  const scopedEntries = statusEntries\.filter\(\(entry\) =>\r?\n    isInDay56Scope\(contract, entry\.path\),\r?\n  \);/;
const carryForwardAwareScopeSelection = `  const statusEntries = gitStatusEntries();
  const allScopedEntries = statusEntries.filter((entry) =>
    isInDay56Scope(contract, entry.path),
  );
  const priorBoundary = readJson(
    resolveRepoPath(contract.priorExactChangeBoundary),
  );
  const priorByPath = new Map(
    priorBoundary.changes.map((change) => [change.path, change]),
  );
  const scopedEntries = allScopedEntries.filter((entry) => {
    const current = buildExactChangeBoundary([entry])[0];
    const previous = priorByPath.get(entry.path);
    return (
      previous === undefined ||
      current.changeType !== previous.changeType ||
      current.afterSha256 !== previous.afterSha256
    );
  });`;
if (!originalScopeSelection.test(runtimeSource)) {
  throw new Error(
    "Unable to inject the Day 55 exact-boundary carry-forward filter.",
  );
}
runtimeSource = runtimeSource.replace(
  originalScopeSelection,
  carryForwardAwareScopeSelection,
);

const temporaryDirectory = fs.mkdtempSync(
  path.join(os.tmpdir(), "pawmate-day56-governance-"),
);
const temporaryScript = path.join(
  temporaryDirectory,
  "day56-generate-owner-delta.runtime.mjs",
);

try {
  fs.writeFileSync(temporaryScript, runtimeSource, "utf8");
  const result = spawnSync(
    process.execPath,
    [temporaryScript, ...process.argv.slice(2)],
    {
      cwd: path.resolve(scriptDirectory, "../../.."),
      stdio: "inherit",
    },
  );
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} finally {
  fs.rmSync(temporaryDirectory, { recursive: true, force: true });
}
