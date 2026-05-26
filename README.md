# 🪙 AI Expense Tracker (Ứng dụng Quản lý Thu Chi AI)

> **Triết lý phát triển:** "Zero-typing" (Không gõ phím) – Tốc độ tối đa – Hoạt động mượt mà Offline-first kết hợp Trí tuệ nhân tạo (Computer Vision) chạy trực tiếp trên thiết bị (On-device ML).

Dự án này là giải pháp quản lý tài chính cá nhân mang tính cách mạng, tối ưu hóa tối đa trải nghiệm người dùng (UX) thông qua việc nhận diện mệnh giá tiền polymer VNĐ qua Camera và thực hiện lưu trữ giao dịch cực nhanh bằng cử chỉ vuốt (Swipe).

---

## 🗺️ Kiến Trúc Hệ Thống (Tech Stack)

Dự án được thiết kế chuyên nghiệp, phân tách rõ ràng thành 2 module chính trong một cấu trúc thư mục mở rộng dễ dàng:

```text
expense-management/
├── backend/       # Laravel API (Backend)
└── mobile/        # React Native App với Expo (Frontend Mobile)
```

### 1. Frontend Mobile (Expo & React Native)
- **Framework:** React Native biên dịch đa nền tảng (iOS & Android).
- **Tooling:** **Expo SDK 55** sử dụng quy trình **Custom Dev Client (Expo Prebuild)** để tích hợp mã native cho Camera và AI.
- **Cơ sở dữ liệu cục bộ (Offline-first):** SQLite / WatermelonDB cho phép ghi chép giao dịch với độ trễ cực thấp (mili-giây) không cần kết nối mạng.
- **Quản lý trạng thái (State Management):** Zustand (hoặc Redux Toolkit) – gọn nhẹ và tối ưu hiệu suất.

### 2. On-Device AI (Trí tuệ nhân tạo trên thiết bị)
- **Mô hình nhận diện:** YOLO (phiên bản v8 hoặc v10) được huấn luyện để phát hiện các tờ tiền VNĐ và tính tổng giá trị thời gian thực.
- **Triển khai:** Export mô hình sang định dạng **TensorFlow Lite (.tflite)** siêu nhẹ chạy trực tiếp trên NPU/GPU của điện thoại thông qua `react-native-fast-tflite`, bảo mật hình ảnh tuyệt đối cho người dùng.

### 3. Backend & Cloud Sync (Laravel)
- **Framework:** **Laravel 11** cung cấp RESTful API hiệu năng cao.
- **Database:** SQLite (cho môi trường dev) / MySQL (cho môi trường production).
- **Authentication:** **Laravel Sanctum** để quản lý token bảo mật cho từng thiết bị.
- **Kiến trúc code:** Sử dụng **Service & Repository Pattern** để tách biệt logic nghiệp vụ khỏi Controller, giúp tối ưu khả năng mở rộng và viết Unit Test.
- **Sync ngầm (Background Sync):** Lắng nghe trạng thái mạng để đóng gói các giao dịch offline trong SQLite gửi lên Cloud qua Laravel API khi có Wi-Fi/4G.

---

## 📦 Các Thư Viện Chính & Cấu Hình Yêu Cầu

### A. Mobile App (Expo)
Các thư viện cốt lõi đã và sẽ cài đặt để phục vụ luồng Camera AI & Offline-first:

1. **`expo-dev-client`**: Bắt buộc để chạy bản build native tùy chỉnh của riêng dự án thay thế Expo Go thông thường.
2. **`react-native-vision-camera` (v4)**: Điều khiển camera thu nhận frame hình tốc độ cao (30-60 FPS) với độ trễ tối thiểu.
3. **`react-native-fast-tflite`** *(Dự kiến)*: Load mô hình YOLO `.tflite` và thực hiện nhận diện trực tiếp trên luồng Frame Processor của camera.
4. **`react-native-worklets-core`** *(Dự kiến)*: Chạy các tác vụ AI trên một luồng phụ (JS Worklet Thread) để giao diện không bị giật lag (đạt chuẩn 60 FPS).
5. **`zustand`** *(Dự kiến)*: Quản lý state toàn cục siêu tối giản.
6. **`@op-engineering/op-sqlite` hoặc `watermelondb`** *(Dự kiến)*: Engine SQLite hiệu năng cao để đáp ứng ghi chép offline tức thì.

