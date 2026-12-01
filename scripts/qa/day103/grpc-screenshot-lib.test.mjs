import test from 'node:test';
import assert from 'node:assert/strict';
import {extractGrpcPayload,extractImageBytes,isPng,readVarint} from './grpc-screenshot-lib.mjs';

test('extracts PNG bytes from emulator Image protobuf in a gRPC frame',()=>{
 const png=Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a,1,2,3]);
 const protobuf=Buffer.concat([Buffer.from([0x22,png.length]),png]);
 const frame=Buffer.alloc(5+protobuf.length);frame.writeUInt32BE(protobuf.length,1);protobuf.copy(frame,5);
 assert.equal(isPng(extractImageBytes(extractGrpcPayload(frame))),true);
});

test('rejects malformed framing and missing image fields',()=>{
 assert.throws(()=>extractGrpcPayload(Buffer.from([0,0,0,0,2,1])),/length mismatch/);
 assert.throws(()=>extractImageBytes(Buffer.from([0x08,0x01])),/missing/);
 assert.deepEqual(readVarint(Buffer.from([0xac,0x02])),{value:300,offset:2});
});
