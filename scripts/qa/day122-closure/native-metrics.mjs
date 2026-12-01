import assert from 'node:assert/strict';

// API35 display InsetsState, independently read with adb (not Flutter packet).
export function androidMetrics({window, size, density, packageName}) {
  const focus = window.match(/mCurrentFocus=([^\n]+)/)?.[1];
  assert(focus?.includes(packageName) && focus.includes('MainActivity'), 'App is not the focused Android window');
  const dimensions = [...size.matchAll(/(?:Physical|Override) size: (\d+)x(\d+)/g)].at(-1);
  const dpi = [...density.matchAll(/(?:Physical|Override) density: (\d+)/g)].at(-1);
  assert(dimensions && dpi, 'Missing Android display readback');
  const physical = [Number(dimensions[1]), Number(dimensions[2])], dpr = Number(dpi[1]) / 160;
  const section = window.split('WindowInsetsStateController')[1]?.split('InsetsSourceProviders:')[0];
  assert(section?.includes(`mDisplayFrame=Rect(0, 0 - ${physical[0]}, ${physical[1]})`), 'Insets display mismatch');
  const sources = [...section.matchAll(/InsetsSource id=\S+ type=(\w+) frame=\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\](?: visibleFrame=\[-?\d+,-?\d+\]\[-?\d+,-?\d+\])? visible=(true|false)[^\n]*sideHint=(\w+)/g)]
    .map(m => ({type:m[1], rect:m.slice(2,6).map(Number), visible:m[6]==='true', side:m[7]}));
  for (const type of ['statusBars','navigationBars','ime']) assert(sources.some(s => s.type===type), `Missing ${type} source`);
  const view_padding=[0,0,0,0], view_insets=[0,0,0,0];
  for (const source of sources) {
    if (!source.visible || !['statusBars','navigationBars','displayCutout','ime'].includes(source.type)) continue;
    const [left,top,right,bottom]=source.rect;
    if (right<=left || bottom<=top) continue;
    const i=['LEFT','TOP','RIGHT','BOTTOM'].indexOf(source.side);
    assert(i>=0, 'Visible inset has no edge');
    const amount=[right,bottom,physical[0]-left,physical[1]-top][i];
    const target=source.type==='ime'?view_insets:view_padding;
    target[i]=Math.max(target[i],amount);
  }
  return {physical,dpr,view_padding,view_insets,padding:view_padding.map((v,i)=>Math.max(0,v-view_insets[i]))};
}
