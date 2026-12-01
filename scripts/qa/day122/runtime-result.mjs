import assert from 'node:assert/strict';
export function validateRuntimeResult(response,expectedIds,stdout='') {
  assert(Array.isArray(response?.rows),'Missing native report rows');
  assert(expectedIds.length>0,'Empty selection is not acceptance');
  assert.deepEqual(response.rows.map(r=>r.id).sort(),[...expectedIds].sort(),'Exact expected runtime selection must execute');
  assert(!/Some tests failed|\(setUpAll\) \[E\]|EXCEPTION CAUGHT BY FLUTTER TEST FRAMEWORK/.test(stdout),'Device runner reported failure despite possible exit0');
  assert(response.rows.every(r=>r.verdict==='RUNTIME_ASSERTIONS_PASS_VISUAL_REVIEW_REQUIRED'),'Runtime rows require explicit observation');
  return {decision:'RUNTIME_ASSERTIONS_PASS',executed:expectedIds.length,visual_review:'PENDING',talkback:'NOT_PROVEN'};
}
