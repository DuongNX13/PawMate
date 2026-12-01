import http2 from 'node:http2';
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {describeFrame, validateRecipe, TALKBACK_SCROLL_TIMING} from './grpc-touch-lib.mjs';

const [runRoot, recipePath] = process.argv.slice(2);
if (!runRoot || !recipePath) throw new Error('runRoot recipe.json required');
const owner = JSON.parse(readFileSync(resolve(runRoot, 'device-owner.json'), 'utf8').replace(/^\uFEFF/, ''));
if (owner.serial !== 'emulator-5556') throw new Error('unsupported or unowned serial');
if (!Number.isInteger(owner.grpc_port) || owner.grpc_port <= 0) throw new Error('owned emulator has no gRPC port');
const recipe = validateRecipe(JSON.parse(readFileSync(recipePath, 'utf8').replace(/^\uFEFF/, '')));
if (typeof recipe.source_checkpoint !== 'string' || !existsSync(resolve(runRoot, recipe.source_checkpoint))) {
  throw new Error('observed checkpoint required');
}
const output = resolve(runRoot, `grpc-gesture-${recipe.id}.json`);
if (existsSync(output)) throw new Error('preserve first attempt');

const evidence = {
  input_method: 'automated_emulator_grpc_touch',
  driver: 'android.emulation.control.EmulatorController/sendTouch',
  run_id: owner.run_id ?? null,
  grpc_port: owner.grpc_port,
  recipe,
  started_at: new Date().toISOString(),
  requests: [],
  exit_code: 1,
  verdict: 'INPUT_SENT_REQUIRES_ORACLE',
};

const client = http2.connect(`http://127.0.0.1:${owner.grpc_port}`);
client.on('error', () => {});

async function sendTouch(touches) {
  const described = describeFrame(touches, 0);
  const started = performance.now();
  const record = {
    host_monotonic_ms: started,
    touches,
    request_bytes: described.bytes,
    request_sha256: described.sha256,
  };
  const response = await new Promise((resolvePromise, rejectPromise) => {
    const request = client.request({
      ':method': 'POST',
      ':path': '/android.emulation.control.EmulatorController/sendTouch',
      'content-type': 'application/grpc',
      te: 'trailers',
    });
    const chunks = [];
    let settled = false;
    const resolveOnce = (value) => { if (!settled) { settled = true; resolvePromise(value); } };
    const rejectOnce = (error) => { if (!settled) { settled = true; rejectPromise(error); } };
    request.setTimeout(3000, () => {
      rejectOnce(new Error('sendTouch deadline exceeded'));
      request.close(http2.constants.NGHTTP2_CANCEL);
    });
    request.on('response', (headers) => {
      record.http_status = headers[':status'];
      record.grpc_status_header = String(headers['grpc-status'] ?? '');
      record.grpc_message_header = String(headers['grpc-message'] ?? '');
    });
    request.on('trailers', (trailers) => { record.grpc_status = String(trailers['grpc-status'] ?? ''); record.grpc_message = String(trailers['grpc-message'] ?? ''); });
    request.on('data', (chunk) => chunks.push(chunk));
    request.on('error', rejectOnce);
    request.on('end', () => resolveOnce(Buffer.concat(chunks)));
    request.end(described.frame);
  });
  record.response_bytes = response.length;
  record.finished_monotonic_ms = performance.now();
  evidence.requests.push(record);
  const grpcStatus = record.grpc_status || record.grpc_status_header;
  if (record.http_status !== 200 || grpcStatus !== '0') {
    throw new Error(`sendTouch rejected: http=${record.http_status} grpc=${grpcStatus || 'missing'}`);
  }
}

function touch(x, y, identifier, pressure) {
  return {x, y, identifier, pressure, touch_major: 8, expiration: 1};
}

async function tap(x, y, identifier = 1) {
  await sendTouch([touch(x, y, identifier, 80)]);
  await delay(65);
  await sendTouch([touch(x, y, identifier, 0)]);
}

try {
  evidence.action_started_at = new Date().toISOString();
  if (recipe.kind === 'tap' || recipe.kind === 'double-tap') {
    const count = recipe.kind === 'double-tap' ? 2 : 1;
    for (let index = 0; index < count; index += 1) {
      await tap(recipe.x, recipe.y, index + 1);
      if (index + 1 < count) await delay(90);
    }
  } else if (recipe.kind === 'swipe') {
    await sendTouch([touch(recipe.x, recipe.y, 1, 80)]);
    for (let index = 1; index <= 12; index += 1) {
      await delay(15);
      await sendTouch([touch(
        Math.round(recipe.x + ((recipe.end_x - recipe.x) * index) / 12),
        Math.round(recipe.y + ((recipe.end_y - recipe.y) * index) / 12),
        1,
        80,
      )]);
    }
    await sendTouch([touch(recipe.end_x, recipe.end_y, 1, 0)]);
  } else {
    await sendTouch([touch(recipe.x, recipe.y, 1, 80), touch(recipe.x2, recipe.y2, 2, 80)]);
    await delay(TALKBACK_SCROLL_TIMING.initialHoldMs);
    for (let index = 1; index <= TALKBACK_SCROLL_TIMING.steps; index += 1) {
      await delay(TALKBACK_SCROLL_TIMING.stepDelayMs);
      await sendTouch([
        touch(Math.round(recipe.x + ((recipe.end_x - recipe.x) * index) / TALKBACK_SCROLL_TIMING.steps), Math.round(recipe.y + ((recipe.end_y - recipe.y) * index) / TALKBACK_SCROLL_TIMING.steps), 1, 80),
        touch(Math.round(recipe.x2 + ((recipe.end_x2 - recipe.x2) * index) / TALKBACK_SCROLL_TIMING.steps), Math.round(recipe.y2 + ((recipe.end_y2 - recipe.y2) * index) / TALKBACK_SCROLL_TIMING.steps), 2, 80),
      ]);
    }
    await sendTouch([touch(recipe.end_x, recipe.end_y, 1, 0), touch(recipe.end_x2, recipe.end_y2, 2, 0)]);
  }
  evidence.exit_code = 0;
} catch (error) {
  evidence.error = error instanceof Error ? error.message : String(error);
  process.exitCode = 1;
} finally {
  client.close();
  evidence.finished_at = new Date().toISOString();
  writeFileSync(output, JSON.stringify(evidence, null, 2));
}

console.log(JSON.stringify({exit_code: evidence.exit_code, evidence: output, verdict: evidence.verdict}));
