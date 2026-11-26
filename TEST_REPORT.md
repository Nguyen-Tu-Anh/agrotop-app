# Kết quả chuyển đổi và kiểm thử Agrotop

Ngày xác minh: 23/11/2026 (Asia/Ho_Chi_Minh).

## Dữ liệu đầu vào

- File: `Dump20261123.sql`, 218,201 byte.
- SHA-256: `c09e00f61c90194566e14f67ec66cbbe9fc3e8556e6af3ed4741bc0d04a54a06`.
- Dump từ MySQL 8.0.46; kiểm thử và chạy local bằng MySQL 9.7.0.
- 13 bảng, 97 sản phẩm (91 hoạt động, 6 đã tắt), 4 danh mục, 5 công ty (4 hoạt động), 32 hoạt chất, 121 bản ghi ảnh, 1 tài khoản.
- Dump không có bài viết và biến thể sản phẩm; hai nhóm này được kiểm tra bằng dữ liệu tạo trong database kiểm thử riêng.
- File dump và source Spring được giữ nguyên. Database ứng dụng local được khôi phục riêng; dữ liệu thử không được ghi vào đó.

## Kết quả

| Kiểm tra | Kết quả |
|---|---|
| Unit/regression | 18/18 đạt |
| MySQL tích hợp trên schema mới | 8/8 đạt, 116 yêu cầu qua route handler |
| Standalone production + bản sao dump | 9/9 đạt, 480 yêu cầu API qua HTTP |
| Ảnh từ dump qua HTTP và kiểm tra nội dung bằng Sharp | 121/121 đạt |
| ESLint | Không lỗi hoặc cảnh báo |
| Production build | Thành công, 137 trang tĩnh được tạo; API và trang sản phẩm render động |
| Database local sau khi khôi phục | Đủ cấu trúc, 97 sản phẩm/91 hoạt động, không lẫn dữ liệu fixture |
| Trang chủ, trang chi tiết sản phẩm, Next Image optimization | HTTP 200 |

Các số lượng test tích hợp bao gồm test cha của Node test runner. Các phản hồi 400/401/403/404/405/409 được kiểm tra như kết quả mong đợi trong trường hợp dữ liệu sai, thiếu quyền hoặc xung đột.

## Phạm vi đã xác minh

- Phân trang toàn bộ 91 sản phẩm hoạt động, đối chiếu thứ tự và ID với SQL; 6 sản phẩm đã tắt trả 404.
- Tra cứu từng sản phẩm bằng ID/mã; lọc theo công ty, danh mục, hoạt chất, trạng thái hot; sắp xếp cả hai chiều và tìm sản phẩm liên quan.
- Đối chiếu danh mục, công ty, cờ hoạt động/công ty cha, hoạt chất comingSoon và metadata ảnh với dữ liệu gốc.
- Đăng ký, đăng nhập BCrypt định dạng Spring `$2a$`, tạo ADMIN có phân quyền, từ chối tự nâng quyền, tài khoản bị tắt và token sửa đổi; cookie HttpOnly và đăng xuất.
- Tạo/cập nhật/xóa mềm sản phẩm, danh mục; công ty có công ty con và vòng lặp quan hệ bị từ chối.
- CRUD dung tích, loại vỏ, biến thể đơn/batch; khóa ngoại và rollback khi batch không hợp lệ.
- Upload ảnh multipart `file`/`files`, thêm/xóa/đổi thứ tự, chặn xóa ảnh thuộc bản ghi khác; xác minh file cũ được giữ khi thao tác thất bại.
- CRUD chủ đề/bài viết, slug tiếng Việt, thẻ, chuyển ảnh tạm, làm sạch HTML và xung đột phiên bản bài viết.
- Chặn đường dẫn vượt thư mục, symlink ra ngoài uploads, ảnh giả, SVG và ảnh quá 5 MB.
- Migration unique index chạy lại an toàn; kiểm tra health và cleanup ảnh tạm.

## Các điểm đã sửa

1. MySQL `BIT(1)` được mysql2 trả về Buffer; `Buffer([0])` vẫn truthy trong JavaScript. Đã chuyển trực tiếp sang boolean khi đọc dữ liệu, bao gồm kiểm tra tài khoản bị tắt.
2. Dump chưa có unique index cho mã sản phẩm/tên đăng nhập. Đã bổ sung kiểm tra trùng và migration tạo index sau khi kiểm tra dữ liệu.
3. Source uploads thiếu 9 ảnh được dump tham chiếu. Đã lấy lại từ `https://api.agrotop.com.vn`, kiểm tra nội dung và lưu đúng đường dẫn local; hiện đủ 121/121 ảnh.
4. Test runner Node 24 đăng ký subtest trước khi chúng hoàn tất. Đã chuyển cleanup sang hook `after` để không xóa bảng trong lúc test đang chạy.
5. Standalone không tự mang theo `.env.local`. Đã kiểm tra runtime với biến môi trường thực và ghi rõ yêu cầu cấu hình JWT khi triển khai.

6. Dọn ảnh inline khi chúng được bỏ khỏi bài viết hoặc bài viết bị xóa, sau khi giao dịch thành công; giữ file nếu metadata ảnh vẫn tham chiếu tới nó.

## Môi trường bàn giao

- Ứng dụng: `agrotop-next-main`, cùng một tiến trình Next.js cho Front-end/API.
- MySQL local: localhost:33317, `.local/mysql/data`; tài khoản ứng dụng riêng, cấu hình trong `.env.local`.
- Chạy lại toàn bộ kiểm tra bằng `npm run verify:local`.
- Start/stop MySQL bằng `npm run db:local:start` / `npm run db:local:stop`.
- Standalone loại trừ uploads, database local và `.env.local`; driver MySQL/JWT không nằm trong bundle trình duyệt.
- Ảnh hoàn thiện ở `uploads`; cần sao lưu/copy riêng khi triển khai.

## Giới hạn xác minh

Hai route email có sẵn (`/api/sendEmail`, `/api/feedback`) cần thông tin SMTP. Chưa có cấu hình SMTP nên không gửi email thật trong kiểm thử. Browser automation hiện không khả dụng; kiểm tra giao diện ở mức HTTP/SSR và tối ưu ảnh, không coi đây là kiểm thử tương tác trình duyệt.

Các trang blog công khai vẫn dùng dữ liệu tĩnh của Front-end gốc; API bài viết đã được chuyển và kiểm thử độc lập. Không có triển khai lên máy chủ production trong phiên này.
