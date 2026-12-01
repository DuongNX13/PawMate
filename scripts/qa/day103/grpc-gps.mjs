import http2 from 'node:http2';
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {extractGrpcPayload} from './grpc-screenshot-lib.mjs';
import {decodeGpsState, describeGps} from './grpc-gps-lib.mjs';

const [runRoot, latitudeArg, longitudeArg, evidenceName = 'grpc-gps.json'] = process.argv.slice(2);
if (!runRoot || latitudeArg === undefined || longitudeArg === undefined) throw new Error('runRoot latitude longitude [evidence.json] required');
const owner = JSON.parse(readFileSync(resolve(runRoot, 'device-owner.json'), 'utf8').replace(/^\uFEFF/, ''));
if (owner.serial !== 'emulator-5556' || !Number.isInteger(owner.grpc_port) || owner.grpc_port <= 0) throw new Error('unowned gRPC emulator');
if (!/^[A-Za-z0-9_.-]+\.json$/.test(evidenceName)) throw new Error('invalid evidence name');
const output = resolve(runRoot, evidenceName);
if (existsSync(output)) throw new Error('preserve first GPS evidence');
const state = {latitude: Number(latitudeArg), longitude: Number(longitudeArg), satellites: 8};
const described = describeGps(state);
const evidence = {run_id: owner.run_id, driver: 'android.emulation.control.EmulatorController/setGps', state, started_at: new Date().toISOString(), request_sha256: described.sha256, exit_code: 1};
const client = http2.connect(`http://127.0.0.1:${owner.grpc_port}`);
client.on('error', () => {});
try {
  const response = await new Promise((resolvePromise, rejectPromise) => {
    const request = client.request({':method':'POST',':path':'/android.emulation.control.EmulatorController/setGps','content-type':'application/grpc',te:'trailers'});
    const chunks=[];let grpcStatus='';let httpStatus=0;
    request.setTimeout(5000,()=>{request.close(http2.constants.NGHTTP2_CANCEL);rejectPromise(new Error('setGps deadline'));});
    request.on('response',headers=>{httpStatus=headers[':status'];grpcStatus=String(headers['grpc-status']??'');});
    request.on('trailers',trailers=>{grpcStatus=String(trailers['grpc-status']??grpcStatus);});
    request.on('data',chunk=>chunks.push(chunk));request.on('error',rejectPromise);
    request.on('end',()=>{if(httpStatus!==200||grpcStatus!=='0')rejectPromise(new Error(`setGps rejected http=${httpStatus} grpc=${grpcStatus}`));else resolvePromise(Buffer.concat(chunks));});
    request.end(described.frame);
  });
  evidence.http_status=200;evidence.grpc_status='0';evidence.response_bytes=response.length;evidence.exit_code=0;evidence.finished_at=new Date().toISOString();
  await delay(1500);
  const controllerResponse = await new Promise((resolvePromise, rejectPromise) => {
    const request = client.request({':method':'POST',':path':'/android.emulation.control.EmulatorController/getGps','content-type':'application/grpc',te:'trailers'});
    const chunks=[];let grpcStatus='';let httpStatus=0;
    request.setTimeout(5000,()=>{request.close(http2.constants.NGHTTP2_CANCEL);rejectPromise(new Error('getGps deadline'));});
    request.on('response',headers=>{httpStatus=headers[':status'];grpcStatus=String(headers['grpc-status']??'');});
    request.on('trailers',trailers=>{grpcStatus=String(trailers['grpc-status']??grpcStatus);});
    request.on('data',chunk=>chunks.push(chunk));request.on('error',rejectPromise);
    request.on('end',()=>{if(httpStatus!==200||grpcStatus!=='0')rejectPromise(new Error(`getGps rejected http=${httpStatus} grpc=${grpcStatus}`));else resolvePromise(Buffer.concat(chunks));});
    request.end(Buffer.alloc(5));
  });
  evidence.controller_state=decodeGpsState(extractGrpcPayload(controllerResponse));
  if (Math.abs(evidence.controller_state.latitude-state.latitude)>1e-9 || Math.abs(evidence.controller_state.longitude-state.longitude)>1e-9) throw new Error('controller GPS state mismatch');
  writeFileSync(output,JSON.stringify(evidence,null,2));
  console.log(JSON.stringify({status:'GPS_INJECTED_REQUIRES_DEVICE_ORACLE',latitude:state.latitude,longitude:state.longitude,evidence:output}));
} catch (error) {
  evidence.error=String(error?.stack??error);evidence.finished_at=new Date().toISOString();writeFileSync(output,JSON.stringify(evidence,null,2));throw error;
} finally {client.close();}