### B. Laravel Backend
1. **`laravel/sanctum`**: Cấp phát API Token bảo mật.
2. **`spatie/laravel-permission`** *(Dự kiến)*: Quản lý phân quyền tài khoản (cho trang Admin).

---

## ⚡ Hướng Dẫn Cài Đặt & Chạy Dự Án

### ⚙️ Yêu cầu môi trường
- **Node.js** (Phiên bản v18 trở lên)
- **PHP** (Phiên bản v8.2 trở lên) & **Composer**
- **CocoaPods** (Dành riêng cho hệ điều hành macOS biên dịch App iOS)
- Máy ảo Android (Android Emulator) hoặc iOS Simulator (hoặc thiết bị di động thật đã bật chế độ nhà phát triển)

---

### 1. Hướng Dẫn Cấu Hình Backend (Laravel API)

```bash
# 1. Di chuyển vào thư mục backend
cd backend

# 2. Cài đặt các package PHP
composer install

# 3. Tạo file cấu hình môi trường
cp .env.example .env

# 4. Tạo khóa ứng dụng
php artisan key:generate

# 5. Khởi tạo Database SQLite và chạy các bảng mặc định
php artisan migrate

# 6. Khởi động Local Server
php artisan serve
```
> Server API mặc định sẽ chạy tại địa chỉ: `http://127.0.0.1:8000`

---

### 2. Hướng Dẫn Cấu Hướng Mobile App (React Native Expo)

Vì ứng dụng sử dụng mã Native nâng cao cho Camera (Vision Camera), chúng ta **không sử dụng ứng dụng Expo Go tiêu chuẩn** để chạy thử, mà sẽ sử dụng luồng **Custom Dev Client**:

```bash
# 1. Di chuyển vào thư mục mobile
cd mobile

# 2. Cài đặt các package Node.js
npm install
```

#### Cách chạy ứng dụng trên máy ảo hoặc thiết bị thật:

**Bước 1: Biên dịch và cài đặt App Native (Chỉ cần làm một lần đầu hoặc khi đổi cấu hình native)**
- Đối với máy ảo / Điện thoại Android:
  ```bash
  npx expo run:android
  ```
- Đối với máy ảo / Điện thoại iOS (Yêu cầu macOS):
  ```bash
  npx expo run:ios
  ```
> Tiến trình này sẽ sinh ra thư mục `/android` & `/ios`, biên dịch code Native chứa driver Camera và cài đặt một ứng dụng App Dev Client trực tiếp lên thiết bị của bạn.

**Bước 2: Khởi động Metro Bundler để lập trình nhanh (Hot Reload)**
Từ các lần tiếp theo, bạn chỉ cần chạy lệnh sau để thay đổi giao diện/logic Javascript mà không cần cài đặt lại app:
```bash
npm start
```
*Nhấn phím `s` trên bàn phím để chuyển đổi chế độ sang `development build` thay vì `Expo Go` và mở ứng dụng Dev Client vừa cài đặt trên điện thoại để trải nghiệm.*

---

## 🔄 Quy Trình Trải Nghiệm Người Dùng (UX Flow & Activities)

```mermaid
graph TD
    A[Mở App] -->|Tự động bật nhanh| B(Camera AI Live)
    B -->|Đưa tiền Polymer vào khung hình| C[Nhận diện & Tính tổng mệnh giá]
    C -->|Hiển thị số tiền nổi trên màn hình| D{Vuốt màn hình để chọn}
    D -->|Vuốt sang TRÁI| E[Lưu làm khoản CHI]
    D -->|Vuốt sang PHẢI| F[Lưu làm khoản THU]
    E & F -->|Ghi đè cực nhanh| G[(Database SQLite offline trên máy)]
    G -->|Tự động đồng bộ ngầm khi có mạng| H[Laravel Backend Server]
    G -->|Vuốt LÊN TRÊN| I[Dashboard thống kê biểu đồ]
```

