import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Plus,
  RefreshCw,
  Save,
  Search,
  Trash2,
} from 'lucide-react';
import { formatDateTime, formatVND, removeVietnameseTones } from '../data/seedData';
import type {
  AdminTab,
  Bill,
  Food,
  FoodCategory,
  StaffAccount,
  TableFood,
} from '../types/cafe';

interface AdminViewProps {
  categories: FoodCategory[];
  foods: Food[];
  tables: TableFood[];
  staffAccounts: StaffAccount[];
  paidBills: Bill[];
  loadingBills: boolean;
  onRefreshBills: () => Promise<void>;
  onCreateCategory: (name: string) => Promise<void>;
  onUpdateCategory: (id: string, name: string) => Promise<void>;
  onDeleteCategory: (id: string) => Promise<void>;
  onCreateFood: (payload: { name: string; categoryId: string; price: number }) => Promise<void>;
  onUpdateFood: (
    id: string,
    payload: { name: string; categoryId: string; price: number },
  ) => Promise<void>;
  onDeleteFood: (id: string) => Promise<void>;
  onCreateTable: (name: string) => Promise<void>;
  onUpdateTable: (id: string, name: string) => Promise<void>;
  onDeleteTable: (id: string) => Promise<void>;
  onCreateStaff: (payload: {
    userName: string;
    displayName: string;
    roleType: 0 | 1;
  }) => Promise<void>;
  onUpdateStaff: (
    id: string,
    payload: { displayName: string; roleType: 0 | 1; active: boolean },
  ) => Promise<void>;
  onDeleteStaff: (id: string) => Promise<void>;
}

const PAGE_SIZE = 8;

