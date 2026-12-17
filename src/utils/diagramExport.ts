import { isNativeApp } from './apiConfig';

export interface RenderedPngResult {
  blob: Blob;
  dataUrl: string;
  file: File;
  fileName: string;
}

export type SaveDiagramOutcome =
  | { status: 'shared'; message: string; png: RenderedPngResult }
  | { status: 'downloaded'; message: string; png: RenderedPngResult }
  | { status: 'copied-preview'; message: string; png: RenderedPngResult }
  | { status: 'preview'; message: string; png: RenderedPngResult }
  | { status: 'cancelled' }
  | { status: 'error'; message: string };

function parseViewBoxSize(svgEl: SVGSVGElement): { width: number; height: number } {
  const vb = svgEl.getAttribute('viewBox');
  if (vb) {
    const parts = vb
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    if (parts.length === 4 && Number.isFinite(parts[2]) && Number.isFinite(parts[3]) && parts[2] > 0 && parts[3] > 0) {
      return { width: parts[2], height: parts[3] };
    }
  }
  const rect = svgEl.getBoundingClientRect();
  return {
    width: Math.max(360, Math.round(rect.width) || 680),
    height: Math.max(260, Math.round(rect.height) || 500),
  };
}

export async function renderSvgToPng(
  svgEl: SVGSVGElement,
  options?: { backgroundColor?: string; scale?: number; baseName?: string }
): Promise<RenderedPngResult> {
  const scale = options?.scale ?? 2;
  const bg = options?.backgroundColor ?? '#f8fafc';
  const { width, height } = parseViewBoxSize(svgEl);
  const outW = Math.round(width * scale);
  const outH = Math.round(height * scale);

  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(outW));
  clone.setAttribute('height', String(outH));
  if (!clone.getAttribute('viewBox')) {
    clone.setAttribute('viewBox', `0 0 ${width} ${height}`);
  }

  const serialized = new XMLSerializer().serializeToString(clone);
  const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(serialized)}`;

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Không thể chuyển hình vẽ sang PNG.'));
    image.src = svgDataUrl;
  });

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Trình duyệt không hỗ trợ xuất ảnh PNG.');
  }

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, outW, outH);
  ctx.drawImage(img, 0, 0, outW, outH);

  const dataUrl = canvas.toDataURL('image/png');
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(b => {
      if (b) resolve(b);
      else reject(new Error('Không thể tạo dữ liệu ảnh PNG.'));
    }, 'image/png');
  });

  const safeBase = (options?.baseName || 'hinh-ve-hai-dang')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const fileName = `${safeBase || 'hinh-ve-hai-dang'}-${Date.now()}.png`;
  const file = new File([blob], fileName, { type: 'image/png' });

  return { blob, dataUrl, file, fileName };
}

export async function copyPngToClipboard(blob: Blob): Promise<boolean> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.clipboard ||
    typeof navigator.clipboard.write !== 'function' ||
    typeof ClipboardItem === 'undefined'
  ) {
    return false;
  }
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    return true;
  } catch {
    return false;
  }
}

export function triggerPngAnchorDownload(png: RenderedPngResult): boolean {
  try {
    const url = URL.createObjectURL(png.blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = png.fileName;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return true;
  } catch {
    return false;
  }
}

export async function saveDiagramImage(
  svgEl: SVGSVGElement,
  options?: { backgroundColor?: string; title?: string; baseName?: string }
): Promise<SaveDiagramOutcome> {
  try {
    const png = await renderSvgToPng(svgEl, {
      backgroundColor: options?.backgroundColor,
      baseName: options?.baseName,
      scale: 2,
    });

    const native = isNativeApp();

    // 1. On mobile/native platforms, try native Web Share with PNG file first (Save to Photos / Zalo / Files)
    const nav = typeof navigator !== 'undefined' ? navigator : null;
    const canShareFiles =
      !!nav &&
      typeof nav.share === 'function' &&
      (typeof nav.canShare !== 'function' || nav.canShare({ files: [png.file] }));

    if (canShareFiles && (native || /Android|iPhone|iPad|iPod/i.test(nav.userAgent || ''))) {
      try {
        await nav.share({
          files: [png.file],
          title: options?.title || 'Hình vẽ minh họa — Hải Đăng',
        });
        return {
          status: 'shared',
          message: 'Đã mở menu lưu / chia sẻ ảnh PNG!',
          png,
        };
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return { status: 'cancelled' };
        }
        // Fall through if WebView denies navigator.share
      }
    }

    // 2. On regular web browsers (desktop / mobile Chrome / Safari), download PNG directly
    if (!native) {
      if (triggerPngAnchorDownload(png)) {
        return {
          status: 'downloaded',
          message: 'Đã tải ảnh PNG sắc nét về máy!',
          png,
        };
      }
    }

    // 3. In Android Capacitor WebView (where blob anchor downloads are ignored),
    // try copying crisp PNG to clipboard AND open PNG preview card with Copy / Save options
    const copied = await copyPngToClipboard(png.blob);
    if (copied) {
      return {
        status: 'copied-preview',
        message: 'Đã copy ảnh PNG! Bạn có thể dán thẳng vào Zalo/Ghi chú hoặc nhấn giữ ảnh để lưu.',
        png,
      };
    }

    return {
      status: 'preview',
      message: 'Ảnh PNG đã sẵn sàng — nhấn giữ vào ảnh để lưu hoặc chụp màn hình không vướng chữ.',
      png,
    };
  } catch (err) {
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'Không thể xuất ảnh PNG.',
    };
  }
}
