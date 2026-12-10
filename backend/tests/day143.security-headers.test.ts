import { buildApp } from '../src/app';
import { loadEnv } from '../src/config/env';

describe('Day 143 security headers', () => {
  it.each(['/health', '/route-that-does-not-exist'])(
    'sets hardening headers on %s',
    async (url) => {
      const app = buildApp({ logger: false }, { config: { ...loadEnv(), nodeEnv: 'test' } });
      await app.ready();

      const response = await app.inject({ method: 'GET', url });

      expect(response.headers['strict-transport-security']).toBe(
        'max-age=31536000; includeSubDomains',
      );
      expect(response.headers['x-content-type-options']).toBe('nosniff');
      expect(response.headers['x-frame-options']).toBe('DENY');
      expect(response.headers['content-security-policy']).toBe(
        "default-src 'none'; frame-ancestors 'none'",
      );
      expect(response.headers['referrer-policy']).toBe('no-referrer');
      expect(response.headers['x-powered-by']).toBeUndefined();
      await app.close();
    },
  );
});
