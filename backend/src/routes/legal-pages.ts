import { CURRENT_TERMS_VERSION } from '../services/auth/terms';

const PUBLISHER = 'DuongNX13';
const CONTACT_EMAIL = 'duongngo0708@gmail.com';
const MINIMUM_AGE = 16;

const updatedOn = CURRENT_TERMS_VERSION.split('-').reverse().join('/');

const buildLegalHtml = (title: string, content: string) => `<!doctype html>
<html lang="vi">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${title} - PawMate</title>
    <style>
      :root {
        color-scheme: light dark;
        --bg: #fffdf9;
        --text: #17302d;
        --muted: #5b6b68;
        --brand: #155e63;
      }
      @media (prefers-color-scheme: dark) {
        :root {
          --bg: #101a19;
          --text: #e8efe9;
          --muted: #a3b3af;
          --brand: #7cc7bd;
        }
      }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        padding: 32px 20px 64px;
        background: var(--bg);
        color: var(--text);
        font-family: "Be Vietnam Pro", "Segoe UI", system-ui, sans-serif;
        font-size: 16px;
        line-height: 1.6;
      }
      main { max-width: 680px; margin: 0 auto; }
      h1 { margin: 0 0 4px; font-size: 28px; line-height: 1.25; }
      h2 { margin: 32px 0 8px; font-size: 19px; line-height: 1.35; }
      p { margin: 0 0 12px; }
      ul { margin: 0 0 12px; padding-left: 22px; }
      li { margin-top: 6px; }
      a { color: var(--brand); }
      .muted { color: var(--muted); }
    </style>
  </head>
  <body>
    <main>
      <h1>${title}</h1>
      <p class="muted">PawMate, do ${PUBLISHER} phát hành. Cập nhật ngày ${updatedOn}.</p>
${content}
    </main>
  </body>
</html>`;

const contactLink = `<a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>`;

export const buildPrivacyHtml = () =>
  buildLegalHtml(
    'Chính sách bảo mật',
    `
      <p>Trang này nói PawMate thu thập dữ liệu gì, dùng vào việc gì, ai thấy được và bạn xóa dữ liệu bằng cách nào. PawMate không bán dữ liệu của bạn và không có quảng cáo.</p>

      <h2>PawMate thu thập gì</h2>
      <ul>
        <li><strong>Tài khoản:</strong> email, số điện thoại, tên hiển thị nếu có, và mật khẩu ở dạng đã băm. PawMate không đọc được mật khẩu của bạn.</li>
        <li><strong>Thú cưng:</strong> hồ sơ, ảnh, số chip, sổ sức khỏe và lịch nhắc bạn nhập.</li>
        <li><strong>Nội dung bạn đăng:</strong> đánh giá phòng khám, tin tìm thú lạc, bình luận, bài và đơn nhận nuôi, tin nhắn, ảnh và video đính kèm.</li>
        <li><strong>Báo cáo và chặn:</strong> báo cáo vi phạm bạn gửi và danh sách người bạn chặn. Người bị báo cáo không biết ai đã gửi.</li>
        <li><strong>Vị trí:</strong> chỉ khi bạn cho phép, để tìm phòng khám gần bạn, và khi bạn chọn điểm trên bản đồ cho tin tìm thú lạc.</li>
        <li><strong>Kỹ thuật:</strong> địa chỉ IP, loại thiết bị và thời điểm đăng nhập, để giữ phiên đăng nhập và chặn lạm dụng.</li>
      </ul>

      <h2>Dùng vào việc gì</h2>
      <ul>
        <li>Đăng nhập, gửi mã xác nhận qua email và bảo vệ tài khoản.</li>
        <li>Hiện hồ sơ thú cưng, nhắc lịch, tìm phòng khám, đăng tin và nhắn tin.</li>
        <li>Xử lý báo cáo vi phạm và sửa lỗi.</li>
      </ul>

      <h2>Người khác thấy gì</h2>
      <ul>
        <li>Đánh giá, tin tìm thú lạc, bình luận và bài nhận nuôi hiện cho người dùng khác, kèm tên hiển thị. Đánh giá ẩn danh không kèm tên.</li>
        <li>Tin tìm thú lạc chỉ hiện khu vực gần đúng trong bán kính khoảng 500 m, không hiện vị trí chính xác.</li>
        <li>Đơn nhận nuôi và tin nhắn chỉ hiện cho người gửi và người nhận.</li>
        <li>PawMate không hiện email và số điện thoại của bạn cho người dùng khác. Nếu bạn tự gửi số điện thoại trong tin nhắn thì người nhận sẽ thấy.</li>
      </ul>

      <h2>Bên cung cấp dịch vụ</h2>
      <p>PawMate dùng các dịch vụ sau để hoạt động. Máy chủ của họ đặt ngoài Việt Nam.</p>
      <ul>
        <li>Supabase (Hàn Quốc): cơ sở dữ liệu, đăng nhập và kho ảnh.</li>
        <li>Render (Singapore): máy chủ của app.</li>
        <li>Google Gmail: gửi email xác nhận.</li>
        <li>GitHub: lưu bản sao lưu đã mã hóa.</li>
        <li>TomTom và OpenStreetMap: ảnh bản đồ. Khi bạn mở bản đồ, họ nhận địa chỉ IP và khu vực bạn đang xem.</li>
      </ul>
      <p>PawMate cũng cung cấp dữ liệu khi pháp luật yêu cầu.</p>

      <h2>Giữ bao lâu</h2>
      <ul>
        <li>Dữ liệu tài khoản và nội dung: đến khi bạn xóa.</li>
        <li>Hồ sơ thú cưng bạn đã xóa, kèm ảnh, sổ sức khỏe và lịch nhắc: xóa hẳn sau 30 ngày.</li>
        <li>Tin tìm thú lạc chưa đăng: 30 ngày từ lần sửa cuối.</li>
        <li>Vị trí chính xác của tin tìm thú lạc: đến 30 ngày sau khi tin đóng.</li>
        <li>Báo cáo vi phạm: giữ lại để xử lý người tái phạm. Lời giải thích và danh sách chặn của bạn bị xóa khi bạn xóa tài khoản.</li>
        <li>Thông tin phiên đăng nhập, gồm địa chỉ IP: 30 ngày sau khi phiên hết hạn.</li>
        <li>Bản sao lưu mã hóa: khoảng 30 ngày.</li>
      </ul>

      <h2>Xem, sửa và xóa dữ liệu</h2>
      <ul>
        <li>Bạn xem, sửa và xóa hồ sơ thú cưng, lịch nhắc ngay trong app.</li>
        <li>Bạn xóa cả tài khoản tại Cài đặt → Xóa tài khoản, hoặc ở <a href="/delete-account">trang xóa tài khoản</a>. Trang đó ghi rõ phần nào còn lại.</li>
        <li>Bạn tắt quyền vị trí và ảnh trong cài đặt của điện thoại.</li>
        <li>Muốn nhận bản sao dữ liệu hoặc rút lại đồng ý, hãy viết tới ${contactLink}.</li>
      </ul>

      <h2>Trẻ em</h2>
      <p>PawMate dành cho người từ ${MINIMUM_AGE} tuổi. Nếu bạn biết một tài khoản do người nhỏ tuổi hơn tạo, hãy báo cho PawMate để xóa.</p>

      <h2>Bảo vệ dữ liệu</h2>
      <p>Dữ liệu được mã hóa khi truyền giữa app và máy chủ. Không hệ thống nào an toàn tuyệt đối. Nếu có sự cố ảnh hưởng tới bạn, PawMate sẽ báo qua email.</p>

      <h2>Thay đổi và liên hệ</h2>
      <p>Khi chính sách thay đổi đáng kể, app sẽ hỏi lại ý kiến của bạn. Mọi câu hỏi xin gửi tới ${contactLink}. Xem thêm <a href="/terms">Điều khoản sử dụng</a>.</p>`,
  );

