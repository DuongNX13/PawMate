export function providerObjectUrl(base, surface, bucket, key) {
  if (!['public', 'authenticated'].includes(surface)) throw new Error('INVALID_SURFACE');
  const parsed = new URL(base);
  if (parsed.origin !== 'https://qeoowayxfqyhfcgnrfnv.supabase.co') throw new Error('WRONG_PROJECT');
  if (!/^[a-z0-9-]+$/.test(bucket) || key.split('/').some(p => !p || p === '.' || p === '..')) {
    throw new Error('INVALID_OBJECT_PATH');
  }
  const endpoint = `/storage/v1/object/${surface}/${bucket}/${key.split('/').map(encodeURIComponent).join('/')}`;
  return new URL(endpoint, parsed.origin).href;
}
