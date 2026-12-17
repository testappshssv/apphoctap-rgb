import { useEffect, useState } from 'react';
import {
  applyOtaBundle,
  checkForOtaUpdate,
  notifyNativeAppReady,
  type OtaUpdateInfo,
} from '../utils/otaUpdater';

export function AppUpdateBanner() {
  const [updateInfo, setUpdateInfo] = useState<OtaUpdateInfo | null>(null);
  const [statusText, setStatusText] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [isApplying, setIsApplying] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await notifyNativeAppReady();
      const found = await checkForOtaUpdate();
      if (!cancelled && found) {
        setUpdateInfo(found);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!updateInfo) return null;

  const handleApply = async () => {
    setErrorText(null);
    if (updateInfo.bundleUrl) {
      setIsApplying(true);
      try {
        await applyOtaBundle(updateInfo, setStatusText);
      } catch (err) {
        const detail = err instanceof Error && err.message ? err.message.slice(0, 140) : '';
        setErrorText(
          detail
            ? `Không thể cập nhật: ${detail}`
            : 'Không thể tải gói cập nhật. Hãy kiểm tra mạng và thử lại.'
        );
        setIsApplying(false);
        setStatusText(null);
      }
      return;
    }

    if (updateInfo.apkUrl) {
      const link = document.createElement('a');
      link.href = updateInfo.apkUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      link.remove();
    }
  };

  return (
    <div className="ota-update-banner" role="status" aria-live="polite">
      <div className="ota-update-info">
        <strong>✨ Có bản cập nhật mới v{updateInfo.version}</strong>
        {statusText ? (
          <span>{statusText}</span>
        ) : errorText ? (
          <span className="ota-update-error">{errorText}</span>
        ) : updateInfo.notes ? (
          <span>{updateInfo.notes}</span>
        ) : (
          <span>Tải bản cập nhật ngầm mới nhất không cần cài lại file APK.</span>
        )}
      </div>
      <div className="ota-update-actions">
        <button
          type="button"
          className="btn-rgb ota-update-btn"
          onClick={() => void handleApply()}
          disabled={isApplying}
        >
          {isApplying ? 'Đang cập nhật...' : updateInfo.bundleUrl ? 'Cập nhật ngay' : 'Tải APK mới'}
        </button>
        {!isApplying && (
          <button
            type="button"
            className="btn-ghost ota-dismiss-btn"
            onClick={() => setUpdateInfo(null)}
          >
            Để sau
          </button>
        )}
      </div>
    </div>
  );
}
