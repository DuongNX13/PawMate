import assert from 'node:assert/strict';

// `pm list packages FILTER` is a substring search, not an exact lookup.
export function requireExactAndroidPackage(output, packageName) {
  assert(/^[a-z][\w]*(?:\.[a-z][\w]*)+$/.test(packageName), 'Invalid package ID');
  const rows = output.trim().split(/\r?\n/).filter(Boolean);
  assert(rows.every(row => /^package:[a-z][\w]*(?:\.[a-z][\w]*)+$/.test(row)),
    'Unexpected package-list output');
  const matches = rows.filter(row => row === `package:${packageName}`);
  assert.equal(matches.length, 1, 'Exactly one installed package identity required');
  return packageName;
}
