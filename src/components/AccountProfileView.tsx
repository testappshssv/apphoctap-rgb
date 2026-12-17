import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import type { Shop, UserProfile } from '../types/cafe';

interface AccountProfileViewProps {
  profile: UserProfile;
  userEmail: string | null;
  shop: Shop;
  onUpdateDisplayName: (displayName: string) => Promise<void>;
  onUpdateShop: (payload: { name: string; address: string; phone: string }) => Promise<void>;
}

export const AccountProfileView: React.FC<AccountProfileViewProps> = ({
  profile,
  userEmail,
  shop,
  onUpdateDisplayName,
  onUpdateShop,
}) => {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [shopName, setShopName] = useState(shop.name);
  const [shopAddress, setShopAddress] = useState(shop.address);
  const [shopPhone, setShopPhone] = useState(shop.phone);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingShop, setSavingShop] = useState(false);

  useEffect(() => {
    setDisplayName(profile.displayName);
  }, [profile.displayName]);

  useEffect(() => {
    setShopName(shop.name);
    setShopAddress(shop.address);
    setShopPhone(shop.phone);
  }, [shop.name, shop.address, shop.phone]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    setSavingProfile(true);
    try {
      await onUpdateDisplayName(displayName);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveShop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopName.trim()) return;
    setSavingShop(true);
    try {
      await onUpdateShop({ name: shopName, address: shopAddress, phone: shopPhone });
    } finally {
      setSavingShop(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-5xl">
      {/* fAccountProfile */}
      <form
        onSubmit={(e) => void handleSaveProfile(e)}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
      >
        <div className="border-b border-slate-200 pb-4">
          <h2 className="text-base font-bold text-slate-900">
            Thông tin cá nhân (fAccountProfile)
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Cập nhật tên hiển thị in trên hóa đơn và lịch sử thu ngân.
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Tài khoản Google
            </label>
            <input
              type="text"
              readOnly
              value={userEmail || '—'}
              className="w-full h-10 px-3 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Phân quyền hệ thống
            </label>
            <input
              type="text"
              readOnly
              value={profile.role === 'admin' ? 'Admin — Toàn quyền quản trị' : 'Chủ quán / Nhân viên'}
              className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-600"
            />
          </div>

          <div>
            <label
              htmlFor="profile-display-name"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              Tên hiển thị (DisplayName)
            </label>
            <input
              id="profile-display-name"
              type="text"
              maxLength={80}
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-amber-700"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={savingProfile || !displayName.trim()}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-amber-800 hover:bg-amber-900 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{savingProfile ? 'Đang cập nhật...' : 'Cập nhật tài khoản'}</span>
        </button>
      </form>

      {/* Shop Receipt Details */}
      <form
        onSubmit={(e) => void handleSaveShop(e)}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
      >
        <div className="border-b border-slate-200 pb-4">
          <h2 className="text-base font-bold text-slate-900">
            Thông tin quán &amp; mẫu in hóa đơn
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Hiển thị trên đầu phiếu tính tiền khi in cho khách.
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <label
              htmlFor="shop-name"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              Tên quán cafe
            </label>
            <input
              id="shop-name"
              type="text"
              maxLength={100}
              required
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-amber-700"
            />
          </div>

          <div>
            <label
              htmlFor="shop-address"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              Địa chỉ quán
            </label>
            <input
              id="shop-address"
              type="text"
              maxLength={200}
              value={shopAddress}
              onChange={(e) => setShopAddress(e.target.value)}
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-amber-700"
            />
          </div>

          <div>
            <label
              htmlFor="shop-phone"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              Số điện thoại liên hệ
            </label>
            <input
              id="shop-phone"
              type="text"
              maxLength={30}
              value={shopPhone}
              onChange={(e) => setShopPhone(e.target.value)}
              className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-amber-700"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={savingShop || !shopName.trim()}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{savingShop ? 'Đang lưu...' : 'Lưu thông tin quán'}</span>
        </button>
      </form>
    </div>
  );
};
