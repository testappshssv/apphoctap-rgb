import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="offline-banner" role="status" aria-live="polite">
      <span className="offline-dot" />
      <span>Chế độ ngoại tuyến — Đang dùng dữ liệu đã lưu</span>
    </div>
  );
}
