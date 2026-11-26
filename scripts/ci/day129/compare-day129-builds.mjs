// Compares two Day 129 builds entry by entry, ignoring signature files under
// META-INF/ (APK v2/v3 signatures live outside the entries). Prints JSON and
// exits 1 when any unsigned entry differs.
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { createHash } from 'node:crypto';

const SIGNATURE = /^META-INF\/(MANIFEST\.MF|[^/]+\.(SF|RSA|DSA|EC))$/i;

const entries = (file) => {
  const buf = readFileSync(file);
  let eocd = buf.length - 22;
  while (eocd >= 0 && buf.readUInt32LE(eocd) !== 0x06054b50) eocd -= 1;
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const out = new Map();
  for (let i = 0; i < count; i += 1) {
    const method = buf.readUInt16LE(p + 10);
    const size = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nameLen);
    const dataStart = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const raw = buf.subarray(dataStart, dataStart + size);
    const data = method === 8 ? inflateRawSync(raw) : raw;
    if (!SIGNATURE.test(name)) out.set(name, createHash('sha256').update(data).digest('hex'));
    p += 46 + nameLen + extraLen + commentLen;
  }
  return out;
};

const compare = (a, b) => {
  const ea = entries(a);
  const eb = entries(b);
  const names = [...new Set([...ea.keys(), ...eb.keys()])].sort();
  const differing = names.filter((n) => ea.get(n) !== eb.get(n));
  return { entries: names.length, differing };
};

const [, , apk1, apk2, aab1, aab2] = process.argv;
const result = { apk: compare(apk1, apk2), aab: compare(aab1, aab2) };
result.identicalUnsignedContent =
  result.apk.differing.length === 0 && result.aab.differing.length === 0;
console.log(JSON.stringify(result, null, 2));
process.exit(result.identicalUnsignedContent ? 0 : 1);
