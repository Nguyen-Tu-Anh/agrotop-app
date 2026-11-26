# Agrotop — Next.js full stack

Dự án dùng Next.js 16.4.6, React 19.3.1 và Node.js từ 20.9.0. `npm run dev` và `npm run build` dùng Turbopack; `npm run lint` dùng ESLint CLI với `eslint.config.mjs`. Các cảnh báo `react-hooks/set-state-in-effect` của giao diện hiện có được giữ ở mức warning trong đợt nâng cấp.

Front-end và Back-end Spring được hợp nhất bằng Next.js App Router. API chạy trên Node.js và kết nối trực tiếp MySQL bằng `mysql2`; không cần tiến trình Java.

## Chạy với MySQL qua SSH

Kết nối theo cấu hình MySQL Workbench: SSH tới `103.90.226.164:22`, tài khoản SSH `root`; MySQL trên server ở `127.0.0.1:3306`. Ứng dụng local dùng `127.0.0.1:33306` qua đường hầm SSH, database `agrotop_dev` (theo tên database đã cung cấp). Tên đăng nhập, mật khẩu và khóa JWT nằm trong `.env.local` trên máy; chúng không được đưa lên GitHub.

Trên máy mới, cài Node.js từ 20.9.0 và SSH client, rồi chuẩn bị cấu hình:

```bash
npm ci
cp .env.example .env.local
```

Điền thông tin MySQL và tạo `JWT_SECRET` như hướng dẫn phần cấu hình. Để dùng SSH, đặt `DB_HOST=127.0.0.1`, `DB_PORT=33306`, `SSH_HOST`, `SSH_PORT`, `SSH_USER`, `SSH_DB_HOST=127.0.0.1`, `SSH_DB_PORT=3306`. Giữ `DATABASE_URL` trống. Có thể đặt `SSH_KEY_FILE` nếu dùng khóa riêng; không đưa khóa hoặc mật khẩu vào Git.

Trong Terminal thứ nhất chạy và giữ cửa sổ mở:

```bash
npm run db:tunnel
```

Nếu được hỏi mật khẩu, nhập mật khẩu SSH. Khóa máy chủ SSH phải được xác minh và có trong `~/.ssh/known_hosts`; lệnh không bỏ qua kiểm tra khóa. Ở Terminal thứ hai, kiểm tra database rồi khởi động ứng dụng:

```bash
npm run db:check
npm run dev
```

Mở <http://localhost:3000> hoặc <http://localhost:3000/admin>. `db:check` chỉ đọc cấu trúc; không khởi tạo hay ghi đè dữ liệu. Các tệp ảnh cần được sao chép riêng vào thư mục `uploads` hoặc đường dẫn `UPLOAD_DIR`.

Database cũ chuẩn bị riêng trong workspace dùng cổng `33317` và dữ liệu `.local/mysql/data`. Nó được giữ lại để kiểm thử trên database tạm; không phải kết nối ứng dụng tại cổng `3306`. `verify:local` yêu cầu MySQL kiểm thử này đã chạy và file dump được cung cấp riêng.

## Trang quản trị sản phẩm và hình ảnh

Mở <http://localhost:3000/admin> và đăng nhập bằng tài khoản đang hoạt động có quyền `ADMIN`. Trang dùng cookie HttpOnly của hệ thống; tài khoản `USER` không truy cập được dữ liệu quản trị. Nếu cần tạo tài khoản quản trị mới, xem hướng dẫn `admin:create` ở phần cấu hình.

- **Sản phẩm:** tìm theo tên/mã, lọc danh mục, trạng thái, nổi bật; sắp xếp và phân trang. Thêm/sửa toàn bộ thông tin trong bảng `product`, chọn công ty/hoạt chất, giá cơ bản, nội dung, trạng thái và tải nhiều ảnh. Ẩn sản phẩm giữ nguyên dữ liệu; mở sản phẩm đã ẩn và bật “Hiển thị sản phẩm” để khôi phục. Giá/quy cách trong bảng `product_variant` chưa có giao diện chỉnh sửa ở đợt này.
- **Mô tả:** soạn thảo HTML trực quan với định dạng chữ, tiêu đề và danh sách; có thể chuyển sang chế độ mã HTML. Các trường Hướng dẫn sử dụng, Bảo quản, Ghi chú được ẩn khỏi biểu mẫu và giữ nguyên giá trị hiện có khi lưu.
- **Ảnh của sản phẩm:** được quản lý ngay trong biểu mẫu thêm/sửa sản phẩm; tab quản lý hình ảnh riêng được ẩn. Có thể thêm ảnh, đổi tên, chỉnh thứ tự, ẩn/hiện, thay tệp ảnh và đánh dấu xóa. Nút ảnh trên từng dòng sản phẩm mở thẳng phần ảnh trong biểu mẫu chỉnh sửa.
- Mọi thay đổi thông tin và ảnh chỉ áp dụng khi nhấn “Lưu sản phẩm”, trong cùng transaction. Có thể hoàn tác đánh dấu xóa trước khi lưu; xóa/thay tệp yêu cầu xác nhận trước khi lưu vì tệp cũ sẽ bị xóa vĩnh viễn. Tối đa 20 tệp mới hoặc thay thế mỗi lần, 5 MB/tệp. Ảnh sản phẩm đã ẩn được giữ trong Admin và loại khỏi kết quả sản phẩm công khai.

