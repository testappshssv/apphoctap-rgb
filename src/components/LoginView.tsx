import React, { useState } from 'react';
import { ArrowRight, Code2, Coffee, ShieldCheck } from 'lucide-react';

interface LoginViewProps {
  onSignIn: () => Promise<void>;
  onPreviewSource?: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onSignIn }) => {
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const handleLogin = async () => {
    setError(null);
    setSigningIn(true);
    try {
      await onSignIn();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Đăng nhập không thành công.';
      if (!msg.includes('popup-closed-by-user')) {
        setError(msg);
      }
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-5xl bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left editorial showcase */}
        <div className="lg:col-span-7 relative min-h-[300px] lg:min-h-[580px] bg-slate-900 overflow-hidden">
          {!imgFailed ? (
            <img
              src="/src/assets/images/cafe_counter_hero_1797316879736.jpg"
              alt="Quầy pha chế cà phê hiện đại với máy espresso và dụng cụ pour-over"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-stone-900 via-amber-950 to-slate-900 flex items-center justify-center">
              <Coffee className="w-16 h-16 text-amber-200/60" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent flex flex-col justify-end p-8 sm:p-10 text-white">
            <p className="text-xs font-medium text-amber-200 tracking-wide mb-2">
              Hệ thống bán hàng &amp; quản trị quán cafe · Mô hình 3 lớp
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-snug text-balance max-w-md">
              Quản lý bàn, gọi món và doanh thu đồng bộ theo thời gian thực.
            </h1>
            <p className="text-sm text-slate-200 mt-3 max-w-md leading-relaxed">
              Thiết kế đầy đủ các phân hệ của đồ án Quản lý quán cafe C# WinForms (fTableManager, fAdmin, fAccountProfile) kèm bộ mã nguồn C# + SQL Server tải về ngay.
            </p>
          </div>
        </div>

        {/* Right sign-in form (fLogin equivalent) */}
        <div className="lg:col-span-5 p-8 sm:p-10 flex flex-col justify-between bg-white">
          <div className="space-y-6">
            <div>
              <span className="text-xl font-bold tracking-tight text-slate-900">
                CafeManager
              </span>
              <p className="text-sm text-slate-500 mt-1">
                Đăng nhập hệ thống quản lý quán cafe
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <button
                type="button"
                onClick={handleLogin}
                disabled={signingIn}
                className="w-full flex items-center justify-center gap-3 px-5 py-3 text-sm font-semibold text-white bg-amber-800 hover:bg-amber-900 disabled:opacity-60 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>{signingIn ? 'Đang xác thực...' : 'Đăng nhập bằng Google'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
                  {error}
                </div>
              )}
            </div>

            <div className="border-t border-slate-200 pt-6 space-y-4">
              <p className="text-xs font-semibold text-slate-500">
                Các phân hệ có sẵn sau khi đăng nhập
              </p>
              <div className="space-y-3 text-sm text-slate-600">
                <div className="flex items-start gap-3">
                  <Coffee className="w-4 h-4 text-amber-800 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium text-slate-900">Quản lý bàn &amp; Order (fTableManager)</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Sơ đồ bàn trực quan, thêm/bớt món, chuyển/gộp bàn, giảm giá và in hóa đơn.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <ShieldCheck className="w-4 h-4 text-amber-800 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium text-slate-900">Quản trị &amp; Thống kê (fAdmin)</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Báo cáo doanh thu phân trang theo ngày, quản lý thực đơn, danh mục, bàn và tài khoản.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Code2 className="w-4 h-4 text-amber-800 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium text-slate-900">Xuất dự án C# WinForms (.zip)</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Đầy đủ DTO, DAO Singleton, GUI Forms và script SQL Server QuanLyQuanCafe.sql.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-400 pt-6 border-t border-slate-100 mt-6">
            Dữ liệu quán được lưu trữ bảo mật riêng theo tài khoản trên Firestore.
          </p>
        </div>
      </div>
    </div>
  );
};
