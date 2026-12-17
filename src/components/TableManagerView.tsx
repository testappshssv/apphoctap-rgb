import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  Minus,
  Plus,
  Printer,
  Receipt,
  Trash2,
  X,
} from 'lucide-react';
import { formatDateTime, formatVND } from '../data/seedData';
import type {
  Bill,
  BillInfo,
  Food,
  FoodCategory,
  Shop,
  TableFood,
} from '../types/cafe';

interface TableManagerViewProps {
  shop: Shop;
  tables: TableFood[];
  categories: FoodCategory[];
  foods: Food[];
  activeBillsByTableId: Map<string, Bill>;
  selectedTableId: string;
  onSelectTable: (tableId: string) => void;
  billItems: BillInfo[];
  billItemsLoading: boolean;
  staffName: string;
  onAddOrAdjustFood: (food: Food, deltaCount: number) => Promise<void>;
  onDiscountChange: (discount: number) => Promise<void>;
  onCheckout: (discount: number) => Promise<void>;
  onSwitchOrMerge: (targetTableId: string) => Promise<void>;
  onSeedSampleData?: () => Promise<void>;
  seeding?: boolean;
}

export const TableManagerView: React.FC<TableManagerViewProps> = ({
  shop,
  tables,
  categories,
  foods,
  activeBillsByTableId,
  selectedTableId,
  onSelectTable,
  billItems,
  billItemsLoading,
  staffName,
  onAddOrAdjustFood,
  onDiscountChange,
  onCheckout,
  onSwitchOrMerge,
  onSeedSampleData,
  seeding,
}) => {
  const [tableFilter, setTableFilter] = useState<'all' | 'occupied' | 'empty'>('all');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [selectedFoodId, setSelectedFoodId] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [discountInput, setDiscountInput] = useState<number>(0);
  const [targetTableId, setTargetTableId] = useState<string>('');
  const [busy, setBusy] = useState<boolean>(false);
  const [confirmAction, setConfirmAction] = useState<'checkout' | 'switch' | null>(null);
  const [showReceipt, setShowReceipt] = useState<boolean>(false);

  const selectedTable = useMemo(
    () => tables.find((t) => t.id === selectedTableId) || tables[0] || null,
    [tables, selectedTableId],
  );

  const activeBill = selectedTable
    ? activeBillsByTableId.get(selectedTable.id) || null
    : null;

  // Sync discount input when switching tables
  useEffect(() => {
    setDiscountInput(activeBill?.discount ?? 0);
  }, [activeBill?.id, activeBill?.discount]);

  // Default category selection
  useEffect(() => {
    if (categories.length > 0 && !categories.some((c) => c.id === selectedCategoryId)) {
      setSelectedCategoryId(categories[0].id);
    }
  }, [categories, selectedCategoryId]);

  const foodsInCategory = useMemo(
    () => foods.filter((f) => f.categoryId === selectedCategoryId),
    [foods, selectedCategoryId],
  );

  // Default food selection within active category
  useEffect(() => {
    if (foodsInCategory.length > 0 && !foodsInCategory.some((f) => f.id === selectedFoodId)) {
      setSelectedFoodId(foodsInCategory[0].id);
    } else if (foodsInCategory.length === 0) {
      setSelectedFoodId('');
    }
  }, [foodsInCategory, selectedFoodId]);

  // Default target table for switching
  const otherTables = useMemo(
    () => tables.filter((t) => t.id !== selectedTable?.id),
    [tables, selectedTable?.id],
  );

  useEffect(() => {
    if (otherTables.length > 0 && !otherTables.some((t) => t.id === targetTableId)) {
      setTargetTableId(otherTables[0].id);
    }
  }, [otherTables, targetTableId]);

  const filteredTables = useMemo(() => {
    if (tableFilter === 'occupied') return tables.filter((t) => t.status === 'Có người');
    if (tableFilter === 'empty') return tables.filter((t) => t.status === 'Trống');
    return tables;
  }, [tables, tableFilter]);

  const occupiedCount = useMemo(
    () => tables.filter((t) => t.status === 'Có người').length,
    [tables],
  );

  const subtotal = useMemo(
    () => billItems.reduce((sum, item) => sum + item.totalPrice, 0),
    [billItems],
  );

  const clampedDiscount = Math.min(100, Math.max(0, Math.round(discountInput || 0)));
  const discountAmount = Math.round((subtotal * clampedDiscount) / 100);
  const finalTotal = Math.max(0, subtotal - discountAmount);

  const selectedFood = useMemo(
    () => foods.find((f) => f.id === selectedFoodId) || null,
    [foods, selectedFoodId],
  );

  const targetTable = useMemo(
    () => tables.find((t) => t.id === targetTableId) || null,
    [tables, targetTableId],
  );

  const handleAddClick = async () => {
    if (!selectedTable || !selectedFood || quantity === 0 || busy) return;
    setBusy(true);
    try {
      await onAddOrAdjustFood(selectedFood, quantity);
      setQuantity(1);
    } finally {
      setBusy(false);
    }
  };

  const handleQuickItemDelta = async (food: Food, delta: number) => {
    if (!selectedTable || busy) return;
    setBusy(true);
    try {
      await onAddOrAdjustFood(food, delta);
    } finally {
      setBusy(false);
    }
  };

  const handleApplyDiscountBlur = async () => {
    if (!activeBill || clampedDiscount === activeBill.discount) return;
    setBusy(true);
    try {
      await onDiscountChange(clampedDiscount);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmCheckout = async () => {
    if (!activeBill || busy) return;
    setBusy(true);
    try {
      await onCheckout(clampedDiscount);
      setConfirmAction(null);
      setShowReceipt(false);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmSwitch = async () => {
    if (!activeBill || !targetTableId || busy) return;
    setBusy(true);
    try {
      await onSwitchOrMerge(targetTableId);
      setConfirmAction(null);
    } finally {
      setBusy(false);
    }
  };

  // Keyboard shortcuts matching HowKteam fTableManager (Ctrl+N Add Food, Ctrl+T Checkout)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        if (selectedTable && selectedFood && !busy) {
          void handleAddClick();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 't') {
        e.preventDefault();
        if (activeBill && billItems.length > 0 && !busy) {
          setConfirmAction('checkout');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (tables.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-xl mx-auto my-8">
        <h2 className="text-lg font-bold text-slate-900">Quán chưa có dữ liệu bàn và thực đơn</h2>
        <p className="text-sm text-slate-500 mt-2 leading-relaxed">
          Khởi tạo bộ dữ liệu mẫu gồm 12 bàn, 4 danh mục đồ uống, 12 món đặc trưng và tài khoản nhân viên để bắt đầu sử dụng ngay.
        </p>
        {onSeedSampleData && (
          <button
            type="button"
            onClick={() => void onSeedSampleData()}
            disabled={seeding}
            className="mt-5 px-5 py-2.5 text-sm font-semibold text-white bg-amber-800 hover:bg-amber-900 disabled:opacity-60 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            {seeding ? 'Đang tạo dữ liệu mẫu...' : 'Tạo dữ liệu quán cafe mẫu'}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* LEFT ZONE: Sơ đồ bàn (FlowLayoutPanel) */}
      <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-bold text-slate-900">Sơ đồ bàn phục vụ</h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {tables.length} bàn · {occupiedCount} có người · {tables.length - occupiedCount} trống
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                ['all', 'Tất cả'],
                ['occupied', 'Có người'],
                ['empty', 'Trống'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTableFilter(key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tableFilter === key
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {filteredTables.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Không có bàn nào phù hợp bộ lọc hiện tại.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 pt-4">
            {filteredTables.map((tbl) => {
              const bill = activeBillsByTableId.get(tbl.id);
              const isSelected = selectedTable?.id === tbl.id;
              const isOccupied = tbl.status === 'Có người';

              return (
                <button
                  key={tbl.id}
                  type="button"
                  onClick={() => onSelectTable(tbl.id)}
                  className={`text-left p-3.5 rounded-lg border transition-all cursor-pointer flex flex-col justify-between min-h-[104px] focus-visible:outline-2 focus-visible:outline-amber-700 ${
                    isSelected
                      ? isOccupied
                        ? 'bg-amber-50 border-amber-700 ring-1 ring-amber-700'
                        : 'bg-slate-50 border-slate-900 ring-1 ring-slate-900'
                      : isOccupied
                        ? 'bg-amber-50/60 border-amber-200 hover:border-amber-400'
                        : 'bg-white border-slate-200 hover:border-slate-400 hover:bg-slate-50/70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900 truncate">
                      {tbl.name}
                    </span>
                    <span
                      className={`text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                        isOccupied ? 'text-amber-800' : 'text-slate-400'
                      }`}
                    >
                      {tbl.status}
                    </span>
                  </div>

                  <div className="pt-3 border-t border-slate-200/70 mt-3">
                    {isOccupied && bill ? (
                      <div className="font-mono text-xs font-semibold text-amber-900 tabular-nums">
                        {formatVND(bill.finalPrice)}
                      </div>
                    ) : (
                      <div className="text-xs text-slate-400">Sẵn sàng</div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Fast menu tap bar */}
        {foodsInCategory.length > 0 && (
          <div className="mt-6 pt-5 border-t border-slate-200">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Chọn nhanh món ({categories.find((c) => c.id === selectedCategoryId)?.name || 'Thực đơn'})
              </h3>
              <span className="text-xs text-slate-500">
                Nhấn để thêm +1 vào {selectedTable?.name}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {foodsInCategory.map((food) => (
                <button
                  key={food.id}
                  type="button"
                  disabled={busy}
                  onClick={() => void handleQuickItemDelta(food, 1)}
                  className="p-3 rounded-lg border border-slate-200 bg-slate-50/50 hover:bg-amber-50/60 hover:border-amber-300 text-left transition-colors cursor-pointer disabled:opacity-50"
                >
                  <div className="text-xs font-semibold text-slate-900 truncate">
                    {food.name}
                  </div>
                  <div className="font-mono text-xs text-amber-800 font-medium tabular-nums mt-1">
                    {formatVND(food.price)}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* RIGHT ZONE: Order & Bill Panel (fTableManager right column) */}
      <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-5">
        {/* Selected Table Header */}
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {selectedTable ? `Hóa đơn — ${selectedTable.name}` : 'Chưa chọn bàn'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {activeBill
                ? `Giờ vào: ${formatDateTime(activeBill.dateCheckIn?.toDate?.())} · Trạng thái: Đang phục vụ`
                : 'Bàn trống · Chọn món để mở hóa đơn mới'}
            </p>
          </div>
          {activeBill && billItems.length > 0 && (
            <button
              type="button"
              onClick={() => setShowReceipt(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>In hóa đơn</span>
            </button>
          )}
        </div>

        {/* Classic HowKteam Add Food Controls: Category ComboBox + Food ComboBox + NumericUpDown + Thêm món */}
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="pos-category"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                Danh mục
              </label>
              <select
                id="pos-category"
                value={selectedCategoryId}
                onChange={(e) => setSelectedCategoryId(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-amber-700"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="pos-food"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                Món ăn / Đồ uống
              </label>
              <select
                id="pos-food"
                value={selectedFoodId}
                onChange={(e) => setSelectedFoodId(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-amber-700"
              >
                {foodsInCategory.length === 0 ? (
                  <option value="">Danh mục chưa có món</option>
                ) : (
                  foodsInCategory.map((food) => (
                    <option key={food.id} value={food.id}>
                      {food.name} ({formatVND(food.price)})
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div className="flex items-end gap-3">
            <div className="w-28 shrink-0">
              <label
                htmlFor="pos-qty"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                Số lượng
              </label>
              <input
                id="pos-qty"
                type="number"
                min={-50}
                max={99}
                value={quantity}
                onChange={(e) => setQuantity(parseInt(e.target.value, 10) || 0)}
                className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-amber-700"
              />
            </div>

            <button
              type="button"
              onClick={() => void handleAddClick()}
              disabled={!selectedFood || quantity === 0 || busy}
              className="flex-1 h-10 inline-flex items-center justify-center gap-2 px-4 text-sm font-semibold text-white bg-amber-800 hover:bg-amber-900 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{quantity < 0 ? 'Bớt món' : 'Thêm món'}</span>
            </button>
          </div>
        </div>

        {/* Bill ListView Table */}
        <div className="border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="text-left py-2.5 px-3">Tên món</th>
                  <th className="text-center py-2.5 px-2 w-24">SL</th>
                  <th className="text-right py-2.5 px-3">Đơn giá</th>
                  <th className="text-right py-2.5 px-3">Thành tiền</th>
                  <th className="w-9" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {billItemsLoading ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-xs text-slate-400">
                      Đang tải chi tiết hóa đơn...
                    </td>
                  </tr>
                ) : billItems.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center">
                      <Receipt className="w-6 h-6 text-slate-300 mx-auto mb-2" />
                      <p className="text-xs text-slate-500">
                        Chưa có món nào trên {selectedTable?.name}.
                      </p>
                    </td>
                  </tr>
                ) : (
                  billItems.map((item) => {
                    const matchedFood = foods.find((f) => f.id === item.foodId) || {
                      id: item.foodId,
                      name: item.foodName,
                      categoryId: '',
                      price: item.price,
                      ownerId: item.ownerId,
                    };

                    return (
                      <tr key={item.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-3 font-medium text-slate-900">
                          {item.foodName}
                        </td>
                        <td className="py-2.5 px-2">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              disabled={busy}
                              aria-label={`Giảm số lượng ${item.foodName}`}
                              onClick={() => void handleQuickItemDelta(matchedFood, -1)}
                              className="w-6 h-6 rounded border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-40"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-7 text-center font-mono text-xs font-semibold tabular-nums">
                              {item.count}
                            </span>
                            <button
                              type="button"
                              disabled={busy}
                              aria-label={`Tăng số lượng ${item.foodName}`}
                              onClick={() => void handleQuickItemDelta(matchedFood, 1)}
                              className="w-6 h-6 rounded border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-40"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-xs text-slate-600 tabular-nums">
                          {formatVND(item.price)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                          {formatVND(item.totalPrice)}
                        </td>
                        <td className="py-2.5 pr-2 text-right">
                          <button
                            type="button"
                            disabled={busy}
                            aria-label={`Xóa ${item.foodName}`}
                            onClick={() =>
                              void handleQuickItemDelta(matchedFood, -item.count)
                            }
                            className="p-1 text-slate-400 hover:text-red-600 transition-colors cursor-pointer disabled:opacity-40"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Switch / Merge Table & Discount Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div className="space-y-1.5">
            <label
              htmlFor="pos-switch-table"
              className="block text-xs font-medium text-slate-600"
            >
              Chuyển / Gộp sang bàn
            </label>
            <div className="flex items-center gap-2">
              <select
                id="pos-switch-table"
                value={targetTableId}
                onChange={(e) => setTargetTableId(e.target.value)}
                disabled={!activeBill || otherTables.length === 0}
                className="flex-1 h-10 px-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 disabled:bg-slate-50 disabled:text-slate-400"
              >
                {otherTables.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.status})
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!activeBill || !targetTableId || busy}
                onClick={() => setConfirmAction('switch')}
                className="h-10 px-3 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>Chuyển</span>
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="pos-discount"
              className="block text-xs font-medium text-slate-600"
            >
              Giảm giá (%)
            </label>
            <input
              id="pos-discount"
              type="number"
              min={0}
              max={100}
              value={discountInput}
              disabled={!activeBill}
              onChange={(e) =>
                setDiscountInput(
                  Math.min(100, Math.max(0, parseInt(e.target.value, 10) || 0)),
                )
              }
              onBlur={() => void handleApplyDiscountBlur()}
              className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg text-slate-900 disabled:bg-slate-50 disabled:text-slate-400 focus:outline-none focus:border-amber-700"
            />
          </div>
        </div>

        {/* Totals & Checkout CTA */}
        <div className="pt-4 border-t border-slate-200 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Tạm tính</span>
            <span className="font-mono tabular-nums">{formatVND(subtotal)}</span>
          </div>
          {clampedDiscount > 0 && (
            <div className="flex items-center justify-between text-xs text-amber-800">
              <span>Giảm giá ({clampedDiscount}%)</span>
              <span className="font-mono tabular-nums">-{formatVND(discountAmount)}</span>
            </div>
          )}
          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <span className="text-sm font-bold text-slate-900">Tổng thanh toán</span>
            <span className="text-xl font-bold font-mono text-amber-900 tabular-nums">
              {formatVND(finalTotal)}
            </span>
          </div>

          <button
            type="button"
            disabled={!activeBill || billItems.length === 0 || busy}
            onClick={() => setConfirmAction('checkout')}
            className="w-full mt-3 h-11 inline-flex items-center justify-center gap-2 px-5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-40 rounded-lg transition-colors cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Thanh toán hóa đơn</span>
          </button>
          <p className="text-[11px] text-slate-400 text-center">
            Phím tắt: Ctrl + N để thêm món · Ctrl + T để thanh toán
          </p>
        </div>
      </section>

      {/* Confirmation Modal (Checkout or Switch/Merge Table) */}
      {confirmAction && selectedTable && activeBill && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {confirmAction === 'checkout'
                  ? `Xác nhận thanh toán ${selectedTable.name}`
                  : `Xác nhận chuyển / gộp bàn`}
              </h3>
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {confirmAction === 'checkout' ? (
              <div className="space-y-2 text-sm text-slate-600">
                <p>
                  Thanh toán hóa đơn cho <strong className="text-slate-900">{selectedTable.name}</strong>?
                </p>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span>Tạm tính:</span>
                    <span className="font-mono tabular-nums">{formatVND(subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Giảm giá:</span>
                    <span className="font-mono tabular-nums">{clampedDiscount}%</span>
                  </div>
                  <div className="flex justify-between font-bold text-slate-900 pt-1.5 border-t border-slate-200">
                    <span>Thành tiền:</span>
                    <span className="font-mono tabular-nums text-amber-900">
                      {formatVND(finalTotal)}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-600 leading-relaxed">
                Bạn có chắc muốn{' '}
                {targetTable?.status === 'Có người' ? 'gộp toàn bộ món từ' : 'chuyển'}{' '}
                <strong className="text-slate-900">{selectedTable.name}</strong> sang{' '}
                <strong className="text-slate-900">{targetTable?.name}</strong>?
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void (confirmAction === 'checkout'
                    ? handleConfirmCheckout()
                    : handleConfirmSwitch())
                }
                className="px-4 py-2 text-xs font-semibold text-white bg-amber-800 hover:bg-amber-900 disabled:opacity-50 rounded-lg cursor-pointer"
              >
                {busy
                  ? 'Đang xử lý...'
                  : confirmAction === 'checkout'
                    ? 'Xác nhận thanh toán'
                    : 'Xác nhận chuyển bàn'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Thermal Receipt Print Preview Modal */}
      {showReceipt && selectedTable && activeBill && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-sm w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Xem trước phiếu thanh toán</h3>
              <button
                type="button"
                onClick={() => setShowReceipt(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div
              id="thermal-receipt"
              className="p-4 border border-dashed border-slate-300 rounded-lg font-mono text-xs text-slate-900 space-y-2.5 bg-white"
            >
              <div className="text-center border-b border-dashed border-slate-300 pb-2.5">
                <div className="text-sm font-bold uppercase">{shop.name}</div>
                {shop.address && <div className="text-[11px] text-slate-600">{shop.address}</div>}
                {shop.phone && <div className="text-[11px] text-slate-600">ĐT: {shop.phone}</div>}
              </div>

              <div className="space-y-0.5 text-[11px]">
                <div className="flex justify-between">
                  <span>Bàn: {selectedTable.name}</span>
                  <span>Thu ngân: {staffName}</span>
                </div>
                <div>Giờ vào: {formatDateTime(activeBill.dateCheckIn?.toDate?.())}</div>
              </div>

              <div className="border-t border-b border-dashed border-slate-300 py-2 space-y-1">
                {billItems.map((item) => (
                  <div key={item.id} className="flex justify-between gap-2">
                    <span className="truncate">
                      {item.foodName} x{item.count}
                    </span>
                    <span className="tabular-nums shrink-0">{formatVND(item.totalPrice)}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span>Tạm tính:</span>
                  <span className="tabular-nums">{formatVND(subtotal)}</span>
                </div>
                {clampedDiscount > 0 && (
                  <div className="flex justify-between">
                    <span>Giảm giá ({clampedDiscount}%):</span>
                    <span className="tabular-nums">-{formatVND(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-xs font-bold pt-1 border-t border-slate-200">
                  <span>TỔNG CỘNG:</span>
                  <span className="tabular-nums">{formatVND(finalTotal)}</span>
                </div>
              </div>

              <p className="text-center text-[10px] text-slate-500 pt-2">
                Cảm ơn quý khách và hẹn gặp lại!
              </p>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowReceipt(false)}
                className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>In phiếu</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
