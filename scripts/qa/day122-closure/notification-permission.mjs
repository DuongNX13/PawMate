import assert from 'node:assert/strict';
export const notificationPermission='android.permission.POST_NOTIFICATIONS';
export function permissionSnapshot(dump) {
  const m=/android\.permission\.POST_NOTIFICATIONS: granted=(true|false), flags=\[([^\]]*)\]/.exec(dump);
  if(m)return {granted:m[1]==='true',user_set:m[2].split('|').map(v=>v.trim()).includes('USER_SET'),user_fixed:m[2].split('|').map(v=>v.trim()).includes('USER_FIXED')};
  assert(/^\s+android\.permission\.POST_NOTIFICATIONS\s*$/m.test(dump),'Requested permission snapshot missing');
  return {granted:false,user_set:false,user_fixed:false};
}
export function collectorEvents(raw) {
  if(raw.trim()==='PENDING')return [];
  const rows=raw.trim().split(/\r?\n/).filter(Boolean).map(line=>JSON.parse(line));
  assert(rows.every(r=>r.stage&&r.run_id&&r.case_id),'Invalid collector event');return rows;
}