Các API đọc riêng `/api/admin/session`, `/summary`, `/options`, `/products`, `/products/:id`, `/images` đều kiểm tra quyền ADMIN phía server. Không cần thay đổi schema database. Thao tác ghi dùng các API hiện có; dữ liệu được lưu khi nhấn nút xác nhận. Bản sao mã nguồn trước đợt này nằm trong `.local/admin-backup/`.

## Cài trên máy mới

Yêu cầu Node.js từ 20.9, MySQL 8.x hoặc phiên bản tương thích. Ví dụ dùng Docker:

```bash
npm ci
cp .env.example .env.local
```

Điền `JWT_SECRET` bằng khóa base64 ít nhất 32 byte, tạo bằng:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Khởi động MySQL và khôi phục vào database trống:

```bash
docker compose --env-file .env.local up -d db
npm run db:restore -- ../Dump20261123.sql
npm run db:check
npm run db:migrate
npm run uploads:import -- ../agrotop-master/uploads
npm run uploads:recover -- https://api.agrotop.com.vn/
npm run dev
```

`db:restore` từ chối database đã có bảng. Nếu dùng database Spring hiện có, chỉ cấu hình kết nối rồi chạy `db:check` và `db:migrate`. Nếu muốn database mới không có dữ liệu, chạy `db:init` thay cho restore.

`db:migrate` bổ sung unique index cho `product.code` và `user.user_name`, kiểm tra dữ liệu trùng trước khi thay đổi và không tự xóa/sửa bản ghi. Có thể chạy lại. Dump cũ chưa có hai index này dù entity Java khai báo tính duy nhất.

## Cấu hình

| Biến | Ý nghĩa |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Kết nối MySQL phía server |
| `DATABASE_URL` | Thay thế và ưu tiên hơn `DB_*`, dạng `mysql://...` |
| `DB_SSL=true` | Bật TLS, kiểm tra chứng chỉ |
| `JWT_SECRET` | Khóa base64 ít nhất 32 byte |
| `UPLOAD_DIR` | Thư mục ảnh bền vững, mặc định `./uploads` |
| `EMAIL_USER`, `EMAIL_PASS`, `EMAIL_TO` | Cấu hình cho hai API email có sẵn |
| `ADMIN_USER`, `ADMIN_PASSWORD` | Tạo quản trị viên bằng `npm run admin:create` |

Front-end gọi `/api` và ảnh `/uploads/...` trên cùng origin; không còn phụ thuộc `NEXT_PUBLIC_API_BASE_URL`. Server Component đọc sản phẩm trực tiếp qua service phía server; tra cứu theo mã không bị giới hạn ở 100 sản phẩm đầu.

BCrypt tương thích với tài khoản Spring. Khóa JWT local mới yêu cầu đăng nhập lại. Đăng ký công khai luôn tạo `USER`; các thao tác quản trị yêu cầu `ADMIN` đang hoạt động. Login trả JWT dạng JSON string như API cũ và đặt cookie HttpOnly. API cũng nhận `Authorization: Bearer <token>`.

Mật khẩu tài khoản trong dump được giữ nguyên. Để tạo quản trị viên mới, điền `ADMIN_USER`, `ADMIN_PASSWORD` trong `.env.local`, chạy `npm run admin:create`, rồi xóa hai giá trị đó.

## API đã chuyển

Đường dẫn Spring không có `/api` được thêm prefix `/api`; `/api/users/...` và `/api/articles/images/temp` giữ đường dẫn cũ.

| Nhóm | Endpoint chính |
|---|---|
| Sản phẩm | `GET /api/products/list`, `/search`, `/hot`, `/category/:id`, `/:id`, `/code/:code` |
| Ghi sản phẩm | `POST /api/products/create`, `PUT/DELETE /api/products/:id`, `PUT /api/products/:id/toggle-hot` |
| Ảnh sản phẩm | `POST/PUT /api/products/:id/images` |
| Danh mục | `GET /api/categories/list`, `POST /api/categories/save`, `GET/PUT/DELETE /api/categories/:id` |
| Công ty | `GET /api/companies/list`, `POST /api/companies/save`, `GET/DELETE /api/companies/:id` |
| Hoạt chất | `GET /api/ingredients/category/:id` |
| Dung tích, vỏ | `GET/POST /api/capacities`, `/api/shell-types`; `GET/PUT/DELETE /:id` |
| Biến thể | `GET /api/product-variants`, `/:id`, `/product/:id`; `POST /single`, `/product/:id/batch`; `PUT/DELETE /:id` |
| Ảnh | `GET /api/images`, `POST /api/images/upload`, `GET/PUT/DELETE /api/images/:id` |
| Chủ đề | `GET/POST /api/topics`, `GET/PUT/DELETE /api/topics/:id` |
| Bài viết | `GET/POST /api/articles`, `GET/PUT/DELETE /api/articles/:id`, `GET /api/articles/slug/:slug` |
| Ảnh soạn bài | `POST /api/articles/images/temp` |
| Tài khoản | `POST /api/users/register`, `/register/admin`, `/login`, `/logout` |
| Vận hành | `GET /api/health`, `POST /api/maintenance/temp-images` |

