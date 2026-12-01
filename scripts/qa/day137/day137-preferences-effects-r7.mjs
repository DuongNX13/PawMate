import {isDeepStrictEqual} from 'node:util';
export function exactOwnerEffect({before,after,userId,expectedDelta}) {
  const others=rows=>rows.filter(r=>r.user_id!==userId).sort((a,b)=>a.user_id.localeCompare(b.user_id));
  const targetBefore=before.find(r=>r.user_id===userId)??null,targetAfter=after.find(r=>r.user_id===userId)??null;
  return {rowCountDelta:after.length-before.length,nonTargetUnchanged:isDeepStrictEqual(others(before),others(after)),targetBefore,targetAfter,valid:after.length-before.length===expectedDelta && isDeepStrictEqual(others(before),others(after))};
}
