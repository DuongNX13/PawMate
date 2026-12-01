export const roles=['anonymous','owner_adopter','outsider','shelter_A','shelter_B'];
export const kinds=['notification','privacy'];
export const tableOf=k=>k==='notification'?'notification_preferences':'privacy_defaults';
export function expectedPreferenceFields(kind,updated=false) {
  return kind==='notification'
    ? {version:updated?2:1,nearbyLostCases:!updated,chatMessages:!updated,adoptionUpdates:true,quietHoursEnabled:updated,...(updated?{quietHoursStart:'22:00',quietHoursEnd:'07:00'}:{})}
    : {version:updated?2:1,hideHouseNumber:!updated,hidePhoneByDefault:!updated,reviewMediaBeforePublish:!updated};
}
export function sqlPreferenceFields(kind,updated=false) {
  return kind==='notification'
    ? {version:updated?2:1,nearby_lost_cases:!updated,chat_messages:!updated,adoption_updates:true,quiet_hours_enabled:updated,quiet_hours_start:updated?'22:00':null,quiet_hours_end:updated?'07:00':null}
    : {version:updated?2:1,hide_house_number:!updated,hide_phone_by_default:!updated,review_media_before_publish:!updated};
}
export function buildPreferencesPlan(f) {
  const plan=[];
  for(const kind of kinds)for(const role of roles)for(const state of ['defaults','updated','existing','stale_version','foreign_identity_in_body','invalid_owned_payload','concurrent_CAS']) {
    const method=['defaults','existing'].includes(state)?'GET':'PUT';
    const url='/me/'+(kind==='notification'?'notification-preferences':'privacy-defaults');
    const updated=expectedPreferenceFields(kind,true);const {version,...fields}=updated;
    const payload=method==='GET'?undefined:{expectedVersion:state==='stale_version'?9:1,...fields,...(state==='foreign_identity_in_body'?{userId:f.users.outsider}:{}),...(state==='invalid_owned_payload'?{expectedVersion:0}:{})};
    const status=role==='anonymous'?401:['foreign_identity_in_body','invalid_owned_payload'].includes(state)?400:state==='stale_version'?409:200;
    plan.push({id:`D137-R7-${kind}-${state}-${role}`,kind,role,state,method,url,payload,expectedStatus:status,race:state==='concurrent_CAS',expectedStatuses:state==='concurrent_CAS'?(role==='anonymous'?[401,401]:[200,409]):[status],baseline:['defaults','updated'].includes(state),basis:'D137-V01/V02; preferences own-caller CAS, strict known keys and schema defaults',error:status===401?'AUTH_013':status===400?'PREFERENCE_002':status===409?'PREFERENCE_004':undefined});
  }
  return plan;
}
