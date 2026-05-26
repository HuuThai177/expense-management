# Báo cáo tiến độ dự án Expense Management

Ngày cập nhật: 2026-05-23

## 1. Tổng quan

Dự án đang được xây dựng theo hướng quản lý thu chi cá nhân offline-first, gồm hai phần chính:

- `backend`: Laravel API, MySQL cho môi trường chính, Sanctum cho xác thực API, Blade cho trang quản trị.
- `mobile`: Expo React Native, SQLite local để ghi giao dịch offline và chuẩn bị đồng bộ lên backend.

Mục tiêu kiến trúc hiện tại là cho phép mobile ghi giao dịch nhanh vào SQLite trước, sau đó đồng bộ dữ liệu lên backend khi có token và kết nối mạng.

## 2. Những phần đã triển khai

### Backend Laravel

Đã xây dựng nền tảng backend gồm:

- Cấu hình database mặc định sang MySQL trong `.env.example`.
- Thêm route API tại `routes/api.php`.
- Thêm Laravel Sanctum cho xác thực Bearer token.
- Thêm endpoint auth:
  - `POST /api/register`
  - `POST /api/login`
  - `GET /api/me`
  - `POST /api/logout`
- Bảo vệ API nghiệp vụ bằng `auth:sanctum`.
- Thêm middleware `admin` để kiểm tra quyền quản trị.

### Database backend

Đã thêm migrations và models cho các đối tượng chính:

- `users`
  - Có thêm cột `is_admin`.
- `devices`
  - Quản lý thiết bị đăng nhập hoặc đồng bộ.
- `categories`
  - Danh mục thu/chi theo từng user.
- `transactions`
  - Giao dịch thu/chi.
  - Có `client_id` để đồng bộ với mobile.
  - Có `source`, `detected_confidence`, `occurred_at`, soft delete.
- `sync_batches`
  - Ghi nhận lượt đồng bộ.
- `personal_access_tokens`
  - Bảng token của Sanctum.

### API nghiệp vụ

Đã triển khai API cơ bản:

- `GET /api/categories`
- `POST /api/categories`
- `GET /api/transactions`
- `POST /api/transactions`
- `PATCH /api/transactions/{transaction}`
- `DELETE /api/transactions/{transaction}`
- `GET /api/sync/pull`
- `POST /api/sync/push`

Dữ liệu đã được scope theo `user_id`, tránh người dùng đọc hoặc ghi đè dữ liệu của nhau.

### Admin

Đã xây dựng khu vực admin bằng Blade:

- `GET /admin/login`
- `POST /admin/login`
- `POST /admin/logout`
- `GET /admin`
- `GET /admin/users`
- `PATCH /admin/users/{user}`
- `GET /admin/transactions`
- `GET /admin/categories`

Giao diện admin đã có:

- Layout sidebar.
- Dashboard tổng quan.
- Quản lý người dùng.
- Quản lý giao dịch.
- Quản lý danh mục.
- Đăng nhập riêng cho admin bằng session web.

Đã thêm Admin API:

- `GET /api/admin/stats`
- `GET /api/admin/users`
- `PATCH /api/admin/users/{user}`
- `GET /api/admin/transactions`
- `GET /api/admin/categories`

Các API admin được bảo vệ bằng `auth:sanctum` và `admin`.

### Seeder

Đã tạo dữ liệu mẫu trong `DatabaseSeeder`:

- 1 tài khoản admin:
  - Email: `admin@expense-ai.local`
  - Password: `password123`
- 2 tài khoản user demo:
  - `demo@expense-ai.local`
  - `driver@expense-ai.local`
  - Password: `password123`
- 2 devices.
- 5 categories.
- 5 transactions.
- 1 sync batch.

Seeder dùng `updateOrCreate`, có thể chạy lại nhiều lần mà không tạo trùng dữ liệu chính.

### Mobile

Đã triển khai nền tảng mobile:

- Sửa lỗi TypeScript trong `ScrollView`.
- Cài `expo-sqlite`.
- Thêm SQLite schema local:
  - `categories`
  - `transactions`
  - `sync_state`
- Thêm repository giao dịch local:
  - tạo transaction offline.
  - lấy recent transactions.
  - lấy pending transactions.
  - đánh dấu synced/failed.
- Nối thao tác vuốt thu/chi trong màn hình camera vào SQLite local.
- Thêm service auth:
  - `login`
  - `register`
  - `logout`
- Thêm service sync:
  - `pushPendingTransactions()`
  - đọc giao dịch pending/failed từ SQLite.
  - gọi `POST /api/sync/push`.
  - cập nhật `server_id`, `sync_status`, cursor sync.

### Xử lý lỗi SQLite mobile

Đã xử lý lỗi:

```text
Cannot find native module 'ExpoSQLite'
```

Các bước đã làm:

