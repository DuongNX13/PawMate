import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {inflateSync} from 'node:zlib';
import {ROOT,ref} from '../day113/reconcile.mjs';
import {OUT,write} from './evidence.mjs';

// Read-only decoder for the RGBA8 PNGs emitted by Flutter's golden harness.
function decode(file) {
  const b=fs.readFileSync(file),w=b.readUInt32BE(16),h=b.readUInt32BE(20);
  assert.equal(b[24],8); assert.equal(b[25],6); assert.equal(b[28],0);
  const chunks=[];
  for(let i=8;i<b.length;) {const n=b.readUInt32BE(i); if(b.toString('ascii',i+4,i+8)==='IDAT') chunks.push(b.subarray(i+8,i+8+n)); i+=n+12;}
  const raw=inflateSync(Buffer.concat(chunks)),row=w*4,out=Buffer.alloc(row*h);
  const paeth=(a,b,c)=>{const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;};
  assert.equal(raw.length,(row+1)*h);
  for(let y=0;y<h;y++) {const filter=raw[y*(row+1)]; assert(filter<=4);
    for(let x=0;x<row;x++) {const i=y*row+x,a=x>=4?out[i-4]:0,b=y>0?out[i-row]:0,c=y>0&&x>=4?out[i-row-4]:0;
      const prediction=[0,a,b,Math.floor((a+b)/2),paeth(a,b,c)][filter]; out[i]=(raw[y*(row+1)+1+x]+prediction)&255;}}
  return {w,h,pixels:out};
}
const comparisons=[];
for(const tag of ['360x800','390x844','412x915','430x932']) {
  const relative=`mobile/test/visual/goldens/day55/p2-12-shelter-chat-${tag}.png`;
  const before=path.join(OUT,'before',relative),after=path.join(ROOT,relative),a=decode(before),b=decode(after);
  assert.equal(a.w,b.w); assert.equal(a.h,b.h);
  let count=0,minX=a.w,minY=a.h,maxX=-1,maxY=-1;
  for(let i=0;i<a.pixels.length;i+=4) if(!a.pixels.subarray(i,i+4).equals(b.pixels.subarray(i,i+4))) {
    const x=(i/4)%a.w,y=Math.floor(i/4/a.w); count++;minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);}
  assert(count===0 || (minX>=a.w-80 && minY>=a.h-120),'Unexpected golden change outside send control '+tag);
  comparisons.push({tag,before:ref(before),after:ref(after),different_pixels:count,bounds:{minX,minY,maxX,maxY}});
}
const dir=path.join(OUT,'owners-final-source-r2');
const captureComparisons=fs.readdirSync(dir).filter(n=>n.endsWith('.png')).map(n=>({
  name:n,old:ref(path.join(OUT,'owners-r4',n)),final:ref(path.join(dir,n)),
}));
const changed=captureComparisons.filter(r=>r.old.sha256!==r.final.sha256).map(r=>r.name);
assert.deepEqual(changed,['ST-21.png']);
const formRelative='mobile/test/visual/goldens/day55/p2-11-adoption-request-form-390x844.png';
const observed=path.join(OUT,'form-texture-first-failure/p2-11-adoption-request-form-390x844_testImage.png');
const formFinal=path.join(ROOT,formRelative),formObserved=decode(observed),formCurrent=decode(formFinal);
assert.equal(formObserved.w,formCurrent.w); assert.equal(formObserved.h,formCurrent.h);
assert(formObserved.pixels.equals(formCurrent.pixels),'Updated form must equal actual decoded-asset rendering retained from failure');
write('visual-equivalence-final.json',{decision:'PASS',goldens:comparisons,
  form:{before:ref(path.join(OUT,'before',formRelative)),observed:ref(observed),final:ref(formFinal),
    actual_pixels_equal:true,review:'Raw images inspected: existing non-semantic texture now loaded; content/button/layout unchanged'},
  captures:captureComparisons,changed,
  review:'30 previously reviewed checkpoints byte-identical; ST21 re-viewed with white send arrow. Golden delta confined to send control.'});
console.log(JSON.stringify({goldens:comparisons.map(({tag,different_pixels,bounds})=>({tag,different_pixels,bounds})),captures:captureComparisons.length,changed}));
