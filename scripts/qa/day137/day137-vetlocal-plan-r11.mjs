export const roles=['anonymous','owner_adopter','outsider','shelter_A','shelter_B'];
export function buildVetLocalPlan(f){const states={asset:['baseline','missing'],search:['baseline','empty','invalid'],nearby:['baseline','invalid'],detail:['baseline','missing'],list:['baseline','empty','pagination','invalid'],create:['baseline','invalid','duplicate','foreign_body'],helpful:['baseline','voted','hidden','missing'],report:['baseline','duplicate','invalid','missing']};
return Object.entries(states).flatMap(([kind,names])=>roles.flatMap(role=>names.map(state=>{const id=`D137-R11-${kind}-${state}-${role}`,targetId=state==='missing'?f.missingReview:f.review,vetId=state==='missing'?f.missingVet:f.vetExternal;
const template={asset:'/assets/review-photos/:vetId/:userId/:fileName',search:'/vets/search',nearby:'/vets/nearby',detail:'/vets/:vetId',list:'/vets/:vetId/reviews',create:'/vets/:vetId/reviews',helpful:'/reviews/:reviewId/helpful',report:'/reviews/:reviewId/report'}[kind];
let url=template.replace(':vetId',vetId).replace(':reviewId',targetId).replace(':userId',f.users.owner_adopter).replace(':fileName',state==='missing'?'missing.png':'fixture.png');
if(kind==='search')url+=state==='empty'?'?q=D137-ABSENT-CLINIC':state==='invalid'?'?limit=0':'?limit=2';
if(kind==='nearby')url+=state==='invalid'?'?lat=0&lng=106.7009':'?lat=10.7769&lng=106.7009&radius=1000';
if(kind==='list')url+=state==='pagination'?'?limit=1':state==='invalid'?'?sort=invalid':'';
const method=kind==='create'||kind==='report'?'POST':kind==='helpful'?'PUT':'GET';
const payload=kind==='create'?{rating:state==='invalid'?0:4,title:'Fixture review',body:'Synthetic review fixture text',isAnonymous:false,...(state==='foreign_body'?{userId:f.users.outsider}:{})}:kind==='report'?{reason:state==='invalid'?'bad':'spam',description:'Fixture report'}:undefined;
const privateAction=['create','helpful','report'].includes(kind),expectedStatus=privateAction&&role==='anonymous'?401:state==='invalid'?400:state==='missing'||state==='hidden'?404:state==='duplicate'?409:kind==='create'||kind==='report'?201:200;
return JSON.parse(JSON.stringify({id,kind,state,role,targetId,vetId,template,url,method,payload,expectedStatus,baseline:state==='baseline'}));})));}
