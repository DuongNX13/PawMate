import { createHash } from 'node:crypto';

import { type FastifyPluginAsync, type FastifyReply } from 'fastify';

import { buildAccountDeletionHtml } from './account-deletion-page';
import { buildPrivacyHtml, buildTermsHtml } from './legal-pages';

// The name people see in the store, not the backend service name (APP_NAME).
const appName = 'PawMate';

const buildAuthLandingHtml = () => `<!doctype html>
<html lang="vi">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Xác thực email - ${appName}</title>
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
        width: 100%;
        min-height: 48px;
        margin-top: 24px;
        border: 0;
        border-radius: 12px;
        background: var(--brand);
        color: var(--brand-ink);
        font: inherit;
        font-weight: 600;
        cursor: pointer;
      }

      .button:disabled { opacity: 0.6; cursor: progress; }

      .button:focus-visible {
        outline: 3px solid var(--text);
        outline-offset: 3px;
      }

      .notice {
        margin-top: 16px;
        padding: 12px 8px;
        border: 1px solid currentColor;
        border-radius: 12px;
        color: var(--warn);
        font-size: 12px;
        font-weight: 600;
      }

      main[data-state="success"] .notice { color: var(--ok); }

      [hidden] { display: none; }
    </style>
  </head>
  <body>
    <main id="card" data-state="ready">
      <svg class="mark" viewBox="0 0 64 64" aria-hidden="true" fill="currentColor">
        <ellipse cx="14" cy="26" rx="6" ry="8" />
        <ellipse cx="26" cy="14" rx="6" ry="8" />
        <ellipse cx="38" cy="14" rx="6" ry="8" />
        <ellipse cx="50" cy="26" rx="6" ry="8" />
        <path d="M32 30c-9 0-17 10-17 18 0 6 5 9 10 8 3-1 5-2 7-2s4 1 7 2c5 1 10-2 10-8 0-8-8-18-17-18z" />
      </svg>
      <h1 id="title">Xác thực email</h1>
      <p id="detail">Bấm nút bên dưới để xác thực email của bạn.</p>
      <p id="next" class="next" hidden></p>
      <button id="verify" class="button" type="button" hidden>Xác thực</button>
      <div aria-live="polite"><p id="notice" class="notice" hidden></p></div>
    </main>

    <script>
      const card = document.getElementById('card');
      const titleEl = document.getElementById('title');
      const detailEl = document.getElementById('detail');
      const nextEl = document.getElementById('next');
      const verifyEl = document.getElementById('verify');
      const noticeEl = document.getElementById('notice');

      const hashParams = new URLSearchParams(window.location.hash.slice(1));
      const queryParams = new URLSearchParams(window.location.search);
      const tokenHash = queryParams.get('type') && queryParams.get('token_hash');

      // iPadOS reports a Mac user agent, but Macs have no touch points.
      const isPhone =
        /Android|iPhone|iPad|iPod/.test(navigator.userAgent) ||
        (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1);

      // A link that arrives with a session was verified before it got here.
      let isVerified = Boolean(hashParams.get('access_token') || hashParams.get('refresh_token'));

      const showNotice = (text) => {
        noticeEl.textContent = text;
        noticeEl.hidden = false;
      };

      const showFailure = (expired) => {
        card.dataset.state = 'error';
        titleEl.textContent = expired ? 'Liên kết đã hết hạn' : 'Chưa xác thực được email';
        detailEl.textContent = expired
          ? 'Liên kết xác thực chỉ dùng được một lần và có thời hạn.'
          : 'Liên kết này không còn dùng được.';
        nextEl.textContent = 'Trong app, chọn "Gửi lại email" rồi bấm liên kết trong email mới nhất.';
        nextEl.hidden = false;
        verifyEl.hidden = true;
        noticeEl.hidden = true;
      };

      const showSuccess = () => {
        card.dataset.state = 'success';
        // Non-breaking spaces: a narrow phone may only break between sentences.
        showNotice('Đã xác thực thành công. Hãy\u00a0mở\u00a0app\u00a0${appName}\u00a0và\u00a0đăng\u00a0nhập.');
        if (isPhone) {
          window.location.href = 'pawmate://auth/callback';
        }
      };

      const requestVerification = async () => {
        try {
          const response = await fetch('/auth/verify-email', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ tokenHash }),
          });
          if (response.ok) return 'verified';
          return response.status === 429 || response.status >= 500 ? 'retry' : 'rejected';
        } catch {
          return 'retry';
        }
      };

      verifyEl.addEventListener('click', async () => {
        if (!isVerified) {
          verifyEl.disabled = true;
          const result = await requestVerification();
          verifyEl.disabled = false;
          if (result === 'rejected') {
            showFailure(false);
            return;
          }
          if (result === 'retry') {
            showNotice('Chưa xác thực được lúc này. Bấm lại sau ít phút.');
            return;
          }
          isVerified = true;
        }
        showSuccess();
      });

      if (hashParams.get('error_description')) {
        showFailure(hashParams.get('error_code') === 'otp_expired');
      } else if (isVerified || tokenHash) {
        verifyEl.hidden = false;
      } else {
        detailEl.textContent = 'Hãy mở liên kết trong email ${appName} gửi bạn để xác thực.';
      }
    </script>
  </body>
</html>`;

const inlineHash = (html: string, tag: 'style' | 'script') => {
  const match = html.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`));
  if (!match) {
    throw new Error(`Web page is missing its <${tag}> block`);
  }
  return `'sha256-${createHash('sha256').update(match[1], 'utf8').digest('base64')}'`;
};

// Allows exactly the page's own inline style and script, plus the same-origin
// fetch the page needs; everything else stays blocked.
export const buildAuthLandingPolicy = (html: string) =>
  [
    "default-src 'none'",
    `style-src ${inlineHash(html, 'style')}`,
    ...(html.includes('<script>')
      ? [`script-src ${inlineHash(html, 'script')}`]
      : []),
    "connect-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
  ].join('; ');

const webRoute: FastifyPluginAsync = async (app) => {
  const pageSender = (html: string) => {
    const policy = buildAuthLandingPolicy(html);
    return (reply: FastifyReply) =>
      reply
        .type('text/html; charset=utf-8')
        .header('content-security-policy', policy)
        .send(html);
  };
  const sendLandingPage = pageSender(buildAuthLandingHtml());
  const sendAccountDeletionPage = pageSender(buildAccountDeletionHtml());

  const sendPrivacyPage = pageSender(buildPrivacyHtml());
  const sendTermsPage = pageSender(buildTermsHtml());

  app.get('/', async (_, reply) => sendLandingPage(reply));
  app.get('/auth/callback', async (_, reply) => sendLandingPage(reply));
  app.get('/delete-account', async (_, reply) =>
    sendAccountDeletionPage(reply),
  );
  app.get('/privacy', async (_, reply) => sendPrivacyPage(reply));
  app.get('/terms', async (_, reply) => sendTermsPage(reply));
};

export default webRoute;
