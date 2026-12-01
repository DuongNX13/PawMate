import assert from 'node:assert/strict';
export function validateCheckpoint(request,{run,families,width,height,stress=false},png) {
 assert.equal(request.run,run,'Wrong run');
 assert(Number.isInteger(request.sequence)&&request.sequence>0,'Invalid sequence');
 assert(families.some(f=>request.id===(stress?`ANDROID-STRESS-${f}`:`ANDROID-${f}-${width}x${height}`)),'Wrong case');
 if(stress)assert.equal(request.font_scale,2,'Wrong stress scale');
 assert(['top','end'].includes(request.stage),'Wrong stage');
 assert(Array.isArray(request.visible_text)&&request.visible_text.some(s=>typeof s==='string'&&s.trim()),'Missing UI identity');
 assert(Array.isArray(request.physical)&&request.physical.length===2,'Missing device metrics');
 assert(Number.isFinite(request.dpr)&&request.dpr>0,'Missing DPR');
 assert(Math.abs(request.physical[0]/request.dpr-width)<.1,'Width mismatch');
 assert(Math.abs(request.physical[1]/request.dpr-height)<.1,'Height mismatch');
 if(png){
  assert(png.length>=33,'Truncated PNG');
  assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a','Not PNG');
  assert.equal(png.readUInt32BE(16),request.physical[0],'Wrong captured width');
  assert.equal(png.readUInt32BE(20),request.physical[1],'Wrong captured height');
 }
 // Header/identity validation alone never certifies rendered text or pixels.
 return {identity_valid:true,visual_review:'REQUIRED'};
}
