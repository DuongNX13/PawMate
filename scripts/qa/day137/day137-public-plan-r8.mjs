export const roles=['anonymous','owner_adopter','outsider','shelter_A','shelter_B'];
export function buildPublicPlan(){return roles.flatMap(role=>[
  ...['/health','/ready','/','/auth/callback'].map((url,i)=>({id:`D137-R8-${i}-${role}-baseline`,role,state:'baseline',method:'GET',url,expectedStatus:200})),
  ...['/','/auth/callback'].map((url,i)=>({id:`D137-R8-${i}-${role}-query_inert`,role,state:'query_inert',method:'GET',url:url+'?error_description='+encodeURIComponent('<img src=x onerror=fixture>'),expectedStatus:200}))]);}
