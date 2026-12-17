import { useState } from 'react';
import {
  copyPngToClipboard,
  triggerPngAnchorDownload,
  type RenderedPngResult,
} from '../utils/diagramExport';

export function DiagramSaveModal({
  png,
  title,
  initialMessage,
  onClose,
}: {
  png: RenderedPngResult;
  title: string;
  initialMessage: string;
  onClose: () => void;
}) {
  const [statusMsg, setStatusMsg] = useState(initialMessage);

  const handleCopy = async () => {
    const ok = await copyPngToClipboard(png.blob);
    setStatusMsg(
      ok
        ? '✓ Đã copy ảnh PNG! Bạn có thể dán thẳng vào Zalo, Messenger hoặc Ghi chú.'
        : 'Máy chưa hỗ trợ copy ảnh trực tiếp — hãy nhấn giữ vào hình bên dưới để lưu.'
    );
  };

  const handleShare = async () => {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({ files: [png.file], title });
        setStatusMsg('✓ Đã mở menu chia sẻ / lưu ảnh!');
        return;
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
    }
    triggerPngAnchorDownload(png);
    setStatusMsg('Nếu máy chưa tự tải, hãy bấm Copy ảnh hoặc chụp gọn khung hình bên dưới.');
  };

  const canShare =
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    (typeof navigator.canShare !== 'function' || navigator.canShare({ files: [png.file] }));

  return (
    <div
      className="ai-diagram-lightbox"
      role="dialog"
      aria-modal="true"
      aria-label="Lưu hình vẽ PNG"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="ai-diagram-lightbox-card">
        <div className="ai-diagram-header">
          <span className="ai-diagram-title">🖼️ Lưu ảnh PNG — {title}</span>
          <div className="ai-diagram-actions">
            <button type="button" className="ai-diagram-btn" onClick={handleCopy}>
              📋 Copy ảnh
            </button>
            {canShare && (
              <button type="button" className="ai-diagram-btn" onClick={handleShare}>
                📤 Chia sẻ / Lưu
              </button>
            )}
            <button
              type="button"
              className="ai-diagram-btn"
              onClick={onClose}
              aria-label="Đóng cửa sổ lưu ảnh"
            >
              ✕ Đóng
            </button>
          </div>
        </div>
        <div className="ai-diagram-save-notice" role="status">
          {statusMsg}
        </div>
        <div className="ai-diagram-lightbox-canvas">
          <img
            src={png.dataUrl}
            alt={title}
            className="ai-diagram-exported-img"
          />
        </div>
      </div>
    </div>
  );
}
