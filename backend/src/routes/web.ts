import { createHash } from 'node:crypto';

import { type FastifyPluginAsync, type FastifyReply } from 'fastify';

// The name people see in the store, not the backend service name (APP_NAME).
const appName = 'PawMate';

const buildAuthLandingHtml = () => `<!doctype html>
<html lang="vi">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Xác minh email - ${appName}</title>
    <style>
      :root {
        color-scheme: light dark;
        --bg: #f6f1e9;
        --surface: #fffdf9;
        --text: #17302d;
        --muted: #5b6b68;
        --brand: #155e63;
        --brand-ink: #ffffff;
        --ok: #2f6b52;
        --warn: #9a3412;
        --line: #e6ddd0;
      }

      @media (prefers-color-scheme: dark) {
        :root {
          --bg: #101a19;
          --surface: #162423;
          --text: #e8efe9;
          --muted: #a3b3af;
          --brand: #5fb3a8;
          --brand-ink: #0c1716;
          --ok: #7cc49b;
          --warn: #f0a07a;
          --line: #263836;
        }
      }

      * { box-sizing: border-box; }

      body {
        margin: 0;
        min-height: 100vh;
        display: grid;
        place-items: center;
        padding: 24px 16px;
        background: var(--bg);
        color: var(--text);
        font-family: "Be Vietnam Pro", "Segoe UI", system-ui, sans-serif;
        font-size: 16px;
        line-height: 1.55;
      }

      main {
        width: 100%;
        max-width: 440px;
        background: var(--surface);
        border: 1px solid var(--line);
        border-radius: 20px;
        padding: 32px 28px 28px;
        text-align: center;
      }

      .mark {
        width: 56px;
        height: 56px;
        margin: 0 auto 20px;
        color: var(--brand);
      }

      main[data-state="success"] .mark { color: var(--ok); }
      main[data-state="error"] .mark { color: var(--warn); }

      h1 {
        margin: 0 0 8px;
        font-size: 24px;
        line-height: 1.25;
      }

      p { margin: 0; color: var(--muted); }

      .next {
        margin-top: 16px;
        font-size: 14px;
      }

      .button {
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 48px;
        margin-top: 24px;
        border-radius: 12px;
        background: var(--brand);
        color: var(--brand-ink);
        font-weight: 600;
        text-decoration: none;
      }

      .button:focus-visible {
        outline: 3px solid var(--text);
        outline-offset: 3px;
      }

      main[data-state="pending"] .button,
      main[data-state="pending"] #app-hint,
      main[data-device="desktop"] .button { display: none; }
    </style>
  </head>
  <body>
    <main id="card" data-state="pending" aria-live="polite">
      <svg class="mark" viewBox="0 0 64 64" aria-hidden="true" fill="currentColor">
        <ellipse cx="14" cy="26" rx="6" ry="8" />
        <ellipse cx="26" cy="14" rx="6" ry="8" />
        <ellipse cx="38" cy="14" rx="6" ry="8" />
        <ellipse cx="50" cy="26" rx="6" ry="8" />
        <path d="M32 30c-9 0-17 10-17 18 0 6 5 9 10 8 3-1 5-2 7-2s4 1 7 2c5 1 10-2 10-8 0-8-8-18-17-18z" />
      </svg>
      <h1 id="title">Đang xác minh email</h1>
      <p id="detail">Chờ một chút nhé.</p>
      <p id="next" class="next" hidden></p>
      <a id="open-app" class="button" href="pawmate://auth/callback">Mở ${appName}</a>
      <p id="app-hint" class="next" hidden></p>
    </main>

    <script>
      const card = document.getElementById('card');
      const titleEl = document.getElementById('title');
      const detailEl = document.getElementById('detail');
      const nextEl = document.getElementById('next');

      const openAppEl = document.getElementById('open-app');
      const appHintEl = document.getElementById('app-hint');

      // iPadOS reports a Mac user agent, but Macs have no touch points.
      const isPhone =
        /Android|iPhone|iPad|iPod/.test(navigator.userAgent) ||
        (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1);
      const appOpenWaitMs = 2500;

      const showAppHint = (text) => {
        appHintEl.textContent = text;
        appHintEl.hidden = false;
      };

      card.dataset.device = isPhone ? 'phone' : 'desktop';
      if (!isPhone) {
        showAppHint('Bạn đang xem trang này trên máy tính. Hãy mở app ${appName} trên điện thoại để tiếp tục.');
      }

      // Browsers do not report a failed app link; the page just stays visible.
      openAppEl.addEventListener('click', () => {
        setTimeout(() => {
          if (document.visibilityState === 'visible') {
            showAppHint('App chưa mở? Hãy mở ${appName} từ màn hình chính. Nếu máy chưa có app hoặc đang dùng bản cũ, hãy cài bản mới nhất.');
          }
        }, appOpenWaitMs);
      });

      const show = ({ state, title, detail, next }) => {
        card.dataset.state = state;
        titleEl.textContent = title;
        detailEl.textContent = detail;
        nextEl.hidden = !next;
        nextEl.textContent = next || '';
      };

      const verified = () => show({
        state: 'success',
        title: 'Email đã được xác minh',
        detail: 'Mở app và đăng nhập bằng email, mật khẩu bạn vừa tạo.',
      });

      const failed = (expired) => show({
        state: 'error',
        title: expired ? 'Liên kết đã hết hạn' : 'Chưa xác minh được email',
        detail: expired
          ? 'Liên kết xác minh chỉ dùng được một lần và có thời hạn.'
          : 'Liên kết này không còn dùng được.',
        next: 'Trong app, chọn "Gửi lại email" rồi bấm liên kết trong email mới nhất.',
      });

      const hashParams = new URLSearchParams(window.location.hash.slice(1));
      const queryParams = new URLSearchParams(window.location.search);
      const tokenHash = queryParams.get('token_hash');
      const emailType = queryParams.get('type');

      const handleHashResult = () => {
        if (hashParams.get('error_description')) {
          failed(hashParams.get('error_code') === 'otp_expired');
          return true;
        }
        if (hashParams.get('access_token') || hashParams.get('refresh_token')) {
          verified();
          return true;
        }
        return false;
      };

      const verifyFromTokenHash = async () => {
        if (!tokenHash || !emailType) {
          return false;
        }
        try {
          const response = await fetch('/auth/verify-email', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ tokenHash }),
          });
          if (!response.ok) {
            throw new Error('verify_failed');
          }
          verified();
        } catch {
          failed(false);
        }
        return true;
      };

      const main = async () => {
        if (handleHashResult() || (await verifyFromTokenHash())) {
          return;
        }
        show({
          state: 'idle',
          title: '${appName}',
          detail: 'Trang này dùng để xác minh email. Hãy mở liên kết trong email ${appName} gửi bạn.',
        });
      };

      void main();
    </script>
  </body>
</html>`;

const inlineHash = (html: string, tag: 'style' | 'script') => {
  const match = html.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`));
  if (!match) {
    throw new Error(`Auth landing page is missing its <${tag}> block`);
  }
  return `'sha256-${createHash('sha256').update(match[1], 'utf8').digest('base64')}'`;
};

// Allows exactly the page's own inline style and script, plus the same-origin
// fetch to /auth/verify-email; everything else stays blocked.
export const buildAuthLandingPolicy = (html: string) =>
  [
    "default-src 'none'",
    `style-src ${inlineHash(html, 'style')}`,
    `script-src ${inlineHash(html, 'script')}`,
    "connect-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
  ].join('; ');

const webRoute: FastifyPluginAsync = async (app) => {
  const html = buildAuthLandingHtml();
  const policy = buildAuthLandingPolicy(html);

  const sendLandingPage = (reply: FastifyReply) =>
    reply
      .type('text/html; charset=utf-8')
      .header('content-security-policy', policy)
      .send(html);

  app.get('/', async (_, reply) => sendLandingPage(reply));
  app.get('/auth/callback', async (_, reply) => sendLandingPage(reply));
};

export default webRoute;
