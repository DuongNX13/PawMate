import test from 'node:test';
import assert from 'node:assert/strict';
import {validateFrameContext} from './frame-contract.mjs';
// Fully synthetic contract fixtures, not device observations.
const fixture=()=>({stage:'second-pet-detail',physical:[1080,2400],
 view_metrics:{dpr:3,padding:[0,136,0,72],view_padding:[0,136,0,72],view_insets:[0,0,0,0]},
 route_media:{padding:[0,136/3,0,24],view_padding:[0,136/3,0,24],view_insets:[0,0,0,0],
  target_padding:[0,136/3,0,24],target_bounds:[0,0,360,800]},
 control_geometry:[{kind:'BackButton',bounds:[4,136/3+4,52,136/3+52]}],
 raster_fence:{source:'ENGINE_FRAME_TIMING',identity_method:'ENGINE_FRAME_NUMBER',requested_frame_number:3,
  requested_presentation_us:116,vsync_us:100,frame_number:3,build_start_us:101,build_finish_us:102,raster_start_us:103,raster_finish_us:105}});
test('matching frame metadata stays distinct from visual or TalkBack acceptance',()=>{
 assert.deepEqual(validateFrameContext(fixture(),2),{frame_metadata_valid:true,frame_number:3,visual_acceptance:false,talkback_acceptance:false});
});
const mutations={
 'missing route metrics':p=>delete p.route_media,
 'view-only stale route padding':p=>p.route_media.padding=[0,0,0,0],
 'wrong route viewPadding':p=>p.route_media.view_padding[1]=0,
 'missing control geometry':p=>delete p.control_geometry,
 'missing Pet Detail Back':p=>p.control_geometry=[],
 'Back under status bar':p=>p.control_geometry[0].bounds=[4,0,52,48],
 'small Back target':p=>p.control_geometry[0].bounds[2]=40,
 'offscreen Back target':p=>p.control_geometry[0].bounds[2]=400,
 'missing raster fence':p=>delete p.raster_fence,
 'stale raster frame':p=>p.raster_fence.frame_number=2,
 'newer unrelated raster frame':p=>p.raster_fence.frame_number=4,
 'missing requested frame identity':p=>delete p.raster_fence.requested_frame_number,
 'timestamp comparison instead of frame identity':p=>p.raster_fence.identity_method='VSYNC_AT_LEAST_PRESENTATION',
 'build before vsync':p=>p.raster_fence.build_start_us=99,
 'invalid raster order':p=>p.raster_fence.raster_finish_us=101,
 'invented raster source':p=>p.raster_fence.source='FIXED_SLEEP',
};
for(const [name,mutate] of Object.entries(mutations))test(`reject ${name}`,()=>{
 const packet=fixture();mutate(packet);assert.throws(()=>validateFrameContext(packet,2));
});
test('reject reused frame for a later checkpoint',()=>assert.throws(()=>validateFrameContext(fixture(),3)));
