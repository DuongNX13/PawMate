import { isDeepStrictEqual } from 'node:util';

export function exclusiveEffect({ before, after, targetId, create, readOnly }) {
  const beforeIds = new Set(before.map(r => r.id));
  const afterIds = new Set(after.map(r => r.id));
  const delta = after.length - before.length;
  const nonTarget = rows => rows.filter(r => r.id !== targetId).sort((a,b)=>a.id.localeCompare(b.id));
  return {
    rowCountDelta: delta,
    newTargetId: !beforeIds.has(targetId) && afterIds.has(targetId),
    exclusiveRowEffect: isDeepStrictEqual(nonTarget(before), nonTarget(after)),
    valid: readOnly ? isDeepStrictEqual(before,after) : create
      ? delta === 1 && !beforeIds.has(targetId) && afterIds.has(targetId) && isDeepStrictEqual(nonTarget(before),nonTarget(after))
      : delta === 0 && beforeIds.has(targetId) && afterIds.has(targetId) && isDeepStrictEqual(nonTarget(before),nonTarget(after)),
  };
}

export function validateCollection(response, expected) {
  const items = response?.data?.items;
  if (!Array.isArray(items) || items.length !== expected.length || response.data.total !== expected.length) return false;
  return expected.every((row,index) => Object.entries(row).every(([key,value]) => isDeepStrictEqual(items[index][key],value)));
}
