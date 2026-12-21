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
  click?: () => void;
  addEventListener: (type: string, listener: () => void) => void;
};

const fakeElement = (hidden = false): FakeElement => {
  const element: FakeElement = {
    dataset: {},
    textContent: '',
    hidden,
    addEventListener: (type, listener) => {
      if (type === 'click') {
        element.click = listener;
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

const runPage = (
  html: string,
  {
    userAgent,
    maxTouchPoints = 0,
    hash = '#access_token=x',
  }: {
    userAgent: string;
    maxTouchPoints?: number;
    hash?: string;
  },
) => {
  const elements = new Map(
    ['card', 'title', 'detail', 'next', 'open-app', 'app-hint'].map((id) => [
      id,
      fakeElement(id === 'next' || id === 'app-hint'),
    ]),
  );
  const timers: Array<() => void> = [];
  const document = {
    visibilityState: 'visible',
    getElementById: (id: string) => elements.get(id),
  };
  const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1] ?? '';
  vm.runInNewContext(script, {
    document,
    navigator: { userAgent, maxTouchPoints },
    window: { location: { hash, search: '' } },
    URLSearchParams,
    setTimeout: (callback: () => void) => timers.push(callback),
  });
  return {
    document,
    element: (id: string) => elements.get(id) as FakeElement,
    runTimers: () => timers.splice(0).forEach((callback) => callback()),
  };
};

describe('auth landing page open-app button', () => {
  let html: string;

  beforeAll(async () => {
    html = await loadPage();
  });

  it('names the app, not the backend service', () => {
    expect(html).toContain('>Mở PawMate</a>');
    expect(html).not.toContain('PawMate Backend');
  });

  it.each([
    ['Windows', WINDOWS],
    ['Mac', MAC],
  ])('tells %s users to continue on their phone', (_, userAgent) => {
    const page = runPage(html, { userAgent });

    expect(page.element('card').dataset.device).toBe('desktop');
    expect(page.element('app-hint').hidden).toBe(false);
    expect(page.element('app-hint').textContent).toContain('điện thoại');
  });

  it.each([
    ['Android', ANDROID, 5],
    ['iPhone', IPHONE, 5],
    ['iPad with a desktop user agent', MAC, 5],
  ])('keeps the button on %s', (_, userAgent, maxTouchPoints) => {
    const page = runPage(html, { userAgent, maxTouchPoints });

    expect(page.element('card').dataset.device).toBe('phone');
    expect(page.element('app-hint').hidden).toBe(true);
  });

  it('explains what to do when the phone did not open the app', () => {
    const page = runPage(html, { userAgent: ANDROID, maxTouchPoints: 5 });

    page.element('open-app').click?.();
    expect(page.element('app-hint').hidden).toBe(true);
    page.runTimers();

    expect(page.element('app-hint').hidden).toBe(false);
    expect(page.element('app-hint').textContent).toContain('chưa mở');
  });

  it('stays quiet when the app opened', () => {
    const page = runPage(html, { userAgent: ANDROID, maxTouchPoints: 5 });

    page.element('open-app').click?.();
    page.document.visibilityState = 'hidden';
    page.runTimers();

    expect(page.element('app-hint').hidden).toBe(true);
  });

  it('keeps the resend steps when verification failed on a computer', () => {
    const page = runPage(html, {
      userAgent: WINDOWS,
      hash: '#error_description=x&error_code=otp_expired',
    });

    expect(page.element('next').textContent).toContain('Gửi lại email');
    expect(page.element('app-hint').hidden).toBe(false);
  });
});
