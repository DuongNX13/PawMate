import { createHash } from 'node:crypto';

import { buildApp } from '../src/app';
import { loadEnv } from '../src/config/env';

const sha256 = (value: string) =>
  `'sha256-${createHash('sha256').update(value, 'utf8').digest('base64')}'`;

const inlineBlock = (html: string, tag: 'style' | 'script') => {
  const match = html.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`));
  if (!match) {
    throw new Error(`missing <${tag}> block`);
  }
  return match[1];
};

const directives = (header: string) =>
  new Map(
    header.split(';').map((part) => {
      const [name, ...values] = part.trim().split(/\s+/);
      return [name, values] as const;
    }),
  );

describe('auth landing page content security policy', () => {
  it.each(['/', '/auth/callback'])(
    'lets %s run only its own inline style and script',
    async (url) => {
      const app = buildApp({ logger: false }, { config: { ...loadEnv(), nodeEnv: 'test' } });
      await app.ready();

      const response = await app.inject({ method: 'GET', url });
      const policy = directives(String(response.headers['content-security-policy']));

      expect(policy.get('default-src')).toEqual(["'none'"]);
      expect(policy.get('style-src')).toEqual([sha256(inlineBlock(response.body, 'style'))]);
      expect(policy.get('script-src')).toEqual([sha256(inlineBlock(response.body, 'script'))]);
      expect(policy.get('connect-src')).toEqual(["'self'"]);
      expect(policy.get('frame-ancestors')).toEqual(["'none'"]);
      expect(policy.get('base-uri')).toEqual(["'none'"]);
      expect(policy.get('form-action')).toEqual(["'none'"]);
      expect(response.headers['x-frame-options']).toBe('DENY');
      await app.close();
    },
  );

  it('keeps the strict policy on JSON routes', async () => {
    const app = buildApp({ logger: false }, { config: { ...loadEnv(), nodeEnv: 'test' } });
    await app.ready();

    const response = await app.inject({ method: 'GET', url: '/health' });

    expect(response.headers['content-security-policy']).toBe(
      "default-src 'none'; frame-ancestors 'none'",
    );
    await app.close();
  });
});
