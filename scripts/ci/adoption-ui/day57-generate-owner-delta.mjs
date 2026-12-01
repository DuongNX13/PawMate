import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const sourcePath = path.join(scriptDirectory, "day56-generate-owner-delta.mjs");
const expectedSourceSha256 =
  "f835e74ea397a7c00335d1cc0c4f4dc68a2a1c1971fd99af148c91d8627c62a9";
const sha256 = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");
const sourceBytes = fs.readFileSync(sourcePath);
const observedSourceSha256 = sha256(sourceBytes);
if (observedSourceSha256 !== expectedSourceSha256) {
  throw new Error(
    `Day 56 governance generator drifted: expected ${expectedSourceSha256}, got ${observedSourceSha256}.`,
  );
}

let runtimeSource = sourceBytes
  .toString("utf8")
  .replaceAll("day56", "day57")
  .replaceAll("Day56", "Day57")
  .replaceAll("Day 56", "Day 57")
  .replaceAll("day: 56", "day: 57")
  .replaceAll("DAY56", "DAY57");

const declaration =
  "const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));";
runtimeSource = runtimeSource.replace(
  declaration,
  `const scriptDirectory = ${JSON.stringify(scriptDirectory)};`,
);
const temporaryDirectory = fs.mkdtempSync(
  path.join(os.tmpdir(), "pawmate-day57-governance-"),
);
const temporaryScript = path.join(
  temporaryDirectory,
  "day57-generate-owner-delta.runtime.mjs",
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
