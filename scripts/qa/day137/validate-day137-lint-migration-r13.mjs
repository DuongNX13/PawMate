import fs from 'node:fs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
const root = process.cwd();
const out = 'output-evidence/security/day137/d137-completion-20261005-r13';
const before = JSON.parse(fs.readFileSync(`${out}/eslint-before.json`, 'utf8'));
const aliases = {
  '@typescript-eslint/ban-types': ['@typescript-eslint/no-empty-object-type', '@typescript-eslint/no-unsafe-function-type', '@typescript-eslint/no-wrapper-object-types'],
  '@typescript-eslint/no-var-requires': ['@typescript-eslint/no-require-imports'],
  '@typescript-eslint/no-loss-of-precision': ['no-loss-of-precision'],
  '@typescript-eslint/no-throw-literal': ['@typescript-eslint/only-throw-error'],
  '@typescript-eslint/lines-between-class-members': ['lines-between-class-members'],
};
const severity = v => ({ off: 0, warn: 1, error: 2 }[v?.[0]] ?? v?.[0] ?? 0);
const r = spawnSync(process.execPath, ['node_modules/eslint/bin/eslint.js', '--print-config', 'src/repositories/prisma-review-store.ts'], { cwd: `${root}/backend`, encoding: 'utf8' });
assert.equal(r.status, 0, r.stderr);
fs.writeFileSync(`${out}/eslint-after.json`, r.stdout);
const after = JSON.parse(r.stdout);
const mappings = Object.entries(before.rules).filter(([, v]) => severity(v) > 0).map(([rule, value]) => {
  const targets = aliases[rule] ?? [rule];
  for (const target of targets) assert(severity(after.rules[target]) >= severity(value), `WEAKENED:${rule}->${target}`);
  return { rule, before: value, targets: targets.map(name => ({ name, after: after.rules[name] })) };
});
const require = createRequire(`${root}/backend/package.json`);
const { Linter } = require('eslint');
const plugin = require('@typescript-eslint/eslint-plugin');
const engine = new Linter();
engine.defineParser('typescript', require('@typescript-eslint/parser'));
for (const [name, rule] of Object.entries(plugin.rules)) engine.defineRule(`@typescript-eslint/${name}`, rule);
const fixtures = [
  { id: 'explicit-any', text: 'const value: any = 1; export { value };', rule: '@typescript-eslint/no-explicit-any' },
  { id: 'throw-literal', text: "throw 'invalid';", rule: '@typescript-eslint/only-throw-error', typed: true },
  { id: 'unsafe-function-type', text: 'export type Callback = Function;', rule: '@typescript-eslint/no-unsafe-function-type' },
  { id: 'precision-loss', text: 'export const value = 9007199254740993;', rule: 'no-loss-of-precision' },
];
const results = [];
for (const fixture of fixtures.filter(f => !f.typed)) {
  const messages = engine.verify(fixture.text, { parser: 'typescript', parserOptions: { ecmaVersion: 2022, sourceType: 'module' }, rules: { [fixture.rule]: after.rules[fixture.rule] } });
  assert(messages.some(m => m.ruleId === fixture.rule), `NEGATIVE_NOT_REJECTED:${fixture.id}`);
  results.push({ id: fixture.id, rejectedBy: fixture.rule });
}
fs.writeFileSync(`${out}/lint-migration-validation.json`, JSON.stringify({ verdict: 'PASS_RULE_SEVERITY_AND_NEGATIVE_FIXTURES', mappings, fixtures: results, typedRules: 'resolved severity preserved; full source/test lint separately', wholeDayPass: false }, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ verdict: 'PASS', preserved: mappings.length, negativeFixtures: results.length }));