export const buildTermsHtml = () =>
  buildLegalHtml(
    'Điều khoản sử dụng',
    `
      <p>Khi tạo tài khoản, bạn đồng ý với các điều khoản này và <a href="/privacy">Chính sách bảo mật</a>.</p>

      <h2>Ai được dùng</h2>
      <p>Bạn cần từ ${MINIMUM_AGE} tuổi. Bạn giữ kín mật khẩu của mình và cung cấp thông tin đúng.</p>

      <h2>PawMate không thay bác sĩ thú y</h2>
      <p>Lịch nhắc, sổ sức khỏe và bài kiến thức chỉ để tham khảo. Khi thú cưng có dấu hiệu bất thường, hãy liên hệ bác sĩ thú y. Thông tin phòng khám có thể đã cũ, nên hãy gọi trước khi đến.</p>

      <h2>Nội dung bạn đăng</h2>
      <p>Nội dung vẫn là của bạn. Bạn cho phép PawMate lưu và hiện nội dung đó trong app để app hoạt động. Bạn chịu trách nhiệm về những gì mình đăng.</p>
      <p>Không được đăng hoặc gửi:</p>
      <ul>
        <li>Tin giả, lừa đảo, đòi tiền chuộc thú cưng.</li>
        <li>Mua bán động vật hoang dã, hành hạ động vật.</li>
        <li>Quấy rối, đe dọa, nội dung thù ghét, khiêu dâm hoặc bóc lột trẻ em.</li>
        <li>Thông tin cá nhân của người khác khi họ chưa đồng ý.</li>
        <li>Quảng cáo rác, mã độc hoặc nội dung vi phạm pháp luật.</li>
      </ul>

      <h2>Báo cáo và xử lý</h2>
      <p>Bạn có thể báo cáo nội dung và chặn người dùng ngay trong app, hoặc báo tới ${contactLink}. PawMate có thể ẩn nội dung hoặc khóa tài khoản vi phạm. Nếu thấy bị xử lý nhầm, bạn viết tới cùng địa chỉ này.</p>

      <h2>Nhận nuôi và tìm thú lạc</h2>
      <p>PawMate là nơi kết nối, không phải một bên trong việc nhận nuôi hay trao trả thú cưng. Hãy gặp ở nơi công cộng và kiểm tra thông tin trước khi giao nhận hoặc chuyển tiền.</p>

      <h2>Dịch vụ và trách nhiệm</h2>
      <p>PawMate miễn phí và có thể tạm ngừng để bảo trì hoặc sửa lỗi. Trong phạm vi pháp luật cho phép, PawMate không chịu trách nhiệm về thiệt hại do nội dung hoặc hành vi của người dùng khác.</p>

      <h2>Ngừng sử dụng</h2>
      <p>Bạn có thể <a href="/delete-account">xóa tài khoản</a> bất cứ lúc nào.</p>

      <h2>Luật áp dụng và liên hệ</h2>
      <p>Điều khoản này theo pháp luật Việt Nam. Khi điều khoản thay đổi đáng kể, app sẽ hỏi lại ý kiến của bạn. Liên hệ: ${contactLink}.</p>`,
  );
