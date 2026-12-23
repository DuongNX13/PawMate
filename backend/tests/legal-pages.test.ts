import { buildApp } from '../src/app';
import { buildAuthLandingPolicy } from '../src/routes/web';
import { CURRENT_TERMS_VERSION } from '../src/services/auth/terms';
import { buildTestConfig } from './helpers/rescue-read-fixtures';

const PAGES = ['/privacy', '/terms'];

describe('Legal pages', () => {
  const app = buildApp({ logger: false }, { config: buildTestConfig() });

  afterAll(() => app.close());

  it.each(PAGES)('serves %s as a page without scripts', async (url) => {
    const response = await app.inject({ method: 'GET', url });

    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toBe('text/html; charset=utf-8');
    expect(response.body).not.toContain('<script');
    expect(response.headers['content-security-policy']).toBe(
      buildAuthLandingPolicy(response.body),
    );
    expect(response.headers['content-security-policy']).not.toContain(
      'script-src',
    );
  });

  it.each(PAGES)('%s shows the version people accept', async (url) => {
    const { body } = await app.inject({ method: 'GET', url });

    expect(body).toContain(
      CURRENT_TERMS_VERSION.split('-').reverse().join('/'),
    );
  });

  it('links the privacy policy to account deletion and the terms', async () => {
    const { body } = await app.inject({ method: 'GET', url: '/privacy' });

    expect(body).toContain('href="/delete-account"');
    expect(body).toContain('href="/terms"');
  });

  it.each(PAGES)('%s has no missing details', async (url) => {
    const { body } = await app.inject({ method: 'GET', url });

    expect(body).not.toContain('CẦN BỔ SUNG');
  });
});
