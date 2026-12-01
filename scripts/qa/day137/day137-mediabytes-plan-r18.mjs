export const roles=['anonymous','owner_adopter','outsider','shelter_A','shelter_B'];
export function buildMediaBytesPlan(f,bytes){return ['private','photo'].flatMap(kind=>roles.flatMap(role=>(kind==='private'?['baseline','wrong-thread','revoked','legacy-public','staging']:['baseline','invalid','missing','revoked','safe-name']).map(state=>{
  const method=kind==='private'?'GET':'POST',template=kind==='private'?'/adoption/chat/:threadId/media/:mediaId':'/vets/:vetId/reviews/photos',url=kind==='private'?template.replace(':threadId',state==='wrong-thread'?f.missingId:f.thread).replace(':mediaId',f.media):template.replace(':vetId',state==='missing'?f.missingId:f.vet);
  let expectedStatus=kind==='private'?['owner_adopter','shelter_A'].includes(role)&&state==='baseline'?200:404:state==='invalid'?400:state==='missing'?404:201,error=kind==='private'?'ADOPTION_007':state==='invalid'?'REVIEW_003':state==='missing'?'VET_002':null;
  if(role==='anonymous'||state==='revoked'){expectedStatus=401;error='AUTH_013';}
  return {id:`D137-R18-${kind}-${state}-${role}`,kind,role,state,method,template,url,baseline:state==='baseline',expectedStatus,error,payload:kind==='photo'?{fileName:state==='safe-name'?'../cute.png':'synthetic.png',contentType:state==='invalid'?'text/plain':'image/png',base64Data:bytes.toString('base64')}:null};
})));}
