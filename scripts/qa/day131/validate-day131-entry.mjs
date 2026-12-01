import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../../..');
const gate = JSON.parse(fs.readFileSync(path.join(root, 'docs/management/gates/D131-ENTRY-20260921.json'), 'utf8'));
const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const hash = relativePath => sha256(fs.readFileSync(path.join(root, relativePath)));
const errors = [];
const check = (condition, message) => { if (!condition) errors.push(message); };

check(gate.gate_id === 'D131-ENTRY-20260921', 'wrong gate ID');
check(gate.day === 131 && gate.decision === 'IN_PROGRESS', 'Day 131 is not IN_PROGRESS');
check(gate.dependency?.decision === 'PASS', 'dependency is not PASS');
check(hash(gate.dependency.path) === gate.dependency.sha256, 'Day 130 dependency hash drifted');
check(hash(gate.decision_contract.path) === gate.decision_contract.sha256, 'DEC-03 contract hash drifted');
check(hash(gate.baseline.path) === gate.baseline.sha256, 'baseline hash drifted');
check(gate.authorization?.live_secret_rotation === false, 'live secret rotation must remain unauthorized');
check(gate.authorization?.cloud_or_deployment_mutation === false, 'cloud/deployment mutation must remain unauthorized');
check(Array.isArray(gate.required_validations) && gate.required_validations.length === 4, 'validation denominator is not four');

const result = { gate: gate.gate_id, verdict: errors.length === 0 ? 'PASS' : 'FAIL', errors };
console.log(JSON.stringify(result, null, 2));
if (errors.length > 0) process.exitCode = 1;

