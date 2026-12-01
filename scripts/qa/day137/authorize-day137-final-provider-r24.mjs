import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

// Test-only authority record. The human reply and the preceding exact-scope
// question are retained verbatim; no broader authority is inferred.
const root = path.resolve(import.meta.dirname, '../../..');
const old = 'output-evidence/security/day137/d137-final-provider-controls-20261006-r24';
const target = old + '-authorized';
const read = p => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const ref = p => { const b = fs.readFileSync(path.join(root, p)); return { path: p, bytes: b.length, sha256: createHash('sha256').update(b).digest('hex') }; };
const verify = r => assert.deepEqual(ref(r.path), r, 'ARTIFACT_DRIFT');
const freeze = read(old + '/freeze-validation.json');
verify(freeze.manifest); read(freeze.manifest.path).files.forEach(verify);
const c = read(old + '/contract.json'), e = read(old + '/envelope.json');
c.refs.forEach(verify);
read('output-evidence/security/day137/d137-completion-20261005-r13/source-manifest.json').files.forEach(verify);
assert.equal(e.authorityStatus, 'PENDING_EXACT_SCOPE');
assert.equal(e.budgetInitialized, false);
assert.equal(e.project, 'qeoowayxfqyhfcgnrfnv');
assert.equal(e.cloudCallsMax, 45); assert.equal(e.runtimeCallsMax, 80); assert.equal(e.runtimeMinutesMax, 60);
assert(!fs.existsSync(path.join(root, target)), 'FRESH_AUTHORIZED_CONTROL_REQUIRED');
assert(!fs.existsSync(path.join(root, 'output-evidence/security/day137', c.runId)), 'FRESH_RUN_REQUIRED');
fs.mkdirSync(path.join(root, target));
const write = (name, value) => fs.writeFileSync(path.join(root, target, name), JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
const approval = {
  schemaVersion: 1, capturedAt: new Date().toISOString(), source: 'direct human reply in this conversation',
  humanReply: 'tiếp tục hoàn thành Day 137 đi',
  precedingQuestion: 'Bước tiếp theo cần quyền tạo Auth fixture mới, ngoài phạm vi ảnh test đã duyệt. Bạn xác nhận một lượt trên qeoowayxfqyhfcgnrfnv: tối đa 45 cloud calls, 80 API local, 60 phút gồm cleanup, tạo tối đa 5 tài khoản tổng hợp không gửi email và 2 ảnh test, chỉ xóa fixture do lượt này tạo; không đổi policy/config/dữ liệu có sẵn; tối đa một correction mỗi loại lỗi, mọi failed call tính budget?',
  interpretation: 'Proceed directive directly replies to the single exact-scope confirmation question; authorization limited to that scope.',
  project: e.project, cloudCallsMax: 45, runtimeCallsMax: 80, runtimeMinutesMax: 60,
  maximumOwnedAuthAccounts: 5, maximumOwnedStorageObjects: 2,
  cleanupReserveCalls: 13, correctionCyclesMaxPerFailureClass: 1,
  prohibited: c.prohibited, oldPendingControlPreserved: true, oldR23BudgetReopened: false,
  fullDay137Acceptance: false,
};
write('authority-approval.json', approval);
const approvalRef = ref(target + '/authority-approval.json');
write('envelope.json', { ...e, authorityStatus: 'APPROVED_EXACT_SCOPE', authorityApproval: approvalRef });
write('contract.json', { ...c, authorityStatus: 'APPROVED_EXACT_SCOPE', authorityApproval: approvalRef, refs: [...c.refs, approvalRef] });
write('authorization-validation.json', {
  verdict: 'APPROVED_SINGLE_EXACT_SCOPE_NOT_DAY_ACCEPTANCE',
  oldEnvelope: ref(old + '/envelope.json'), oldFreeze: ref(old + '/freeze-validation.json'),
  approval: approvalRef, contract: ref(target + '/contract.json'), envelope: ref(target + '/envelope.json'),
  sourceFilesVerified: 1107, remoteCalls: 0, budgetInitialized: false,
});
console.log(JSON.stringify({ control: target, runId: c.runId, remoteCalls: 0, budgetInitialized: false }));
