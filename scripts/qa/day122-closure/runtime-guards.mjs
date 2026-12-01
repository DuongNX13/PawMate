import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import {inflateRawSync} from 'node:zlib';

const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');

// Inspect in memory only. Never extract untrusted APK paths onto the filesystem.
export function inspectApk(bytes, required = []) {
  assert(Buffer.isBuffer(bytes) && bytes.length >= 22, 'APK ZIP truncated');
  let end = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (bytes.readUInt32LE(i) === 0x06054b50 && i + 22 + bytes.readUInt16LE(i + 20) === bytes.length) { end = i; break; }
  }
  assert(end >= 0, 'APK ZIP end record missing');
  const count = bytes.readUInt16LE(end + 10), length = bytes.readUInt32LE(end + 12), start = bytes.readUInt32LE(end + 16);
  assert.equal(bytes.readUInt16LE(end + 4), 0, 'Multi-disk ZIP unsupported');
  assert.equal(bytes.readUInt16LE(end + 6), 0, 'Multi-disk ZIP unsupported');
  assert.equal(bytes.readUInt16LE(end + 8), count, 'ZIP count mismatch');
  assert(count > 0 && count < 65535 && start + length === end, 'Unsupported ZIP64 or central directory bounds');
  const entries = new Map(); let cursor = start;
  for (let i = 0; i < count; i++) {
    assert(cursor + 46 <= end && bytes.readUInt32LE(cursor) === 0x02014b50, 'Invalid ZIP directory');
    const nameLength = bytes.readUInt16LE(cursor + 28), extra = bytes.readUInt16LE(cursor + 30), comment = bytes.readUInt16LE(cursor + 32);
    const next = cursor + 46 + nameLength + extra + comment;
    assert(next <= end, 'ZIP entry bounds');
    const name = bytes.toString('utf8', cursor + 46, cursor + 46 + nameLength);
    assert(name && !name.includes('\\') && !name.startsWith('/') && !name.split('/').includes('..'), 'Unsafe APK entry');
    assert(!entries.has(name), `Duplicate APK entry: ${name}`);
    entries.set(name, {flags:bytes.readUInt16LE(cursor + 8), method:bytes.readUInt16LE(cursor + 10),
      compressed:bytes.readUInt32LE(cursor + 20), size:bytes.readUInt32LE(cursor + 24), offset:bytes.readUInt32LE(cursor + 42)});
    cursor = next;
  }
  assert.equal(cursor, end, 'ZIP directory length mismatch');
  const verified = [];
  for (const requirement of required) {
    const entry = entries.get(requirement.name);
    assert(entry, `Missing APK asset: ${requirement.name}`);
    assert(entry.size > 0 && entry.size <= 16 * 1024 * 1024, `Invalid asset size: ${requirement.name}`);
    assert((entry.flags & 1) === 0 && [0, 8].includes(entry.method), 'Encrypted/unsupported asset');
    const local = entry.offset;
    assert(local + 30 <= start && bytes.readUInt32LE(local) === 0x04034b50, 'Invalid asset header');
    assert.equal(bytes.readUInt16LE(local + 8), entry.method, 'Asset compression mismatch');
    const nl = bytes.readUInt16LE(local + 26), xl = bytes.readUInt16LE(local + 28);
    assert.equal(bytes.toString('utf8', local + 30, local + 30 + nl), requirement.name, 'Asset header name mismatch');
    const dataStart = local + 30 + nl + xl, dataEnd = dataStart + entry.compressed;
    assert(dataEnd <= start, 'Asset content bounds');
    const compressed = bytes.subarray(dataStart, dataEnd);
    const content = entry.method === 8 ? inflateRawSync(compressed, {maxOutputLength:16 * 1024 * 1024}) : compressed;
    assert.equal(content.length, entry.size, 'Unpacked asset size mismatch');
    if (requirement.sha256) assert.equal(sha(content), requirement.sha256, `Asset differs from source: ${requirement.name}`);
    verified.push({name:requirement.name, bytes:content.length, sha256:sha(content)});
  }
  return {zip_entries:count, flutter_assets:[...entries.keys()].filter(n => n.startsWith('assets/flutter_assets/')).length,
    verified, apk_sha256:sha(bytes), proof:'PACKAGING_ONLY_NOT_RUNTIME_ACCEPTANCE'};
}

export function requiredRepoAssets(root) {
  const dirs = ['icons/navigation', 'images/adoption', 'images/auth', 'images/profile', 'images/pets', 'images/brand', 'images/rescue'];
  const files = dirs.flatMap(dir => fs.readdirSync(path.join(root, 'mobile/assets', dir), {withFileTypes:true})
    .filter(entry => entry.isFile() && !entry.name.startsWith('.')).map(entry => `assets/${dir}/${entry.name}`));
  files.push(...['Regular', 'Medium', 'SemiBold', 'Bold'].map(weight => `assets/fonts/BeVietnamPro-${weight}.ttf`));
  return [{name:'assets/flutter_assets/AssetManifest.bin'}, {name:'assets/flutter_assets/FontManifest.json'},
    ...files.sort().map(file => ({name:`assets/flutter_assets/${file}`, sha256:sha(fs.readFileSync(path.join(root, 'mobile', file)))}))];
}

export async function boundedStep(action, timeoutMs) {
  let timer;
  try { return await Promise.race([Promise.resolve().then(action), new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Cleanup step deadline ${timeoutMs}ms`)), timeoutMs);
  })]); } finally { clearTimeout(timer); }
}

// Keep the primary failure; each cleanup error is additional evidence, not a reason
// to skip subsequent cleanup or lose the final receipt. A timeout never proves stop.
export async function finalizeRuntime({primaryFailure = null, steps, save, timeoutMs = 20000}) {
  const outcomes = [];
  for (const [name, action] of steps) {
    const started = new Date().toISOString();
    try {
      const result = await boundedStep(action, timeoutMs);
      outcomes.push({name, started_at:started, finished_at:new Date().toISOString(), status:'PASS', result:result ?? null});
    } catch (error) {
      outcomes.push({name, started_at:started, finished_at:new Date().toISOString(), status:'FAIL', error:String(error.message ?? error)});
    }
  }
  const receipt = {primary_failure:primaryFailure, cleanup_steps:outcomes,
    cleanup_status:outcomes.every(step => step.status === 'PASS') ? 'PASS' : 'INCOMPLETE',
    execution_status:primaryFailure || outcomes.some(step => step.status !== 'PASS') ? 'FAIL' : 'REQUIRES_EXECUTION_ORACLE'};
  await save(receipt); // Do not swallow disk/write failures or claim receipt persisted.
  return receipt;
}
