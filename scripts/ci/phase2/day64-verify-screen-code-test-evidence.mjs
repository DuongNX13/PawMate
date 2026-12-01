import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDirectory, "../../..");
const csvPath = path.join(
  root,
  "docs/qa/phase2-regression/day64_phase2_screen_code_test_evidence.csv",
);
const outputPath = path.join(
  root,
  "output-evidence/day64/day64-screen-code-test-evidence-audit.json",
);

const parseCsvLine = (line) => {
  const values = [];
  let value = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if (character === '"') {
      if (quoted && line[index + 1] === '"') {
        value += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (character === "," && !quoted) {
      values.push(value);
      value = "";
    } else {
      value += character;
    }
  }
  values.push(value);
  return values;
};

const lines = fs
  .readFileSync(csvPath, "utf8")
  .trim()
  .split(/\r?\n/u)
  .map(parseCsvLine);
const headers = lines.shift();
const rows = lines.map((values) =>
  Object.fromEntries(headers.map((header, index) => [header, values[index]])),
);
const splitPaths = (value) =>
  value
    .split(";")
    .map((item) => item.trim())
    .filter(Boolean);
const missing = [];
for (const row of rows) {
  for (const [kind, value] of [
    ["code", row["Code path"]],
    ["test", row["Test path(s)"]],
    ["visual", row["Canonical visual test"]],
    ["evidence", row["Day64 evidence"]],
  ]) {
    for (const relativePath of splitPaths(value)) {
      if (!fs.existsSync(path.join(root, relativePath))) {
        missing.push({
          screenId: row["Screen ID"],
          kind,
          path: relativePath,
        });
      }
    }
  }
}
const result = {
  schemaVersion: 1,
  day: 64,
  denominator: 16,
  rowCount: rows.length,
  status: rows.length === 16 && missing.length === 0 ? "PASS" : "FAIL",
  codeTestEvidenceComplete:
    rows.length === 16 ? 16 - new Set(missing.map((item) => item.screenId)).size : 0,
  missingCount: missing.length,
  missing,
};
fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, `${JSON.stringify(result, null, 2)}\n`);
console.log(JSON.stringify(result, null, 2));
if (result.status !== "PASS") process.exitCode = 1;
