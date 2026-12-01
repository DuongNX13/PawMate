import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..', '..');
const relativePaths = [
  'output-evidence/day71/cross-cutting/TC-X-006/notification-unread-center-exact.png',
  'output-evidence/day71/cross-cutting/TC-X-006/notification-deeplink-rescue-exact.png',
  'output-evidence/day71/cross-cutting/TC-X-007/adopter-profile-allowed-exact.png',
];
const findings = relativePaths.map((relativePath) => {
  const absolutePath = path.resolve(root, relativePath);
  const day71Root = path.resolve(root, 'output-evidence', 'day71');
  if (!absolutePath.startsWith(`${day71Root}${path.sep}`)) {
    throw new Error(`Refusing out-of-scope artifact: ${absolutePath}`);
  }
  const bytes = fs.readFileSync(absolutePath);
  const utf16LeBom = bytes[0] === 0xff && bytes[1] === 0xfe;
  const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const validPng = bytes.subarray(0, 8).equals(pngSignature);
  if (!utf16LeBom || validPng) {
    throw new Error(
      `Refusing to remove artifact without the known PowerShell UTF-16 corruption signature: ${relativePath}`,
    );
  }
  fs.unlinkSync(absolutePath);
  return {
    path: relativePath,
    bytes: bytes.length,
    utf16LeBom,
    validPng,
    removed: !fs.existsSync(absolutePath),
  };
});

const result = {
  schemaVersion: 1,
  day: 71,
  status: findings.every((finding) => finding.removed) ? 'PASS' : 'FAIL',
  classification: 'EVIDENCE_HARNESS_BINARY_REDIRECTION',
  productDefect: false,
  validReplacementEvidence: [
    'notification-unread-center-exact.xml',
    'notification-deeplink-rescue-exact.xml',
    'adopter-profile-allowed-exact.xml',
  ],
  findings,
  handledAt: new Date().toISOString(),
};
fs.writeFileSync(
  path.join(
    root,
    'output-evidence',
    'day71',
    'day71-corrupt-png-classification.json',
  ),
  `${JSON.stringify(result, null, 2)}\n`,
  'utf8',
);
console.log(JSON.stringify(result, null, 2));
if (result.status !== 'PASS') process.exitCode = 1;
