# Hướng dẫn xuất file APK thật (Android Studio) & Tự động cập nhật miễn phí (OTA `.zip`)

Dự án đã được cấu hình sẵn **Capacitor Android**, **CORS cho Gia sư AI từ xa**, và **hệ thống tự động cập nhật ngầm bằng gói `.zip` (`@capgo/capacitor-updater`)** hoàn toàn miễn phí.

---

## Phần 1: Chuẩn bị máy chủ AI từ xa (để APK dùng được Gia sư AI)

File APK chạy trực tiếp trên điện thoại nên không có backend cục bộ. Để **Gia sư AI** hoạt động trên APK mà vẫn giữ khóa `GEMINI_API_KEY` an toàn:

1. Đưa dự án web lên máy chủ HTTPS (ví dụ: bấm **Publish** trên AI Studio, hoặc host `server.ts` lên Render / Railway / Cloud Run miễn phí).
2. Ghi lại địa chỉ HTTPS của máy chủ đó, ví dụ:
   `https://ten-app-cua-ban.run.app`
3. Tạo file `.env.local` ở thư mục gốc trên máy tính của bạn (không đẩy file này lên Git công khai):
   ```env
   VITE_API_BASE_URL=https://ten-app-cua-ban.run.app
   ```
   *(Tuỳ chọn: nếu muốn app kiểm tra cập nhật trực tiếp từ GitHub thay vì qua server của bạn, thêm dòng `VITE_OTA_MANIFEST_URL=https://github.com/<user>/<repo>/releases/latest/download/update.json`)*

---

## Phần 2: Xuất file `.apk` bằng Android Studio (lần đầu)

Yêu cầu trên máy tính: **Node.js 20+** và **Android Studio** (có cài sẵn Android SDK).

1. Tải mã nguồn về máy và cài thư viện:
   ```bash
   npm install
   ```
2. Khởi tạo thư mục `android/` và đóng gói giao diện web vào APK *(chỉ chạy lần đầu)*:
   ```bash
   npm run android:init
   ```
   *(Những lần sau nếu cần build lại APK gốc, chỉ cần chạy `npm run android:sync`)*
3. Mở dự án trong Android Studio:
   ```bash
   npm run android:open
   ```
4. Trong Android Studio:
   - Chờ Gradle đồng bộ xong.
   - Chọn **Build → Build Bundle(s) / APK(s) → Build APK(s)** (hoặc **Generate Signed App Bundle / APK** nếu muốn ký bản phát hành).
   - Lấy file `.apk` trong `android/app/build/outputs/apk/` và gửi cho bạn bè cài đặt.

---

## Phần 3: Cập nhật app cho mọi người **không cần cài lại APK** (Miễn phí 100%)

Mỗi khi bạn sửa giao diện, thêm công thức Toán–Lý–Hóa, hoặc chỉnh prompt phía giao diện:

1. Tăng số phiên bản ở 2 chỗ cho khớp nhau (ví dụ từ `1.0.0` lên `1.0.1`):
   - `"version"` trong `package.json`
   - `APP_VERSION` trong `src/utils/apiConfig.ts`
2. Chạy lệnh tạo gói cập nhật `.zip`:
   ```bash
   npm run ota:zip
   ```
   Lệnh này tự build `dist/` và tạo sẵn 2 file trong thư mục `release/`:
   - `release/bundle-v1.0.1.zip` *(gói cập nhật giao diện)*
   - `release/update.json` *(file thông báo phiên bản mới)*
3. Đẩy gói `.zip` lên **GitHub Releases** (miễn phí):
   - Vào repo GitHub của bạn → **Releases** → **Draft a new release** (ví dụ tag `v1.0.1`).
   - Kéo thả file `release/bundle-v1.0.1.zip` lên và bấm **Publish release**.
   - Sao chép link tải trực tiếp dạng:
     `https://github.com/<user>/<repo>/releases/download/v1.0.1/bundle-v1.0.1.zip`
4. Báo cho các máy đang cài APK biết có bản mới (chọn 1 trong 2 cách):
   - **Cách A (qua server của bạn)**: Cập nhật biến môi trường trên máy chủ:
     - `OTA_VERSION=1.0.1`
     - `OTA_BUNDLE_URL=https://github.com/<user>/<repo>/releases/download/v1.0.1/bundle-v1.0.1.zip`
     - `OTA_NOTES=Cập nhật công thức mới và sửa lỗi`
   - **Cách B (thuần GitHub Releases)**: Điền link `bundleUrl` vào `release/update.json` rồi tải luôn `update.json` lên cùng bản Release đó (nếu APK đã cấu hình `VITE_OTA_MANIFEST_URL`).

Khi người dùng mở app APK trên điện thoại, thanh thông báo **“Có bản cập nhật mới”** sẽ tự hiện lên. Họ chỉ cần bấm **Cập nhật ngay** — app tự tải `.zip`, giải nén và nạp bản mới ngay lập tức!

> **Lưu ý**: Nếu bạn chỉ thay đổi logic Gia sư AI trên `server.ts`, mọi máy APK sẽ tự động dùng bản AI mới ngay lập tức mà không cần đóng gói `.zip` hay build lại APK.
