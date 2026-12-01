import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const sourcePath = path.join(scriptDirectory, "day57-generate-owner-delta.mjs");
const expectedSourceSha256 =
  "a00f280e316d7cb2c536e9d09b6b35a1420e5ac63860f885047f21421abecc64";
const sha256 = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");
const sourceBytes = fs.readFileSync(sourcePath);
const observedSourceSha256 = sha256(sourceBytes);
if (observedSourceSha256 !== expectedSourceSha256) {
  throw new Error(
    `Day 57 governance generator drifted: expected ${expectedSourceSha256}, got ${observedSourceSha256}.`,
  );
}
let runtimeSource = sourceBytes
  .toString("utf8")
  .replaceAll("day57", "day58")
  .replaceAll("Day57", "Day58")
  .replaceAll("Day 57", "Day 58")
  .replaceAll("day: 57", "day: 58")
  .replaceAll("DAY57", "DAY58");
const declaration =
  "const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));";
runtimeSource = runtimeSource.replace(
  declaration,
  `const scriptDirectory = ${JSON.stringify(scriptDirectory)};`,
);
const temporaryDirectory = fs.mkdtempSync(
  path.join(os.tmpdir(), "pawmate-day58-governance-"),
);
const temporaryScript = path.join(
  temporaryDirectory,
  "day58-generate-owner-delta.runtime.mjs",
);
try {
  fs.writeFileSync(temporaryScript, runtimeSource, "utf8");
  const result = spawnSync(
    process.execPath,
    [temporaryScript, ...process.argv.slice(2)],
    { cwd: path.resolve(scriptDirectory, "../../.."), stdio: "inherit" },
  );
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} finally {
  fs.rmSync(temporaryDirectory, { recursive: true, force: true });
}
