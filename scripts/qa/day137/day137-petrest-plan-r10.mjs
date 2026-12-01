export const roles=['anonymous','owner_adopter','outsider','shelter_A','shelter_B'];
export const photoBase64='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3hoAAAAASUVORK5CYII=';
export function buildPetRestPlan(f){
  const states={asset:['baseline','missing'],list:['baseline','empty'],create:['baseline','invalid_name','foreign_body','duplicate_microchip'],photo:['baseline','owned_each','deleted','missing','invalid_photo']};
  return Object.entries(states).flatMap(([kind,names])=>roles.flatMap(role=>names.map(state=>{
    const caller=role==='anonymous'?'owner_adopter':role,targetOwner=state==='owned_each'?caller:'owner_adopter',targetId=state==='deleted'?f.deletedPet:state==='missing'?f.missingPet:f.pets[targetOwner];
    const template=kind==='asset'?'/assets/pet-photos/:petId/:fileName':['list','create'].includes(kind)?'/pets':'/pets/:petId/photo';
    const id=`D137-R10-${kind}-${state}-${role}`,fileName=kind==='asset'?(state==='missing'?'missing.png':'fixture.png'):id+'.png';
    const url=template.replace(':petId',targetId).replace(':fileName',fileName),method=['asset','list'].includes(kind)?'GET':'POST';
    const payload=kind==='create'?{name:state==='invalid_name'?'':'Fixture New',species:'dog',breed:'Golden',gender:'female',dob:'2024-01-01',weight:12.34,color:'cream',isNeutered:true,...(state==='foreign_body'?{userId:f.users.outsider}:{}),...(state==='duplicate_microchip'?{microchip:'MC-owner-adopter'}:{})}:kind==='photo'?{fileName,contentType:'image/png',base64Data:state==='invalid_photo'?'???':photoBase64}:undefined;
    const expectedStatus=kind==='asset'?(state==='missing'?404:200):role==='anonymous'?401:kind==='create'?(state==='invalid_name'?400:state==='duplicate_microchip'?409:201):kind==='photo'?(state==='deleted'||state==='missing'?404:targetOwner!==role?403:state==='invalid_photo'?400:200):200;
    return {id,kind,state,role,targetId,targetOwner,template,url,method,fileName,payload,expectedStatus,baseline:state==='baseline'};
  })));
}
