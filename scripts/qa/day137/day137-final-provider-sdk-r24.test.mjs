import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createFinalProviderGuard } from '../../../backend/scripts/day137-final-provider-boundary-r24.mjs';
const requireBackend = createRequire(new URL('../../../backend/package.json', import.meta.url));
const { createClient } = requireBackend('@supabase/supabase-js');
const origin = 'https://qeoowayxfqyhfcgnrfnv.supabase.co';
const user = '11111111-1111-4111-8111-111111111111', media = '22222222-2222-4222-8222-222222222222';

// Installed real SDK with an explicitly synthetic, no-network transport.
// No configured key, provider account, production endpoint or budget is used.
test('native installed SDK omits x-upsert for upsert=false; guard accepts that exact behavior', async () => {
  const emails = Array.from({ length: 5 }, (_, i) => `sdk-unit-${i}@pawmate.test`);
  const guard = createFinalProviderGuard({ emails, buckets: ['staging', 'public', 'private'] });
  const key = user + '/' + media + '/original.png'; guard.ticket('staging', key);
  const observed = [];
  const transport = async (input, init = {}) => {
    const url = new URL(typeof input === 'string' ? input : input.url);
    const headers = new Headers(init.headers);
    observed.push({ method: init.method, path: url.pathname, xUpsert: headers.get('x-upsert') });
    const op = guard.check(url, init.method, JSON.parse(init.body), headers);
    assert.equal(op, 'owned_signed_ticket');
    return new Response(JSON.stringify({ url: '/object/upload/sign/staging/' + key + '?token=synthetic_unit_value' }), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  const sdk = createClient(origin, 'synthetic-unit-key', { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }, global: { fetch: transport } });
  const result = await sdk.storage.from('staging').createSignedUploadUrl(key, { upsert: false });
  assert.equal(result.error, null);
  assert.equal(observed.length, 1); assert.equal(observed[0].xUpsert, null);
  assert(result.data.signedUrl.includes('/staging/' + key));
  assert.equal(result.data.token, 'synthetic_unit_value');
});

test('guard still rejects true staging upsert and unowned object reads', () => {
  const emails = Array.from({ length: 5 }, (_, i) => `sdk-unit-${i}@pawmate.test`);
  const guard = createFinalProviderGuard({ emails, buckets: ['staging', 'public', 'private'] });
  const key = user + '/' + media + '/original.png'; guard.ticket('staging', key);
  assert.throws(() => guard.check(new URL(origin + '/storage/v1/object/upload/sign/staging/' + key), 'POST', {}, new Headers({ 'x-upsert': 'true' })));
  assert.throws(() => guard.check(new URL(origin + '/storage/v1/object/public/' + key), 'GET', undefined, new Headers()));
});
