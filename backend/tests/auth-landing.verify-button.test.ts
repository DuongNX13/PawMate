import vm from 'node:vm';

import { buildApp } from '../src/app';

const ANDROID =
  'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36';
const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1';
const MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15';
const WINDOWS =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36';

type FakeElement = {
  dataset: Record<string, string>;
  textContent: string;
  hidden: boolean;
  disabled: boolean;
  click: () => Promise<void>;
  addEventListener: (
    type: string,
    listener: () => void | Promise<void>,
  ) => void;
};

const fakeElement = (hidden: boolean): FakeElement => {
  const element: FakeElement = {
    dataset: {},
    textContent: '',
    hidden,
    disabled: false,
    click: async () => undefined,
    addEventListener: (type, listener) => {
      if (type === 'click') {
        element.click = async () => listener();
      }
    },
  };
  return element;
};

const loadPage = async () => {
  const app = buildApp({ logger: false });
  await app.ready();
  const { body } = await app.inject({ method: 'GET', url: '/auth/callback' });
  await app.close();
  return body;
};

const inlineScript = (html: string) => {
  const open = '<script>';
  const start = html.indexOf(open);
  const end = html.indexOf('</script>', start);
  if (start < 0 || end < 0) {
    throw new Error('missing inline script');
  }
  return html.slice(start + open.length, end);
};

type PageOptions = {
  userAgent?: string;
  maxTouchPoints?: number;
  hash?: string;
  search?: string;
  status?: number;
};

const runPage = (
  html: string,
  {
    userAgent = WINDOWS,
    maxTouchPoints = 0,
    hash = '',
    search = '',
    status = 200,
  }: PageOptions,
) => {
  const elements = new Map(
    ['card', 'title', 'detail', 'next', 'verify', 'notice'].map((id) => [
      id,
      fakeElement(['next', 'verify', 'notice'].includes(id)),
    ]),
  );
  const fetchMock = jest.fn(async () => ({ ok: status < 400, status }));
  const location = { hash, search, href: 'https://pawmate.test/auth/callback' };
  const script = inlineScript(html);
  vm.runInNewContext(script, {
    document: { getElementById: (id: string) => elements.get(id) },
    navigator: { userAgent, maxTouchPoints },
    window: { location },
    URLSearchParams,
    fetch: fetchMock,
  });
  return {
    element: (id: string) => elements.get(id) as FakeElement,
    fetchMock,
    location,
  };
};

const VERIFIED_HASH = '#access_token=x';
const TOKEN_SEARCH = '?token_hash=abc&type=signup';
const SUCCESS = 'Đã xác thực thành công';
const APP_LINK = 'pawmate://auth/callback';

describe('auth landing page verify button', () => {
  let html: string;

  beforeAll(async () => {
    html = await loadPage();
  });

  it('labels the button and never shows the backend service name', () => {
    expect(html).toMatch(/<button[^>]*id="verify"[^>]*>Xác thực<\/button>/);
    expect(html).not.toContain('PawMate Backend');
  });

  it('shows the success notice after the click', async () => {
    const page = runPage(html, { hash: VERIFIED_HASH });
    expect(page.element('verify').hidden).toBe(false);
    expect(page.element('notice').hidden).toBe(true);

    await page.element('verify').click();

    expect(page.element('notice').hidden).toBe(false);
    expect(page.element('notice').textContent).toContain(SUCCESS);
    expect(page.fetchMock).not.toHaveBeenCalled();
  });

  it('verifies a token link once, and only after the click', async () => {
    const page = runPage(html, { search: TOKEN_SEARCH });
    expect(page.fetchMock).not.toHaveBeenCalled();

    await page.element('verify').click();
    await page.element('verify').click();

    expect(page.fetchMock).toHaveBeenCalledTimes(1);
    expect(page.element('notice').textContent).toContain(SUCCESS);
  });

  it('explains how to resend when the token is rejected', async () => {
    const page = runPage(html, { search: TOKEN_SEARCH, status: 400 });

    await page.element('verify').click();

    expect(page.element('card').dataset.state).toBe('error');
    expect(page.element('verify').hidden).toBe(true);
    expect(page.element('notice').textContent).not.toContain(SUCCESS);
    expect(page.element('next').textContent).toContain('Gửi lại email');
  });

  it.each([429, 503])('lets people try again after a %s', async (status) => {
    const page = runPage(html, { search: TOKEN_SEARCH, status });

    await page.element('verify').click();

    expect(page.element('verify').hidden).toBe(false);
    expect(page.element('verify').disabled).toBe(false);
    expect(page.element('notice').textContent).toContain('Bấm lại');
  });

  it('hides the button for an expired link', () => {
    const page = runPage(html, {
      hash: '#error_description=x&error_code=otp_expired',
    });

    expect(page.element('title').textContent).toBe('Liên kết đã hết hạn');
    expect(page.element('verify').hidden).toBe(true);
  });

  it('hides the button when the page has nothing to verify', () => {
    expect(runPage(html, {}).element('verify').hidden).toBe(true);
  });

  it.each([
    ['Android', ANDROID, 5],
    ['iPhone', IPHONE, 5],
    ['iPad with a desktop user agent', MAC, 5],
  ])(
    'opens the app after success on %s',
    async (_, userAgent, maxTouchPoints) => {
      const page = runPage(html, {
        userAgent,
        maxTouchPoints,
        hash: VERIFIED_HASH,
      });

      await page.element('verify').click();

      expect(page.location.href).toBe(APP_LINK);
      expect(page.element('notice').textContent).toContain(SUCCESS);
    },
  );

  it.each([
    ['Windows', WINDOWS],
    ['Mac', MAC],
  ])('stays on the page on %s', async (_, userAgent) => {
    const page = runPage(html, { userAgent, hash: VERIFIED_HASH });

    await page.element('verify').click();

    expect(page.location.href).not.toBe(APP_LINK);
  });
});
