import test from 'node:test';
import assert from 'node:assert/strict';
import { providerObjectUrl } from './day137-provider-url-r20.mjs';

test('trailing slash cannot create double slash in allowlisted provider path', () => {
  const base = 'https://qeoowayxfqyhfcgnrfnv.supabase.co/';
  const url = process.env.DAY137_URL_COUNTERFACTUAL === '1'
    ? base + '/storage/v1/object/public/adoption-chat-media-private/owned/image.png'
    : providerObjectUrl(base, 'public', 'adoption-chat-media-private', 'owned/image.png');
  assert.equal(new URL(url).pathname,
    '/storage/v1/object/public/adoption-chat-media-private/owned/image.png');
});
test('project and traversal remain exact, with or without slash', () => {
  for (const base of ['https://qeoowayxfqyhfcgnrfnv.supabase.co',
    'https://qeoowayxfqyhfcgnrfnv.supabase.co/']) {
    assert.equal(new URL(providerObjectUrl(base, 'public', 'review-photos', 'owned/cute.png')).origin,
      'https://qeoowayxfqyhfcgnrfnv.supabase.co');
  }
  assert.throws(() => providerObjectUrl('https://another.invalid', 'public', 'review-photos', 'owned/a'));
  assert.throws(() => providerObjectUrl('https://qeoowayxfqyhfcgnrfnv.supabase.co', 'public', 'review-photos', '../a'));
});
