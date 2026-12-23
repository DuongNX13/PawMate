export const buildAccountDeletionHtml = () => `<!doctype html>
<html lang="vi">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Xóa tài khoản PawMate</title>
    <style>
      :root {
        color-scheme: light dark;
        --bg: #f6f1e9;
        --surface: #fffdf9;
        --text: #17302d;
        --muted: #5b6b68;
        --brand: #155e63;
        --on-action: #ffffff;
        --danger: #9a3412;
        --line: #8a958f;
      }
      @media (prefers-color-scheme: dark) {
        :root {
          --bg: #101a19;
          --surface: #162423;
          --text: #e8efe9;
          --muted: #a3b3af;
          --brand: #5fb3a8;
          --on-action: #0c1716;
          --danger: #f0a07a;
          --line: #6d7f7b;
        }
      }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        padding: 32px 16px;
        background: var(--bg);
        color: var(--text);
        font-family: "Be Vietnam Pro", "Segoe UI", system-ui, sans-serif;
        font-size: 16px;
        line-height: 1.55;
      }
      main {
        max-width: 520px;
        margin: 0 auto;
        padding: 28px 24px;
        background: var(--surface);
        border-radius: 20px;
      }
      h1 { margin: 0 0 8px; font-size: 24px; line-height: 1.25; }
      h2 { margin: 24px 0 4px; font-size: 16px; }
      p, ul { margin: 0; }
      ul { padding-left: 20px; }
      li { margin-top: 4px; }
      form { margin-top: 24px; }
      label { display: block; font-weight: 600; }
      .hint { color: var(--muted); font-size: 14px; }
      input {
        width: 100%;
        min-height: 48px;
        margin-top: 8px;
        padding: 0 14px;
        border: 1px solid var(--line);
        border-radius: 12px;
        background: var(--bg);
        color: var(--text);
        font: inherit;
      }
      button {
        width: 100%;
        min-height: 48px;
        margin-top: 16px;
        border: 0;
        border-radius: 12px;
        background: var(--brand);
        color: var(--on-action);
        font: inherit;
        font-weight: 600;
        cursor: pointer;
      }
      button.danger { background: var(--danger); }
      button.plain { margin-top: 8px; background: none; color: var(--brand); }
      button:disabled { opacity: 0.6; cursor: progress; }
      :focus-visible { outline: 3px solid var(--brand); outline-offset: 2px; }
      #notice { margin-top: 16px; font-weight: 600; }
      #notice.error { color: var(--danger); }
      [hidden] { display: none; }
    </style>
  </head>
  <body>
    <main>
      <h1 id="title" tabindex="-1">Xóa tài khoản PawMate</h1>
      <div id="intro">
        <p>Tài khoản bị xóa ngay sau khi bạn nhập đúng mã. Việc này không thể hoàn tác.</p>
        <h2>Sẽ bị xóa</h2>
        <ul>
          <li>Email, tên, số điện thoại và mật khẩu</li>
          <li>Thú cưng, sổ sức khỏe, lịch nhắc và thông báo</li>
          <li>Đánh giá phòng khám, tin tìm thú lạc và ảnh của bạn</li>
          <li>Bài nhận nuôi bạn đăng và đơn nhận nuôi đang chờ</li>
        </ul>
        <h2>Còn lại</h2>
        <ul>
          <li>Chỗ bạn từng nhắn tin hoặc bình luận chỉ còn dòng báo đã xóa, không còn tên và nội dung</li>
          <li>Báo cáo vi phạm bạn từng gửi, không còn tên và lời giải thích của bạn</li>
          <li>Bản sao lưu dữ liệu đã mã hóa, tự xóa sau khoảng 30 ngày</li>
        </ul>
      </div>

      <form id="email-form">
        <label for="email">Email đăng nhập PawMate</label>
        <input id="email" type="email" autocomplete="email" maxlength="254" required />
        <button type="submit">Gửi mã xác nhận</button>
      </form>

      <form id="code-form" hidden>
        <label for="code">Mã trong email</label>
        <p id="code-hint" class="hint">Nếu email có tài khoản PawMate, mã sẽ tới trong vài phút. Nhớ xem cả mục thư rác.</p>
        <input id="code" inputmode="numeric" autocomplete="one-time-code" maxlength="10" aria-describedby="code-hint" required />
        <button class="danger" type="submit">Xóa tài khoản vĩnh viễn</button>
        <button id="back" class="plain" type="button">Dùng email khác hoặc gửi lại mã</button>
      </form>

      <p id="notice" role="status" hidden></p>
    </main>

    <script>
      const byId = (id) => document.getElementById(id);
      const emailForm = byId('email-form');
      const codeForm = byId('code-form');
      const notice = byId('notice');

      const showNotice = (text, isError) => {
        notice.textContent = text;
        notice.className = isError ? 'error' : '';
        notice.hidden = !text;
        // On a phone the message sits below the fold.
        if (text) notice.scrollIntoView({ block: 'nearest' });
      };

      const messageFor = (status) => {
        if (status === 429) return 'Bạn đã thử quá nhiều lần. Hãy thử lại sau một giờ.';
        if (status === 400) return 'Email hoặc mã chưa đúng, hoặc mã đã hết hạn.';
        return 'PawMate chưa xử lý được lúc này. Hãy thử lại sau ít phút.';
      };

      const post = async (path, body) => {
        try {
          const response = await fetch('/account/deletion/' + path, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
          });
          return response.status;
        } catch {
          return 0;
        }
      };

      const submit = async (form, path, body, onDone) => {
        const button = form.querySelector('button');
        button.disabled = true;
        showNotice('', false);
        const status = await post(path, body);
        button.disabled = false;
        if (status === 200) onDone();
        else showNotice(messageFor(status), true);
      };

      emailForm.addEventListener('submit', (event) => {
        event.preventDefault();
        submit(emailForm, 'code', { email: byId('email').value }, () => {
          emailForm.hidden = true;
          codeForm.hidden = false;
          byId('code').focus();
        });
      });

      codeForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const body = { email: byId('email').value, token: byId('code').value };
        submit(codeForm, 'confirm', body, () => {
          codeForm.hidden = true;
          byId('intro').hidden = true;
          byId('title').textContent = 'Đã xóa tài khoản';
          byId('title').focus();
          showNotice('Dữ liệu của bạn không còn trên PawMate. Bạn có thể gỡ app.', false);
        });
      });

      byId('back').addEventListener('click', () => {
        byId('code').value = '';
        codeForm.hidden = true;
        emailForm.hidden = false;
        showNotice('', false);
        byId('email').focus();
      });
    </script>
  </body>
</html>`;
