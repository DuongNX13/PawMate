import http2 from 'node:http2';
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {extractGrpcPayload, extractImageBytes, isPng} from './grpc-screenshot-lib.mjs';

const [runRoot, outputPath] = process.argv.slice(2);
if (!runRoot || !outputPath) throw new Error('runRoot output.png required');
if (existsSync(outputPath)) throw new Error('preserve screenshot evidence');
const owner = JSON.parse(readFileSync(resolve(runRoot, 'device-owner.json'), 'utf8').replace(/^\uFEFF/, ''));
if (owner.serial !== 'emulator-5556' || !Number.isInteger(owner.grpc_port) || owner.grpc_port <= 0) throw new Error('unowned gRPC emulator');
const client = http2.connect(`http://127.0.0.1:${owner.grpc_port}`);
client.on('error', () => {});
try {
  const response = await new Promise((resolvePromise, rejectPromise) => {
    const request = client.request({':method':'POST',':path':'/android.emulation.control.EmulatorController/getScreenshot','content-type':'application/grpc',te:'trailers'});
    const chunks=[];let status='';let httpStatus=0;
    request.setTimeout(5000,()=>{request.close(http2.constants.NGHTTP2_CANCEL);rejectPromise(new Error('screenshot deadline'));});
    request.on('response',headers=>{httpStatus=headers[':status'];status=String(headers['grpc-status']??'');});
    request.on('trailers',trailers=>{status=String(trailers['grpc-status']??status);});
    request.on('data',chunk=>chunks.push(chunk));request.on('error',rejectPromise);
    request.on('end',()=>{if(httpStatus!==200||status!=='0')rejectPromise(new Error(`screenshot rejected http=${httpStatus} grpc=${status}`));else resolvePromise(Buffer.concat(chunks));});
    request.end(Buffer.alloc(5));
  });
  const image=extractImageBytes(extractGrpcPayload(response));
  if(!isPng(image))throw new Error('emulator screenshot is not PNG');
  writeFileSync(outputPath,image);
  console.log(JSON.stringify({status:'PNG_CAPTURED',bytes:image.length,output:resolve(outputPath)}));
} finally { client.close(); }
