import assert from 'node:assert/strict';

const decode = value => value.replace(/&#(\d+);/g, (_, number) => String.fromCodePoint(+number))
  .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').normalize('NFC');
const attrs = text => Object.fromEntries([...text.matchAll(/([\w-]+)="([^"]*)"/g)].map(m => [m[1], decode(m[2])]));
export const nodeLabel = node => node['content-desc'] ||
  (node.class === 'android.widget.EditText' && node.hint ? node.hint : node.text || node.hint || '');
const nodes = text => [...text.matchAll(/<node\b([^>]+)>/g)].map(m => attrs(m[1]));

export function deviceTree(xml, run, journey) {
  const root = xml.match(/<hierarchy\b([^>]+)>/);
  assert(root && xml.endsWith('</hierarchy>') && !xml.includes('<!DOCTYPE'), 'Incomplete/unexpected device hierarchy');
  const meta = attrs(root[1]);
  assert.equal(meta['run-id'], run);
  assert.equal(meta['case-id'], journey);
  const uptime = Number(meta['capture-start-uptime-ms']);
  assert(Number.isSafeInteger(uptime) && uptime > 0);
  const windows = [...xml.matchAll(/<window\b([^>]+)>(.*?)<\/window>/gs)]
    .map(m => ({...attrs(m[1]), nodes:nodes(m[2])}));
  assert(windows.length, 'Interactive Android windows missing');
  return {uptime, windows, nodes:windows.flatMap(w => w.nodes)};
}

export function bounds(node) {
  const parts = /^\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]$/.exec(node.bounds)?.slice(1).map(Number);
  assert(parts && parts[2] > parts[0] && parts[3] > parts[1], 'Invalid/empty native bounds');
  return parts;
}
const overlaps = (a,b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
export function isUsable(node, tree) {
  if (node.visible !== 'true' || node.enabled !== 'true') return false;
  const owner = tree.windows.find(w => w.id === node['window-id']);
  if (!owner || !/^\d+$/.test(owner.layer)) return false;
  const b = bounds(node);
  // A native input window can be displayed alongside the app. Never use the
  // accessibility tree of a button geometrically covered by that keyboard.
  return !tree.windows.some(w => w.type === '2' && +w.layer > +owner.layer && overlaps(b,bounds(w)));
}

export function exactNativeTarget(tree, {labels, packageName, ime = false}) {
  const windows = tree.windows.filter(w => ime ? w.type === '2' : (w.type === '1' && w.nodes[0]?.package === packageName));
  const found = windows.flatMap(w => w.nodes.filter(n =>
    (ime ? n.package === w.nodes[0]?.package : n.package === packageName) &&
    labels.includes(nodeLabel(n)) && isUsable(n, tree) &&
    (n.clickable === 'true' || n.actions?.includes('ACTION_CLICK'))));
  assert(found.length <= 1, 'Ambiguous exact accessible target');
  if (!found.length) return null;
  const node = found[0];
  return {node, label:nodeLabel(node), package:node.package, window:Number(node['window-id']), ime};
}

export function discoverAppTarget(tree,labels,packageName) {
  const visible=exactNativeTarget(tree,{labels,packageName});
  if(visible) return visible;
  // Off-screen content is not tappable and has no usable bounds yet. The
  // runner may only swipe; a matching focus event must reveal the target
  // in this same app window before any activation is attempted.
  const active=tree.windows.filter(w=>w.type==='1'&&w.active==='true'&&w.nodes[0]?.package===packageName);
  assert.equal(active.length,1,'Unique foreground app window required to search off-screen');
  assert(labels.length&&labels.every(l=>typeof l==='string'&&l.length));
  return {label:labels[0],labels,package:packageName,window:Number(active[0].id),ime:false,offscreen:true};
}

export function correlatedFocus(tree, events, {run, journey, pid, lower}) {
  const focus = tree.nodes.filter(n => n['accessibility-focused'] === 'true' && isUsable(n,tree));
  if (focus.length !== 1) return null;
  const node = focus[0];
  const last = events.findLast(e => e.stage === 'EVENT' && e.type === 'TYPE_VIEW_ACCESSIBILITY_FOCUSED' &&
    e.run_id === run && e.case_id === journey && e.pid === pid &&
    e.event_time >= lower && e.event_time <= tree.uptime);
  if (!last || last.package !== node.package || last.source?.class !== node.class ||
    +node['window-id'] !== last.source?.window_id ||
    node.bounds !== last.source.bounds?.replace(/\]\s+\[/g, '][') ||
    (node.class !== 'android.widget.EditText' && ![last.source.label,last.source.text].includes(nodeLabel(node)))) return null;
  return {node, label:nodeLabel(node), package:node.package, window:+node['window-id'],
    viaCollector:true, event:last};
}

export function exactEngineTap(events, {run, journey, pid, target, start, end}) {
  const found = events.filter(e => e.device_wall_ms >= start && e.device_wall_ms <= end);
  if (!found.length) return null;
  assert.equal(found.length, 1, 'Ambiguous Flutter engine action');
  const [action] = found;
  assert(action.run === run && action.case_id === journey && action.pid === pid &&
    action.type === 'ENGINE_SEMANTICS_TAP' && action.supports_tap, 'Wrong engine action identity');
  assert((target.nodeId != null && action.node_id === target.nodeId) ||
    [action.label,action.tooltip].includes(target.label), 'TalkBack activated a different control');
  return action;
}
