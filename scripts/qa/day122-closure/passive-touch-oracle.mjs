import assert from 'node:assert/strict';
const decode=s=>s.replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(+n)).replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').normalize('NFC');
export function readCollectorTree(xml,{run,caseId,packageName,after=0}) {
 const attrs=s=>Object.fromEntries([...s.matchAll(/([\w-]+)="([^"]*)"/g)].map(m=>[m[1],decode(m[2])]));
 const head=attrs(xml.match(/<hierarchy\b([^>]+)>/)?.[1]??'');
 assert.equal(head['run-id'],run);assert.equal(head['case-id'],caseId);
 const uptime=Number(head['capture-start-uptime-ms']);assert(Number.isFinite(uptime)&&uptime>after,'Fresh device-uptime checkpoint required');
 const nodes=[...xml.split('<windows>')[0].matchAll(/<node\b([^>]+)>/g)].map(m=>attrs(m[1]));
 assert.equal(nodes[0]?.package,packageName,'Expected foreground package');
 return {nodes,uptime};
}
export function exactTouchTarget(tree,label,{packageName,focus=false,enabled=true}={}) {
 const matches=tree.nodes.filter(n=>n.package===packageName&&(n['content-desc']||n.text||n.hint||'').normalize('NFC')===label.normalize('NFC')&&n.visible==='true');
 assert.equal(matches.length,1,'Exactly one visible exact-label target required');
 const node=matches[0];assert.equal(node.enabled,String(enabled));if(focus)assert.equal(node['accessibility-focused'],'true','Input focus is not accessibility focus');
 const b=/^\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]$/.exec(node.bounds)?.slice(1).map(Number);assert(b&&b[0]>=0&&b[1]>=0&&b[2]>b[0]&&b[3]>b[1]);
 return {node,x:Math.round((b[0]+b[2])/2),y:Math.round((b[1]+b[3])/2),bounds:b};
}
export function requireFocusEvent(events,{label,packageName,before,after,window}) {
 const matches=events.filter(e=>e.stage==='EVENT'&&e.type==='TYPE_VIEW_ACCESSIBILITY_FOCUSED'&&e.package===packageName&&e.event_time>=before&&e.event_time<=after&&e.source?.window_id===window&&[e.source?.label,e.source?.text].some(v=>typeof v==='string'&&v.normalize('NFC')===label.normalize('NFC')));
 assert(matches.length>0,'Corresponding accessibility-focus event required');return matches;
}