- Chạy `npx expo prebuild`.
- Chạy `pod install` trong `mobile/ios`.
- Xác nhận `ExpoSQLite (55.0.16)` đã có trong `ios/Podfile.lock`.
- Sửa `schema.ts` để lazy-load `expo-sqlite`, tránh app crash ngay khi startup nếu dev client cũ chưa rebuild.

Lưu ý: sau khi cài native module, cần rebuild dev client:

```bash
cd mobile
npx expo run:ios
```

hoặc:

```bash
cd mobile
npx expo run:android
```

Sau đó restart Metro:

```bash
npx expo start -c
```

## 3. Kiểm tra đã thực hiện

Backend:

- `composer test`: pass.
- `php artisan route:list --path=api`: kiểm tra API routes.
- `php artisan route:list --path=admin`: kiểm tra admin routes.
- `npm run build`: pass sau khi bỏ font remote khỏi Vite config.
- Migration và seeder đã được kiểm tra bằng SQLite local.

Mobile:

- `npx tsc --noEmit`: pass.
- iOS Pods đã nhận `ExpoSQLite`.

## 4. Hạn chế hiện tại

### Backend

- Chưa có phân quyền chi tiết ngoài `is_admin`.
- Admin web mới có các màn hình danh sách và chỉnh quyền user cơ bản.
- Chưa có CRUD đầy đủ cho category/transaction trong admin web.
- Chưa có audit log chi tiết cho thao tác admin.
- Chưa có rate limit riêng cho auth API.
- Chưa có policy/form request tách riêng cho từng resource.

### Mobile

- Chưa có UI đăng nhập/đăng ký.
- Token đang lưu trong SQLite `sync_state`; về production nên dùng secure storage.
- Chưa có sync pull từ backend xuống local.
- Dashboard mobile vẫn dùng dữ liệu mock, chưa đọc trực tiếp từ SQLite.
- Chưa có background sync tự động.
- Chưa có xử lý xung đột dữ liệu đầy đủ.

### AI/Camera

- Camera đã hiển thị được bằng `react-native-vision-camera`.
- Nhận diện tiền hiện vẫn là mock.
- Chưa tích hợp model `.tflite`.
- Chưa có frame processor thực tế.

## 5. Hướng phát triển tiếp theo

### Giai đoạn 1: Hoàn thiện luồng auth mobile

Ưu tiên:

- Xây dựng màn hình login/register trên mobile.
- Gọi API `/api/login` và `/api/register`.
- Lưu token vào secure storage thay vì SQLite.
- Thêm trạng thái đăng nhập trong app.
- Nếu chưa login, vẫn cho ghi offline nhưng chưa sync.

### Giai đoạn 2: Hoàn thiện sync hai chiều

Ưu tiên:

- Thêm `pullSync()` trên mobile.
- Map `server_id` và `client_id` cho category/transaction.
- Đồng bộ soft delete.
- Lưu `transactions_cursor` và `categories_cursor`.
- Tự động sync khi mở app hoặc khi có mạng.
- Hiển thị trạng thái sync trên UI.

### Giai đoạn 3: Dashboard mobile dùng dữ liệu thật

Ưu tiên:

- Dashboard đọc từ SQLite local.
- Tổng thu, tổng chi, số dư theo tháng.
- Danh sách giao dịch gần đây.
- Phân bổ chi tiêu theo category.
- Bộ lọc tuần/tháng/năm.

### Giai đoạn 4: Admin nâng cao

Ưu tiên:

- CRUD category trên admin web.
- Xem chi tiết user.
- Xem lịch sử sync theo user/device.
- Khóa/mở khóa user.
- Thu hồi token thiết bị.
- Export CSV giao dịch.
- Dashboard biểu đồ theo ngày/tháng.

### Giai đoạn 5: AI nhận diện tiền

Ưu tiên:

- Chuẩn bị dataset tiền VNĐ.
- Train hoặc fine-tune YOLO.
- Export model sang `.tflite`.
- Tích hợp inference on-device.
- Kết nối kết quả nhận diện với transaction amount.
- Ghi lại confidence và source `camera`.

### Giai đoạn 6: Production hardening

Ưu tiên:

- Thêm Laravel policies.
- Thêm FormRequest validation.
- Thêm rate limiting cho auth.
- Thêm logging/audit.
- Thêm backup database.
- Cấu hình CORS rõ ràng cho mobile.
- Tối ưu index database cho báo cáo.
- Viết test cho sync conflict và admin permission.

## 6. Lệnh thường dùng

Backend:

```bash
cd backend
php artisan migrate:fresh --seed
php artisan serve
composer test
npm run build
```

Mobile:

```bash
cd mobile
npx expo run:ios
npx expo run:android
npx expo start -c
npx tsc --noEmit
```

## 7. Tài khoản mẫu

Admin:

```text
Email: admin@expense-ai.local
Password: password123
```

User demo:

```text
Email: demo@expense-ai.local
Password: password123
```

```text
Email: driver@expense-ai.local
Password: password123
```
