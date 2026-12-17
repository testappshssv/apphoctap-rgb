import React from 'react';
import { FIREBASE_PROJECT_ID, FIRESTORE_DATABASE_ID } from '../firebase';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  isQuotaError: boolean;
  isPermissionError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      message: '',
      isQuotaError: false,
      isPermissionError: false,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const raw = error?.message || 'Đã xảy ra lỗi không mong muốn.';
    let parsedMsg = raw;
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.error === 'string') {
        parsedMsg = `${parsed.error} (${parsed.operationType || 'operation'} · ${parsed.path || 'unknown'})`;
      }
    } catch {
      // Keep raw message
    }

    const lower = parsedMsg.toLowerCase();
    return {
      hasError: true,
      message: parsedMsg,
      isQuotaError: lower.includes('quota exceeded') || lower.includes('free daily'),
      isPermissionError:
        lower.includes('permission') || lower.includes('insufficient'),
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary caught:', error);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const upgradeUrl = `https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/firestore/databases/${FIRESTORE_DATABASE_ID}/data?openUpgradeDialog=true`;

    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-white border border-slate-200 rounded-xl p-8 space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            {this.state.isQuotaError
              ? 'Đã vượt hạn mức Firestore miễn phí trong ngày'
              : this.state.isPermissionError
                ? 'Không có quyền truy cập dữ liệu'
                : 'Đã xảy ra lỗi hệ thống'}
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            {this.state.isQuotaError
              ? 'Hạn mức đọc/ghi miễn phí của Firestore sẽ tự động đặt lại vào 00:00 (giờ Thái Bình Dương). Bạn có thể nâng cấp gói dự án để tiếp tục ngay.'
              : this.state.isPermissionError
                ? 'Tài khoản hiện tại không đủ quyền thực hiện thao tác này hoặc phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
                : 'Ứng dụng gặp sự cố trong quá trình đồng bộ dữ liệu.'}
          </p>
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg font-mono text-xs text-slate-700 break-words">
            {this.state.message}
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-medium text-white bg-amber-800 hover:bg-amber-900 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Tải lại ứng dụng
            </button>
            {this.state.isQuotaError && (
              <a
                href={upgradeUrl}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Mở trang nâng cấp Firestore
              </a>
            )}
          </div>
        </div>
      </div>
    );
  }
}
