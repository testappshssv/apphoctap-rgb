import type { Timestamp } from 'firebase/firestore';

export type TableStatus = 'Trống' | 'Có người';

export interface UserProfile {
  id: string;
  displayName: string;
  role: 'admin' | 'staff';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Shop {
  id: string;
  name: string;
  address: string;
  phone: string;
  ownerId: string;
  seeded: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface FoodCategory {
  id: string;
  name: string;
  ownerId: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Food {
  id: string;
  name: string;
  categoryId: string;
  price: number;
  ownerId: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface TableFood {
  id: string;
  name: string;
  status: TableStatus;
  activeBillId: string;
  ownerId: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Bill {
  id: string;
  tableId: string;
  tableName: string;
  dateCheckIn?: Timestamp;
  dateCheckOut?: Timestamp | null;
  status: 0 | 1; // 0 = Chưa thanh toán, 1 = Đã thanh toán
  discount: number;
  totalPrice: number;
  finalPrice: number;
  staffName: string;
  ownerId: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface BillInfo {
  id: string;
  billId: string;
  foodId: string;
  foodName: string;
  price: number;
  count: number;
  totalPrice: number;
  ownerId: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface StaffAccount {
  id: string;
  userName: string;
  displayName: string;
  roleType: 0 | 1; // 0 = Nhân viên, 1 = Admin
  active: boolean;
  ownerId: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type AppSection = 'pos' | 'admin' | 'profile' | 'source';
export type AdminTab = 'revenue' | 'food' | 'category' | 'table' | 'account';
