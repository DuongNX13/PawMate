import { buildApp } from '../src/app';
import { buildTestConfig } from './helpers/rescue-read-fixtures';

const openPage = async () => {
  const app = buildApp({ logger: false }, { config: buildTestConfig() });
  const response = await app.inject({ method: 'GET', url: '/delete-account' });
  await app.close();
  return response;
};

describe('Account deletion web page', () => {
  it('names the app and says what is removed and what stays', async () => {
    const response = await openPage();
    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toContain('text/html');
    expect(response.body).toContain('Xóa tài khoản PawMate');
    expect(response.body).toContain('không thể hoàn tác');
    expect(response.body).toContain('sao lưu');
  });

  it('labels both fields and never puts the email in an address', async () => {
    const { body } = await openPage();
    expect(body).toContain('<label for="email">');
    expect(body).toContain('<label for="code">');
    expect(body).toContain("fetch('/account/deletion/' + path");
    expect(body).not.toMatch(/method="get"/i);
  });

  it('runs only its own style and script', async () => {
    const policy = (await openPage()).headers['content-security-policy'];
    expect(policy).toContain("default-src 'none'");
    expect(policy).toMatch(/script-src 'sha256-[^']+'/);
    expect(policy).toMatch(/style-src 'sha256-[^']+'/);
    expect(policy).not.toContain('unsafe-inline');
  });
});
