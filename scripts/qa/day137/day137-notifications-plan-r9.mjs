export const roles=['anonymous','owner_adopter','outsider','shelter_A','shelter_B'];
export const kinds=['list','read','dismiss','read_all','process_due'];
export const statesOf={list:['baseline','empty','unread_only','pagination','invalid_filter'],read:['baseline','already_read','dismissed','missing','owned_each'],dismiss:['baseline','dismissed','missing','owned_each'],read_all:['baseline','already_read_all'],process_due:['baseline','already_processed']};
export function buildNotificationsPlan(f){
  return kinds.flatMap(kind=>roles.flatMap(role=>statesOf[kind].map(state=>{
    const owner=role==='anonymous'?'owner_adopter':role;
    const targetOwner=state==='owned_each'?owner:'owner_adopter';
    const targetId=state==='missing'?f.missingNotification:state==='dismissed'?f.notifications[targetOwner][2]:state==='already_read'?f.notifications[targetOwner][1]:f.notifications[targetOwner][0];
    const template=kind==='list'?'/notifications':kind==='read_all'?'/notifications/read-all':kind==='process_due'?'/notifications/process-due-reminders':`/notifications/:notificationId/${kind}`;
    const url=template.replace(':notificationId',targetId)+(kind==='list'?(state==='unread_only'?'?unreadOnly=true':state==='pagination'?'?limit=1':state==='invalid_filter'?'?unreadOnly=invalid':''):'');
    const denied=role==='anonymous'?401:kind==='list'&&state==='invalid_filter'?400:['read','dismiss'].includes(kind)&&(state==='missing'||state==='dismissed'||targetOwner!==role)?404:200;
    return {id:`D137-R9-${kind}-${state}-${role}`,kind,state,role,method:kind==='list'?'GET':['read','dismiss'].includes(kind)?'PATCH':'POST',template,url,targetId,targetOwner,expectedStatus:denied,repeat:kind==='process_due'&&state==='baseline',baseline:state==='baseline'};
  })));
}
