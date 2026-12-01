import assert from 'node:assert/strict';

// Reconciliation only: a render rehearsal is never a TalkBack or system proof.
export function reconcileGaps(contract, baseline, visualReceipt) {
  const responsive = contract.required_responsive_ids;
  const talkback = contract.required_talkback_ids;
  const system = contract.supplemental_permission_ids;
  assert.equal(responsive.length, 113);
  assert.equal(talkback.length, 7);
  assert.equal(system.length, 5);
  const ids = [...responsive, ...talkback, ...system];
  assert.equal(new Set(ids).size, 125, 'Duplicate contract identity');
  assert.equal(new Set(baseline.rows.map(x => x.id)).size, 120);
  assert.equal(baseline.rows.length, 120);
  assert.equal(visualReceipt.rows.length, 88);
  assert.equal(new Set(visualReceipt.rows.map(x => x.id)).size, 88);
  const original = new Map(baseline.rows.map(x => [x.id, x]));
  const reviewed = new Map(visualReceipt.rows.map(x => [x.id, x]));
  for (const id of original.keys()) assert(ids.includes(id), `Unknown baseline ${id}`);
  for (const id of reviewed.keys()) assert(responsive.includes(id), `Unknown review ${id}`);
  for (const id of [...responsive, ...talkback]) assert(original.has(id), `Missing ${id}`);
  const rows = ids.map(id => {
    const old = original.get(id);
    const review = reviewed.get(id);
    const kind = responsive.includes(id) ? 'responsive' : talkback.includes(id) ? 'talkback' : 'system';
    const visual = kind === 'responsive' ? review?.visual ?? old.visual ?? 'REVIEW_REQUIRED' : 'NOT_APPLICABLE';
    assert(['PASS', 'FAIL', 'CAPTURE_REQUIRED', 'REVIEW_REQUIRED', 'NOT_APPLICABLE'].includes(visual));
    return {
      id, kind,
      inherited_runtime: old?.runtime ?? 'NOT_RUN',
      static_visual: visual,
      visual_source: review ? 'visual/receipt-11.json' : old ? 'coverage-map.json' : null,
      observation: review?.observed ?? null,
      missing_capture: review?.missing_capture ?? [],
      evidence: review?.evidence ?? old?.evidence ?? [],
      diagnostics: old?.diagnostics?.status ?? 'NOT_RUN',
      required_native_proof: kind === 'talkback' ? 'SERVICE_FOCUS_GESTURE_VIDEO_OUTCOME' : kind === 'system' ? 'REAL_SYSTEM_PERMISSION_RECOVERY' : 'CASE_INTERVAL_DIAGNOSTICS_AND_REQUIRED_INTERACTIONS',
      acceptance: 'NOT_ESTABLISHED',
      // This map does not ingest acceptance records; it must not invent them.
      acceptance_reason: 'No completed case-linked acceptance record supplied; static and render-only evidence remain separate',
    };
  });
  const responsiveRows = rows.filter(x => x.kind === 'responsive');
  const tally = field => responsiveRows.reduce((a, x) => ({...a, [x[field]]: (a[x[field]] ?? 0) + 1}), {});
  return {
    kind: 'EVIDENCE_GAP_RECONCILIATION_NOT_NEW_ACCEPTANCE', rows,
    counts: {required_responsive: 113, required_talkback: 7, required_system: 5,
      static_visual: tally('static_visual'), inherited_runtime: tally('inherited_runtime'),
      responsive_diagnostics_unproven: responsiveRows.filter(x => x.diagnostics !== 'PASS').length,
      new_acceptance: 0, talkback_accepted: 0, system_accepted: 0},
    day122: 'BLOCKED', day123: 'NOT_STARTED',
  };
}
