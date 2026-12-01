import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../../..');
const gateRelativePath = 'docs/management/gates/D130-SECURITY-EXIT-20260921.json';
const gatePath = path.join(root, gateRelativePath);
const validationPath = path.join(root, 'output-evidence/security/day-130/D130-SECURITY-EXIT-20260921-validation.json');
const gate = JSON.parse(fs.readFileSync(gatePath, 'utf8'));
const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const errors = [];

const assert = (condition, message) => {
  if (!condition) errors.push(message);
};
const portIsReleased = port => new Promise(resolve => {
  const socket = net.createConnection({ host: '127.0.0.1', port });
  const finish = released => {
    socket.removeAllListeners();
    socket.destroy();
    resolve(released);
  };
  socket.setTimeout(750, () => finish(true));
  socket.once('connect', () => finish(false));
  socket.once('error', () => finish(true));
});

assert(gate.schema_version === '1.0', 'unsupported_schema_version');
assert(gate.gate_id === 'D130-SECURITY-EXIT-20260921', 'gate_id_mismatch');
assert(gate.day === 130, 'day_mismatch');
assert(gate.decision === 'PASS', 'decision_not_pass');
assert(gate.dependency?.decision === 'PASS', 'dependency_not_pass');
assert(gate.canonical_run?.run_id === 'run-20260921-145048-r9', 'canonical_run_mismatch');
assert(gate.canonical_run?.production_target_used === false, 'production_target_not_false');
assert(gate.canonical_run?.env_local_target_used === false, 'env_local_not_false');
assert(gate.canonical_run?.real_user_data_present === false, 'real_user_data_not_false');
assert(Object.keys(gate.validations ?? {}).length === 4, 'validation_denominator_mismatch');
assert(Object.values(gate.validations ?? {}).every(value => value === 'PASS'), 'validation_not_pass');
assert(gate.inventory?.http_routes === 63, 'route_count_mismatch');
assert(gate.inventory?.prisma_models === 28, 'model_count_mismatch');
assert(gate.inventory?.owned_control_rows === 116, 'control_count_mismatch');
assert(gate.inventory?.planned_cases?.total === 416, 'case_count_mismatch');
assert(gate.integrity?.protected_files_checked === 1259, 'protected_file_count_mismatch');
assert(gate.integrity?.protected_changes === 0, 'protected_changes_nonzero');
assert(gate.integrity?.runtime_or_cloud_mutations === 0, 'runtime_or_cloud_mutations_nonzero');
assert(gate.next?.day === 131 && gate.next?.status === 'READY_NOT_STARTED', 'next_day_contract_mismatch');

const artifactEntries = Object.entries(gate.artifacts ?? {});
assert(artifactEntries.length === 13, 'artifact_denominator_mismatch');
const artifactResults = [];
for (const [id, proof] of artifactEntries) {
  const absolutePath = path.join(root, proof.path ?? '');
  if (!fs.existsSync(absolutePath)) {
    errors.push(`artifact_missing:${id}`);
    artifactResults.push({ id, path: proof.path, verdict: 'FAIL', reason: 'missing' });
    continue;
  }
  const bytes = fs.readFileSync(absolutePath);
  const actual = { bytes: bytes.length, sha256: sha256(bytes) };
  const pass = actual.bytes === proof.bytes && actual.sha256 === proof.sha256;
  if (!pass) errors.push(`artifact_hash_or_size_mismatch:${id}`);
  artifactResults.push({ id, path: proof.path, expected: { bytes: proof.bytes, sha256: proof.sha256 }, actual, verdict: pass ? 'PASS' : 'FAIL' });
}

const ports = [31300, 55432, 56379];
const portResults = [];
for (const port of ports) portResults.push({ port, released: await portIsReleased(port) });
assert(portResults.every(item => item.released), 'one_or_more_owned_ports_listening');

const validation = {
  gate: gateRelativePath,
  validated_at: new Date().toISOString(),
  verdict: errors.length === 0 ? 'PASS' : 'FAIL',
  checks: {
    schema_and_decision: errors.every(error => !['unsupported_schema_version', 'gate_id_mismatch', 'day_mismatch', 'decision_not_pass'].includes(error)),
    dependency: !errors.includes('dependency_not_pass'),
    exact_denominators: !errors.some(error => error.endsWith('_count_mismatch') || error.endsWith('_denominator_mismatch')),
    no_production_or_cloud_mutation: !errors.some(error => error.includes('production_target') || error.includes('env_local') || error.includes('runtime_or_cloud')),
    no_real_user_data: !errors.includes('real_user_data_not_false'),
    artifact_hashes: artifactResults.every(item => item.verdict === 'PASS'),
    owned_ports_released: portResults.every(item => item.released),
  },
  artifact_results: artifactResults,
  port_results: portResults,
  errors,
};

fs.writeFileSync(validationPath, `${JSON.stringify(validation, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({ gate: gate.gate_id, verdict: validation.verdict, artifactCount: artifactResults.length, ports: portResults, errors }, null, 2));
if (validation.verdict !== 'PASS') process.exitCode = 1;