function toDateInputValue(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const AdminView: React.FC<AdminViewProps> = ({
  categories,
  foods,
  tables,
  staffAccounts,
  paidBills,
  loadingBills,
  onRefreshBills,
  onCreateCategory,
  onUpdateCategory,
  onDeleteCategory,
  onCreateFood,
  onUpdateFood,
  onDeleteFood,
  onCreateTable,
  onUpdateTable,
  onDeleteTable,
  onCreateStaff,
  onUpdateStaff,
  onDeleteStaff,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('revenue');
  const [busy, setBusy] = useState(false);

  // ---- Revenue state ----
  const [fromDate, setFromDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(1);
    return toDateInputValue(d);
  });
  const [toDate, setToDate] = useState<string>(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 1, 0);
    return toDateInputValue(d);
  });
  const [page, setPage] = useState<number>(1);

  // ---- Food tab state ----
  const [foodSearch, setFoodSearch] = useState('');
  const [selectedFoodId, setSelectedFoodId] = useState<string>('');
  const [foodName, setFoodName] = useState('');
  const [foodCatId, setFoodCatId] = useState('');
  const [foodPrice, setFoodPrice] = useState<number>(25000);

  // ---- Category tab state ----
  const [selectedCatId, setSelectedCatId] = useState<string>('');
  const [catName, setCatName] = useState('');

  // ---- Table tab state ----
  const [selectedTableId, setSelectedTableId] = useState<string>('');
  const [tableName, setTableName] = useState('');

  // ---- Staff Account tab state ----
  const [selectedStaffId, setSelectedStaffId] = useState<string>('');
  const [staffUserName, setStaffUserName] = useState('');
  const [staffDisplayName, setStaffDisplayName] = useState('');
  const [staffRoleType, setStaffRoleType] = useState<0 | 1>(0);
  const [staffActive, setStaffActive] = useState<boolean>(true);

  useEffect(() => {
    if (categories.length > 0 && !foodCatId) {
      setFoodCatId(categories[0].id);
    }
  }, [categories, foodCatId]);

  // Filtered revenue bills
  const filteredBills = useMemo(() => {
    const start = new Date(`${fromDate}T00:00:00`).getTime();
    const end = new Date(`${toDate}T23:59:59.999`).getTime();

    return paidBills
      .filter((b) => {
        const dt = b.dateCheckOut?.toDate?.() || b.dateCheckIn?.toDate?.();
        if (!dt) return true;
        const ts = dt.getTime();
        return ts >= start && ts <= end;
      })
      .sort((a, b) => {
        const ta = a.dateCheckOut?.toDate?.()?.getTime() || 0;
        const tb = b.dateCheckOut?.toDate?.()?.getTime() || 0;
        return tb - ta;
      });
  }, [paidBills, fromDate, toDate]);

  const totalPages = Math.max(1, Math.ceil(filteredBills.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedBills = useMemo(
    () => filteredBills.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredBills, safePage],
  );

  const revenueStats = useMemo(() => {
    const totalRevenue = filteredBills.reduce((s, b) => s + (b.finalPrice || 0), 0);
    const totalDiscount = filteredBills.reduce(
      (s, b) => s + Math.max(0, (b.totalPrice || 0) - (b.finalPrice || 0)),
      0,
    );
    const count = filteredBills.length;
    const avg = count > 0 ? Math.round(totalRevenue / count) : 0;
    return { totalRevenue, totalDiscount, count, avg };
  }, [filteredBills]);

  const chartData = useMemo(() => {
    const map = new Map<string, number>();
    filteredBills.forEach((b) => {
      const dt = b.dateCheckOut?.toDate?.() || b.dateCheckIn?.toDate?.();
      const key = dt
        ? `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}`
        : 'Hôm nay';
      map.set(key, (map.get(key) || 0) + (b.finalPrice || 0));
    });
    return Array.from(map.entries())
      .map(([date, revenue]) => ({ date, revenue }))
      .reverse();
  }, [filteredBills]);

  // Accent-insensitive Vietnamese food search
  const filteredFoods = useMemo(() => {
    const q = removeVietnameseTones(foodSearch);
    if (!q) return foods;
    return foods.filter((f) => removeVietnameseTones(f.name).includes(q));
  }, [foods, foodSearch]);

  const categoryNameById = useMemo(() => {
    const m = new Map<string, string>();
    categories.forEach((c) => m.set(c.id, c.name));
    return m;
  }, [categories]);

  const runAction = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  const selectFoodRow = (f: Food) => {
    setSelectedFoodId(f.id);
    setFoodName(f.name);
    setFoodCatId(f.categoryId);
    setFoodPrice(f.price);
  };

  const selectCategoryRow = (c: FoodCategory) => {
    setSelectedCatId(c.id);
    setCatName(c.name);
  };

  const selectTableRow = (t: TableFood) => {
    setSelectedTableId(t.id);
    setTableName(t.name);
  };

  const selectStaffRow = (s: StaffAccount) => {
    setSelectedStaffId(s.id);
    setStaffUserName(s.userName);
    setStaffDisplayName(s.displayName);
    setStaffRoleType(s.roleType);
    setStaffActive(s.active);
  };

  const tabs: { key: AdminTab; label: string; count?: number }[] = [
    { key: 'revenue', label: 'Doanh thu', count: paidBills.length },
    { key: 'food', label: 'Thức ăn', count: foods.length },
    { key: 'category', label: 'Danh mục', count: categories.length },
    { key: 'table', label: 'Bàn ăn', count: tables.length },
    { key: 'account', label: 'Tài khoản', count: staffAccounts.length },
  ];

  return (
    <div className="space-y-5">
      {/* Sub-navigation tabs mirroring HowKteam fAdmin TabControl */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-3">
        <div className="flex items-center gap-1 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === tab.key
                  ? 'bg-amber-800 text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {tab.label}
              {typeof tab.count === 'number' && (
                <span
                  className={`ml-1.5 font-mono tabular-nums ${
                    activeTab === tab.key ? 'text-amber-100' : 'text-slate-400'
                  }`}
                >
                  ({tab.count})
                </span>
              )}
            </button>
          ))}
        </div>
        <span className="text-xs text-slate-500 px-2">
          Phân hệ Quản trị · fAdmin
        </span>
      </div>

      {/* ==================== TAB 1: DOANH THU ==================== */}
      {activeTab === 'revenue' && (
        <div className="space-y-5">
          {/* Filter bar */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Từ ngày
                </label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => {
                    setFromDate(e.target.value);
                    setPage(1);
                  }}
                  className="h-9 px-3 text-sm bg-white border border-slate-300 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Đến ngày
                </label>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => {
                    setToDate(e.target.value);
                    setPage(1);
                  }}
                  className="h-9 px-3 text-sm bg-white border border-slate-300 rounded-lg font-mono"
                />
              </div>
              <button
                type="button"
                onClick={() => void onRefreshBills()}
                disabled={loadingBills}
                className="h-9 px-4 inline-flex items-center gap-2 text-xs font-semibold text-white bg-amber-800 hover:bg-amber-900 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingBills ? 'animate-spin' : ''}`} />
                <span>Thống kê</span>
              </button>
            </div>

            <span className="text-xs text-slate-500 tabular-nums">
              Tìm thấy {filteredBills.length} hóa đơn đã thanh toán
            </span>
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">Tổng doanh thu</div>
              <div className="text-xl font-bold font-mono text-slate-900 tabular-nums mt-1">
                {formatVND(revenueStats.totalRevenue)}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">Số hóa đơn</div>
              <div className="text-xl font-bold font-mono text-slate-900 tabular-nums mt-1">
                {revenueStats.count}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">Trung bình / hóa đơn</div>
              <div className="text-xl font-bold font-mono text-slate-900 tabular-nums mt-1">
                {formatVND(revenueStats.avg)}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">Tổng khuyến mãi</div>
              <div className="text-xl font-bold font-mono text-amber-800 tabular-nums mt-1">
                {formatVND(revenueStats.totalDiscount)}
              </div>
            </div>
          </div>

          {/* Chart */}
          {chartData.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-sm font-bold text-slate-900 mb-4">
                Biểu đồ doanh thu theo ngày
              </h3>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#64748b' }} />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      tickFormatter={(v: number) => `${Math.round(v / 1000)}k`}
                    />
                    <Tooltip
                      formatter={(val) => [formatVND(Number(val ?? 0)), 'Doanh thu']}
                      contentStyle={{
                        borderRadius: '8px',
                        border: '1px solid #e2e8f0',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="revenue" fill="#9a3412" radius={[4, 4, 0, 0]} maxBarSize={44} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Paginated DataGridView */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="text-left py-3 px-4">Tên bàn</th>
                    <th className="text-left py-3 px-4">Ngày vào</th>
                    <th className="text-left py-3 px-4">Ngày ra</th>
                    <th className="text-left py-3 px-4">Thu ngân</th>
                    <th className="text-right py-3 px-4">Giảm giá</th>
                    <th className="text-right py-3 px-4">Tổng tiền</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedBills.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-xs text-slate-500">
                        Chưa có hóa đơn thanh toán nào trong khoảng thời gian đã chọn.
                      </td>
                    </tr>
                  ) : (
                    paginatedBills.map((bill) => (
                      <tr key={bill.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4 font-semibold text-slate-900">
                          {bill.tableName}
                        </td>
                        <td className="py-2.5 px-4 text-xs text-slate-600 font-mono tabular-nums">
                          {formatDateTime(bill.dateCheckIn?.toDate?.())}
                        </td>
                        <td className="py-2.5 px-4 text-xs text-slate-600 font-mono tabular-nums">
                          {formatDateTime(bill.dateCheckOut?.toDate?.())}
                        </td>
                        <td className="py-2.5 px-4 text-xs text-slate-700">
                          {bill.staffName}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono text-xs text-slate-600 tabular-nums">
                          {bill.discount}%
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                          {formatVND(bill.finalPrice)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Classic HowKteam pagination footer */}
            <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 bg-slate-50/60 text-xs">
              <span className="text-slate-500 tabular-nums">
                Trang {safePage} / {totalPages}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage(1)}
                  className="px-2.5 py-1.5 border border-slate-300 bg-white rounded-md hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
                >
                  <ChevronsLeft className="w-3.5 h-3.5" />
                  <span>Đầu</span>
                </button>
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-2.5 py-1.5 border border-slate-300 bg-white rounded-md hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Trước</span>
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-2.5 py-1.5 border border-slate-300 bg-white rounded-md hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Sau</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage(totalPages)}
                  className="px-2.5 py-1.5 border border-slate-300 bg-white rounded-md hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Cuối</span>
                  <ChevronsRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: THỨC ĂN ==================== */}
      {activeTab === 'food' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={foodSearch}
                  onChange={(e) => setFoodSearch(e.target.value)}
                  placeholder="Tìm món không dấu (vd: ca phe sua)..."
                  className="w-full h-9 pl-9 pr-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-amber-700"
                />
              </div>
              <span className="text-xs text-slate-500 tabular-nums">
                {filteredFoods.length} / {foods.length} món
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="text-left py-2.5 px-4">Tên món</th>
                    <th className="text-left py-2.5 px-4">Danh mục</th>
                    <th className="text-right py-2.5 px-4">Đơn giá</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredFoods.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="py-10 text-center text-xs text-slate-500">
                        Không tìm thấy món phù hợp.
                      </td>
                    </tr>
                  ) : (
                    filteredFoods.map((food) => (
                      <tr
                        key={food.id}
                        onClick={() => selectFoodRow(food)}
                        className={`cursor-pointer transition-colors ${
                          selectedFoodId === food.id
                            ? 'bg-amber-50'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-2.5 px-4 font-medium text-slate-900">
                          {food.name}
                        </td>
                        <td className="py-2.5 px-4 text-xs text-slate-600">
                          {categoryNameById.get(food.categoryId) || '—'}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                          {formatVND(food.price)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Inspector panel (WinForms DataBinding right pane) */}
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Thông tin món</h3>
              {selectedFoodId && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFoodId('');
                    setFoodName('');
                    setFoodPrice(25000);
                  }}
                  className="text-xs text-amber-800 hover:underline cursor-pointer"
                >
                  Tạo mới
                </button>
              )}
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Tên món
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={foodName}
                  onChange={(e) => setFoodName(e.target.value)}
                  placeholder="Ví dụ: Cà phê sữa đá"
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-amber-700"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Danh mục
                </label>
                <select
                  value={foodCatId}
                  onChange={(e) => setFoodCatId(e.target.value)}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-amber-700"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Giá tiền (VNĐ)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100000000}
                  step={1000}
                  value={foodPrice}
                  onChange={(e) => setFoodPrice(Number(e.target.value) || 0)}
                  className="w-full h-10 px-3 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-amber-700"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2">
              <button
                type="button"
                disabled={busy || !foodName.trim() || !foodCatId}
                onClick={() =>
                  void runAction(async () => {
                    await onCreateFood({
                      name: foodName,
                      categoryId: foodCatId,
                      price: foodPrice,
                    });
                    setFoodName('');
                    setSelectedFoodId('');
                  })
                }
                className="h-9 inline-flex items-center justify-center gap-1 text-xs font-semibold text-white bg-amber-800 hover:bg-amber-900 disabled:opacity-40 rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm</span>
              </button>
              <button
                type="button"
                disabled={busy || !selectedFoodId || !foodName.trim() || !foodCatId}
                onClick={() =>
                  void runAction(() =>
                    onUpdateFood(selectedFoodId, {
                      name: foodName,
                      categoryId: foodCatId,
                      price: foodPrice,
                    }),
                  )
                }
                className="h-9 inline-flex items-center justify-center gap-1 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-40 rounded-lg cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Sửa</span>
              </button>
              <button
                type="button"
                disabled={busy || !selectedFoodId}
                onClick={() =>
                  void runAction(async () => {
                    await onDeleteFood(selectedFoodId);
                    setSelectedFoodId('');
                    setFoodName('');
                  })
                }
                className="h-9 inline-flex items-center justify-center gap-1 text-xs font-semibold text-red-700 bg-white border border-red-200 hover:bg-red-50 disabled:opacity-40 rounded-lg cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xóa</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 3: DANH MỤC ==================== */}
      {activeTab === 'category' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="text-left py-2.5 px-4">Mã danh mục</th>
                  <th className="text-left py-2.5 px-4">Tên danh mục</th>
                  <th className="text-right py-2.5 px-4">Số món</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {categories.map((cat) => {
                  const count = foods.filter((f) => f.categoryId === cat.id).length;
                  return (
                    <tr
                      key={cat.id}
                      onClick={() => selectCategoryRow(cat)}
                      className={`cursor-pointer transition-colors ${
                        selectedCatId === cat.id ? 'bg-amber-50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2.5 px-4 font-mono text-xs text-slate-500">
                        {cat.id}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-900">{cat.name}</td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums text-slate-600">
                        {count}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Thông tin danh mục</h3>
              {selectedCatId && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCatId('');
                    setCatName('');
                  }}
                  className="text-xs text-amber-800 hover:underline cursor-pointer"
                >
                  Tạo mới
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Tên danh mục
              </label>
              <input
                type="text"
                maxLength={80}
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Ví dụ: Nước ép & Sinh tố"
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-amber-700"
              />
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2">
              <button
                type="button"
                disabled={busy || !catName.trim()}
                onClick={() =>
                  void runAction(async () => {
                    await onCreateCategory(catName);
                    setCatName('');
                    setSelectedCatId('');
                  })
                }
                className="h-9 inline-flex items-center justify-center gap-1 text-xs font-semibold text-white bg-amber-800 hover:bg-amber-900 disabled:opacity-40 rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm</span>
              </button>
              <button
                type="button"
                disabled={busy || !selectedCatId || !catName.trim()}
                onClick={() =>
                  void runAction(() => onUpdateCategory(selectedCatId, catName))
                }
                className="h-9 inline-flex items-center justify-center gap-1 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-40 rounded-lg cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Sửa</span>
              </button>
              <button
                type="button"
                disabled={
                  busy ||
                  !selectedCatId ||
                  foods.some((f) => f.categoryId === selectedCatId)
                }
                title={
                  foods.some((f) => f.categoryId === selectedCatId)
                    ? 'Hãy xóa hoặc chuyển các món trong danh mục trước'
                    : 'Xóa danh mục'
                }
                onClick={() =>
                  void runAction(async () => {
                    await onDeleteCategory(selectedCatId);
                    setSelectedCatId('');
                    setCatName('');
                  })
                }
                className="h-9 inline-flex items-center justify-center gap-1 text-xs font-semibold text-red-700 bg-white border border-red-200 hover:bg-red-50 disabled:opacity-40 rounded-lg cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xóa</span>
              </button>
            </div>
            {selectedCatId && foods.some((f) => f.categoryId === selectedCatId) && (
              <p className="text-[11px] text-slate-500">
                Danh mục đang chứa món ăn; chuyển hoặc xóa món trước khi xóa danh mục.
              </p>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 4: BÀN ĂN ==================== */}
      {activeTab === 'table' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="text-left py-2.5 px-4">Mã bàn</th>
                  <th className="text-left py-2.5 px-4">Tên bàn</th>
                  <th className="text-left py-2.5 px-4">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tables.map((t) => (
                  <tr
                    key={t.id}
                    onClick={() => selectTableRow(t)}
                    className={`cursor-pointer transition-colors ${
                      selectedTableId === t.id ? 'bg-amber-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-2.5 px-4 font-mono text-xs text-slate-500">{t.id}</td>
                    <td className="py-2.5 px-4 font-medium text-slate-900">{t.name}</td>
                    <td
                      className={`py-2.5 px-4 text-xs font-semibold ${
                        t.status === 'Có người' ? 'text-amber-800' : 'text-slate-500'
                      }`}
                    >
                      {t.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Thông tin bàn</h3>
              {selectedTableId && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedTableId('');
                    setTableName('');
                  }}
                  className="text-xs text-amber-800 hover:underline cursor-pointer"
                >
                  Tạo mới
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Tên bàn
              </label>
              <input
                type="text"
                maxLength={60}
                value={tableName}
                onChange={(e) => setTableName(e.target.value)}
                placeholder="Ví dụ: Bàn 13 (Ban công)"
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-amber-700"
              />
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2">
              <button
                type="button"
                disabled={busy || !tableName.trim()}
                onClick={() =>
                  void runAction(async () => {
                    await onCreateTable(tableName);
                    setTableName('');
                    setSelectedTableId('');
                  })
                }
                className="h-9 inline-flex items-center justify-center gap-1 text-xs font-semibold text-white bg-amber-800 hover:bg-amber-900 disabled:opacity-40 rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm</span>
              </button>
              <button
                type="button"
                disabled={busy || !selectedTableId || !tableName.trim()}
                onClick={() =>
                  void runAction(() => onUpdateTable(selectedTableId, tableName))
                }
                className="h-9 inline-flex items-center justify-center gap-1 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-40 rounded-lg cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Sửa</span>
              </button>
              <button
                type="button"
                disabled={
                  busy ||
                  !selectedTableId ||
                  tables.find((t) => t.id === selectedTableId)?.status === 'Có người'
                }
                onClick={() =>
                  void runAction(async () => {
                    await onDeleteTable(selectedTableId);
                    setSelectedTableId('');
                    setTableName('');
                  })
                }
                className="h-9 inline-flex items-center justify-center gap-1 text-xs font-semibold text-red-700 bg-white border border-red-200 hover:bg-red-50 disabled:opacity-40 rounded-lg cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xóa</span>
              </button>
            </div>
            {selectedTableId &&
              tables.find((t) => t.id === selectedTableId)?.status === 'Có người' && (
                <p className="text-[11px] text-slate-500">
                  Không thể xóa bàn đang có khách phục vụ.
                </p>
              )}
          </div>
        </div>
      )}

      {/* ==================== TAB 5: TÀI KHOẢN ==================== */}
      {activeTab === 'account' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="text-left py-2.5 px-4">Tên đăng nhập</th>
                  <th className="text-left py-2.5 px-4">Tên hiển thị</th>
                  <th className="text-left py-2.5 px-4">Loại tài khoản</th>
                  <th className="text-left py-2.5 px-4">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {staffAccounts.map((st) => (
                  <tr
                    key={st.id}
                    onClick={() => selectStaffRow(st)}
                    className={`cursor-pointer transition-colors ${
                      selectedStaffId === st.id ? 'bg-amber-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-2.5 px-4 font-mono text-xs font-semibold text-slate-900">
                      {st.userName}
                    </td>
                    <td className="py-2.5 px-4 text-slate-700">{st.displayName}</td>
                    <td className="py-2.5 px-4 text-xs font-semibold text-slate-700">
                      {st.roleType === 1 ? 'Admin (1)' : 'Nhân viên (0)'}
                    </td>
                    <td
                      className={`py-2.5 px-4 text-xs font-medium ${
                        st.active ? 'text-emerald-700' : 'text-slate-400'
                      }`}
                    >
                      {st.active ? 'Đang hoạt động' : 'Tạm khóa'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Quản lý tài khoản ca</h3>
              {selectedStaffId && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedStaffId('');
                    setStaffUserName('');
                    setStaffDisplayName('');
                    setStaffRoleType(0);
                    setStaffActive(true);
                  }}
                  className="text-xs text-amber-800 hover:underline cursor-pointer"
                >
                  Tạo mới
                </button>
              )}
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Tên đăng nhập (UserName)
                </label>
                <input
                  type="text"
                  maxLength={40}
                  disabled={Boolean(selectedStaffId)}
                  value={staffUserName}
                  onChange={(e) => setStaffUserName(e.target.value)}
                  placeholder="vd: nhanvien02"
                  className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-lg disabled:bg-slate-50 disabled:text-slate-500 focus:outline-none focus:border-amber-700"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Tên hiển thị (DisplayName)
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={staffDisplayName}
                  onChange={(e) => setStaffDisplayName(e.target.value)}
                  placeholder="vd: Nguyễn Minh Anh"
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-amber-700"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Loại tài khoản (Type)
                </label>
                <select
                  value={staffRoleType}
                  onChange={(e) => setStaffRoleType(Number(e.target.value) === 1 ? 1 : 0)}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value={0}>0 — Nhân viên (Staff)</option>
                  <option value={1}>1 — Quản trị (Admin)</option>
                </select>
              </div>

              {selectedStaffId && (
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={staffActive}
                    onChange={(e) => setStaffActive(e.target.checked)}
                    className="rounded border-slate-300 accent-amber-800"
                  />
                  <span>Cho phép hoạt động trong ca</span>
                </label>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2">
              <button
                type="button"
                disabled={busy || Boolean(selectedStaffId) || !staffUserName.trim() || !staffDisplayName.trim()}
                onClick={() =>
                  void runAction(async () => {
                    await onCreateStaff({
                      userName: staffUserName,
                      displayName: staffDisplayName,
                      roleType: staffRoleType,
                    });
                    setStaffUserName('');
                    setStaffDisplayName('');
                  })
                }
                className="h-9 inline-flex items-center justify-center gap-1 text-xs font-semibold text-white bg-amber-800 hover:bg-amber-900 disabled:opacity-40 rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm</span>
              </button>
              <button
                type="button"
                disabled={busy || !selectedStaffId || !staffDisplayName.trim()}
                onClick={() =>
                  void runAction(() =>
                    onUpdateStaff(selectedStaffId, {
                      displayName: staffDisplayName,
                      roleType: staffRoleType,
                      active: staffActive,
                    }),
                  )
                }
                className="h-9 inline-flex items-center justify-center gap-1 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-40 rounded-lg cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Sửa</span>
              </button>
              <button
                type="button"
                disabled={busy || !selectedStaffId}
                onClick={() =>
                  void runAction(async () => {
                    await onDeleteStaff(selectedStaffId);
                    setSelectedStaffId('');
                    setStaffUserName('');
                    setStaffDisplayName('');
                  })
                }
                className="h-9 inline-flex items-center justify-center gap-1 text-xs font-semibold text-red-700 bg-white border border-red-200 hover:bg-red-50 disabled:opacity-40 rounded-lg cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xóa</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
