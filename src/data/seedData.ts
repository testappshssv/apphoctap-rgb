export interface SeedCategory {
  id: string;
  name: string;
}

export interface SeedFood {
  id: string;
  name: string;
  categoryId: string;
  price: number;
}

export interface SeedTable {
  id: string;
  name: string;
}

export interface SeedStaff {
  id: string;
  userName: string;
  displayName: string;
  roleType: 0 | 1;
}

export const SEED_CATEGORIES: SeedCategory[] = [
  { id: 'cat_caphe', name: 'Cà phê truyền thống' },
  { id: 'cat_tra', name: 'Trà & Trà sữa' },
  { id: 'cat_daxay', name: 'Đá xay & Nước ép' },
  { id: 'cat_banh', name: 'Bánh ngọt & Ăn vặt' },
];

export const SEED_FOODS: SeedFood[] = [
  { id: 'food_den_da', name: 'Cà phê đen đá', categoryId: 'cat_caphe', price: 25000 },
  { id: 'food_sua_da', name: 'Cà phê sữa đá', categoryId: 'cat_caphe', price: 29000 },
  { id: 'food_bac_xiu', name: 'Bạc xỉu đá', categoryId: 'cat_caphe', price: 32000 },
  { id: 'food_muoi', name: 'Cà phê muối Huế', categoryId: 'cat_caphe', price: 38000 },
  { id: 'food_tra_dao', name: 'Trà đào cam sả', categoryId: 'cat_tra', price: 42000 },
  { id: 'food_tra_vai', name: 'Trà vải hoa hồng', categoryId: 'cat_tra', price: 42000 },
  { id: 'food_tra_sua', name: 'Trà sữa Ô long trân châu', categoryId: 'cat_tra', price: 45000 },
  { id: 'food_matcha', name: 'Matcha Latte đá xay', categoryId: 'cat_daxay', price: 49000 },
  { id: 'food_ep_cam', name: 'Nước ép cam tươi', categoryId: 'cat_daxay', price: 39000 },
  { id: 'food_croissant', name: 'Bánh sừng bò bơ Pháp', categoryId: 'cat_banh', price: 35000 },
  { id: 'food_tiramisu', name: 'Bánh Tiramisu cà phê', categoryId: 'cat_banh', price: 45000 },
  { id: 'food_huong_duong', name: 'Hạt hướng dương rang bơ', categoryId: 'cat_banh', price: 20000 },
];

export const SEED_TABLES: SeedTable[] = Array.from({ length: 12 }, (_, idx) => ({
  id: `table_${String(idx + 1).padStart(2, '0')}`,
  name: `Bàn ${String(idx + 1).padStart(2, '0')}`,
}));

export const SEED_STAFF: SeedStaff[] = [
  { id: 'staff_admin', userName: 'admin', displayName: 'Quản trị viên', roleType: 1 },
  { id: 'staff_thu_ngan', userName: 'thungan01', displayName: 'Thu ngân ca sáng', roleType: 0 },
];

export function formatVND(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(safe);
}

/**
 * Mirrors HowKteam's SQL function dbo.fuConvertToUnsign1
 * for accent-insensitive Vietnamese food search.
 */
export function removeVietnameseTones(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function formatDateTime(date?: Date | null): string {
  if (!date) return '—';
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}