1. **Khởi động tốc độ cao:** Ứng dụng khi mở ra sẽ trực tiếp đưa người dùng vào màn hình Camera chính, giảm tối đa số lần chạm.
2. **Nhận diện tự động:** AI On-device liên tục quét hình ảnh mệnh giá tiền mặt VND đang có trong khung hình (ví dụ: tờ 100k và tờ 50k, tổng tính ra `150.000đ`).
3. **Cử chỉ 1 chạm (Zero-typing):** Người dùng chỉ cần thực hiện 1 động tác vuốt (Vuốt Trái: Ghi nhận CHI / Vuốt Phải: Ghi nhận THU) để ghi sổ giao dịch. 
4. **Dashboard biểu đồ trực quan:** Người dùng vuốt lên trên (Swipe Up) từ màn hình chính để mở Dashboard báo cáo trực quan về cơ cấu tài chính tuần/tháng.


1. Hoàn thiện dữ liệu giao dịch

Ưu tiên trước:

Thêm màn hình danh sách giao dịch.
Cho phép sửa/xóa giao dịch.
Thêm ghi chú, danh mục, thời gian giao dịch.
Khi sửa/xóa, cập nhật SQLite trước và set sync_status = pending.
Dashboard đọc lại realtime như hiện tại.
2. Hoàn thiện sync engine

Hiện đã có nền tảng tốt, bước tiếp theo là làm chắc hơn:

Thêm sync_attempts.
Thêm last_synced_at.
Thêm retry có backoff.
Thêm trạng thái sync trên UI.
Tự sync khi app mở, sau login, sau thêm/sửa/xóa, khi vào dashboard.
Thêm pull categories/transactions từ backend về SQLite sau login.
Xử lý soft delete hai chiều.
3. Danh mục thu/chi

Cần làm sớm vì báo cáo sẽ phụ thuộc category:

Seeder category mặc định trên backend.
Local category mặc định trong SQLite.
Màn hình chọn category khi thêm giao dịch.
Admin CRUD category.
Sync category hai chiều.
Báo cáo theo category sẽ chính xác hơn.
4. Báo cáo tài chính nâng cao

Sau khi transaction/category ổn:

Bộ lọc tuần/tháng/năm.
Biểu đồ thu/chi theo ngày.
Phân bổ chi tiêu theo category.
Top giao dịch lớn.
So sánh tháng này với tháng trước.
Export CSV/PDF ở admin.
Dashboard mobile đọc SQLite-only, backend report dùng cho admin/cloud.
5. Auth & tài khoản

Hiện auth dùng được, nhưng cần production hóa:

Lưu token bằng secure storage thay vì SQLite.
Refresh/revoke token.
Màn hình hồ sơ người dùng.
Đổi mật khẩu.
Logout tất cả thiết bị.
Admin quản lý thiết bị/token.
6. Admin panel

Nên mở rộng theo vận hành hệ thống:

CRUD users đầy đủ.
Khóa/mở khóa user.
Xem chi tiết user.
Xem transactions theo user.
Xem devices theo user.
Xem sync batches và lỗi sync.
Dashboard biểu đồ hệ thống.
Audit log thao tác admin.
7. Camera AI

Chỉ nên làm sau khi flow dữ liệu ổn:

Chuẩn bị dataset tiền VNĐ.
Tích hợp model .tflite.
Frame processor cho Vision Camera.
Nhận diện mệnh giá và tổng tiền.
Lưu confidence/source vào transaction.
Cho user xác nhận/sửa số tiền trước khi ghi nếu confidence thấp.
8. Kiểm thử và chất lượng

Nên thêm dần:

Unit test cho sync conflict.
Feature test cho admin API.
Test mobile service bằng mock SQLite/API.
E2E cho login, add transaction, sync, dashboard.
Logging lỗi sync.
Thứ tự đề xuất ngay bây giờ:

Màn hình danh sách giao dịch.
Sửa/xóa giao dịch offline-first.
Category picker khi thêm giao dịch.
Sync delete/update hai chiều.
Trạng thái sync trên UI.