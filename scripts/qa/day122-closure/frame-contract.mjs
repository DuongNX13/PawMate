// Metadata/freshness guard only. Original native pixels still require review.
import assert from 'node:assert/strict';
const four=value=>{
  assert(Array.isArray(value)&&value.length===4&&value.every(Number.isFinite),'Four finite coordinates required');
  return value;
};
export function validateFrameContext(packet, previousFrame=-1) {
  const media=packet.route_media, metrics=packet.view_metrics;
  assert(media&&metrics&&Number.isFinite(metrics.dpr)&&metrics.dpr>0,'Route and native view metrics required');
  for(const key of ['padding','view_padding','view_insets'])
    assert.deepEqual(four(media[key]),four(metrics[key]).map(value=>value/metrics.dpr),`Wrong route ${key}`);
  four(media.target_padding);four(media.target_bounds);
  assert(Array.isArray(packet.control_geometry),'Control geometry must be explicitly observed');
  for(const control of packet.control_geometry) {
    assert(['AppBar','BackButton','CloseButton'].includes(control.kind));
    const [left,top,right,bottom]=four(control.bounds);
    assert(right>left&&bottom>top&&left>=0&&top>=0,'Invalid or clipped control geometry');
    assert(right<=packet.physical[0]/metrics.dpr&&bottom<=packet.physical[1]/metrics.dpr,'Control outside viewport');
  }
  if(packet.stage==='second-pet-detail') {
    const backs=packet.control_geometry.filter(control=>control.kind==='BackButton');
    assert.equal(backs.length,1,'Pet Detail must expose exactly one Back geometry');
    const [left,top,right,bottom]=backs[0].bounds;
    assert(top>=media.padding[1],'Pet Detail Back overlaps top safe area');
    assert(right-left>=48&&bottom-top>=48,'Pet Detail Back touch target is below48dp');
  }
  const raster=packet.raster_fence;
  assert.equal(raster?.source,'ENGINE_FRAME_TIMING');
  assert.equal(raster.identity_method,'ENGINE_FRAME_NUMBER');
  for(const key of ['requested_frame_number','requested_presentation_us','vsync_us','frame_number','build_start_us','build_finish_us','raster_start_us','raster_finish_us'])
    assert(Number.isSafeInteger(raster[key])&&raster[key]>=0,`Invalid raster ${key}`);
  assert.equal(raster.frame_number,raster.requested_frame_number,'Wrong engine frame identity');
  // The onBeginFrame presentation target is not a lower bound for vsyncStart.
  const phases=['vsync_us','build_start_us','build_finish_us','raster_start_us','raster_finish_us'];
  assert(phases.every((key,i)=>i===0||raster[key]>=raster[phases[i-1]]),'Invalid raster phase order');
  assert(raster.frame_number>previousFrame,'Reused raster frame across checkpoints');
  return {frame_metadata_valid:true,frame_number:raster.frame_number,visual_acceptance:false,talkback_acceptance:false};
}