Định dạng phản hồi được giữ theo từng controller: sản phẩm dùng `products`, danh mục dùng `categories`, công ty trả mảng, bài viết/chủ đề dùng `data`. Phân trang bắt đầu `page=0`, `size` từ 1–100. Trường sắp xếp được kiểm tra trước khi tạo SQL.

Sản phẩm/bài viết nhận JSON hoặc multipart. Upload dùng `file`/`files`, tối đa 20 ảnh/yêu cầu, 5 MB/ảnh; Sharp kiểm tra nội dung ảnh. Không nhận SVG. `tagIds`, `removeImageIds` nhận trường lặp hoặc danh sách phân cách bằng dấu phẩy. Sản phẩm/danh mục/công ty dùng xóa mềm như Spring.

Các trang blog công khai vẫn dùng `src/data/blogs.js` như giao diện gốc; dump hiện không có bản ghi bài viết. API bài viết/chủ đề đã được chuyển và kiểm thử CRUD. Giỏ hàng/wishlist giữ cách lưu phía trình duyệt của Front-end gốc.

## Kiểm thử

Trong workspace đã chuẩn bị, chạy toàn bộ unit, lint, build, MySQL tích hợp và HTTP từ dump bằng một lệnh:

```bash
npm run verify:local
```

Lệnh tạo database và thư mục ảnh kiểm thử riêng, rồi dọn chúng khi hoàn tất. Database ứng dụng được giữ nguyên.

```bash
npm test
npm run lint
npm run build
```

Suite tích hợp chỉ chấp nhận MySQL localhost và database trống có tên bắt đầu `agrotop_test_`. Tài khoản kiểm thử cần quyền tạo/xóa bảng trong database này:

```bash
TEST_DATABASE_URL='mysql://test_user:test_password@127.0.0.1:3306/agrotop_test_api' npm run test:integration
TEST_DATABASE_URL='mysql://test_user:test_password@127.0.0.1:3306/agrotop_test_dump' npm run test:dump -- ../Dump20261123.sql
```

Suite đầu dùng schema mới; suite sau khôi phục dump rồi kiểm tra dữ liệu và CRUD trên bản sao. Các bảng trong database kiểm thử được xóa sau khi kết thúc.

Để kiểm thử qua HTTP, chạy server với `DATABASE_URL` trỏ cùng database kiểm thử rồi đặt `TEST_API_URL=http://127.0.0.1:3001`. Server dùng `UPLOAD_DIR` riêng, suite dùng `TEST_UPLOAD_DIR` cùng đường dẫn; chép ảnh gốc vào thư mục đó để kiểm thử ảnh. Suite không tự xóa thư mục do `TEST_UPLOAD_DIR` cung cấp. Xem [TEST_REPORT.md](TEST_REPORT.md) về phạm vi xác minh.

## Triển khai

```bash
npm ci
npm test
npm run build
cp -R public .next/standalone/public
mkdir -p .next/standalone/.next
cp -R .next/static .next/standalone/.next/static
```

Chạy `node server.js` trong standalone với cấu hình MySQL, `JWT_SECRET`, `UPLOAD_DIR` và SMTP qua environment. `.env.local` không tự đưa vào standalone; khi chạy local có thể dùng `node --env-file=.env.local .next/standalone/server.js`.

Đặt `UPLOAD_DIR` production là đường dẫn tuyệt đối ngoài thư mục release, sao chép thư mục uploads đã hoàn thiện tới đó và sao lưu riêng. `.local`, `.env.local`, SQL dump và uploads không được đưa vào Git/gói triển khai. 9 ảnh được lấy lại hiện nằm trong uploads local, cần sao chép cùng các ảnh khác.

[deploy/agrotop.service.example](deploy/agrotop.service.example) và [deploy/nginx.conf.example](deploy/nginx.conf.example) cung cấp cấu hình mẫu. GitLab CI đã chuyển sang kiểm thử/build standalone và khởi động lại service Node.js `agrotop`; job deploy chạy thủ công. Chỉ phục vụ file tĩnh bằng Nginx sẽ không chạy được API.

Thay `@Scheduled` của Spring bằng cron chạy `npm run uploads:cleanup` mỗi ngày trong thư mục dự án với cùng `UPLOAD_DIR`. Lệnh dọn ảnh tạm cũ hơn 24 giờ; cũng có thể gọi API maintenance bằng token ADMIN.

Tài liệu: [Next.js Route Handlers](https://nextjs.org/docs/14/app/building-your-application/routing/route-handlers), [MySQL2](https://sidorares.github.io/node-mysql2/docs).
