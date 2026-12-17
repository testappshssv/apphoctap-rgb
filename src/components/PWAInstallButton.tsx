import { useEffect, useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    if (!showGuide) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowGuide(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showGuide]);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="action-pill pwa-install-pill"
        title="Cài đặt ứng dụng cho điện thoại & dùng offline"
      >
        <span>📲</span> {isInstallable ? 'Cài App' : isIOS ? 'Cài iOS' : 'Cài App'}
      </button>

      {showGuide && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Hướng dẫn cài ứng dụng điện thoại"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGuide(false);
          }}
        >
          <div className="modal-card pwa-guide-modal">
            <button
              type="button"
              className="modal-close"
              aria-label="Đóng"
              onClick={() => setShowGuide(false)}
            >
              ✕
            </button>

            <h2>📲 Cài Ứng Dụng Cho Điện Thoại</h2>
            <p className="modal-sub">
              Ứng dụng đã đạt chuẩn <strong>PWA + Offline</strong>: chạy toàn màn hình, có biểu tượng ngoài màn hình chính và hoạt động không cần Internet.
            </p>

            <div className="pwa-guide-grid">
              <div className="pwa-guide-card">
                <div className="pwa-guide-title">📱 Cài trực tiếp trên Android (Chrome)</div>
                <ol className="pwa-guide-steps">
                  <li>Mở đường link app này bằng trình duyệt <strong>Chrome</strong> trên điện thoại.</li>
                  <li>Bấm nút <strong>📲 Cài App</strong> trên thanh công cụ (hoặc bấm menu <strong>⋮</strong> → <strong>Cài đặt ứng dụng</strong>).</li>
                  <li>Xác nhận để thêm biểu tượng <strong>Tuần Hoàn</strong> ra màn hình chính.</li>
                </ol>
              </div>

              <div className="pwa-guide-card">
                <div className="pwa-guide-title">🍎 Cài trực tiếp trên iPhone / iPad (Safari)</div>
                <ol className="pwa-guide-steps">
                  <li>Mở ứng dụng bằng trình duyệt <strong>Safari</strong>.</li>
                  <li>Bấm nút <strong>Chia sẻ (Share)</strong> ở thanh công cụ phía dưới.</li>
                  <li>Cuộn xuống và chọn <strong>Thêm vào Màn hình chính</strong> (Add to Home Screen).</li>
                </ol>
              </div>

              <div className="pwa-guide-card pwa-guide-apk">
                <div className="pwa-guide-title">📦 Xuất file .APK thật bằng Capacitor + Cập nhật OTA miễn phí</div>
                <ol className="pwa-guide-steps">
                  <li>Tải mã nguồn về máy tính, điền link máy chủ vào biến <strong>VITE_API_BASE_URL</strong> (để Gia sư AI chạy được trong APK).</li>
                  <li>Chạy <strong>npm run android:init</strong> → <strong>npm run android:open</strong>, sau đó chọn <strong>Build → Build APK(s)</strong> trong Android Studio.</li>
                  <li>Mỗi lần sửa app, chạy <strong>npm run ota:zip</strong> rồi đẩy file trong thư mục <strong>release/</strong> lên GitHub Releases để máy đã cài APK tự cập nhật!</li>
                </ol>
              </div>
            </div>

            <div className="pwa-guide-footer">
              <button type="button" className="btn-rgb" onClick={() => setShowGuide(false)}>
                Đã hiểu
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
