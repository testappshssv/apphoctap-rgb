import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  SEED_CATEGORIES,
  SEED_FOODS,
  SEED_STAFF,
  SEED_TABLES,
} from '../data/seedData';
import type { Bill, BillInfo, Food, Shop, TableFood, UserProfile } from '../types/cafe';

const ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_.-]+$/;

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

function sanitizeText(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export async function ensureUserAndShop(
  uid: string,
  displayName: string,
  email: string | null,
): Promise<{ profile: UserProfile; shop: Shop }> {
  const safeName = sanitizeText(displayName || 'Nhân viên', 80) || 'Nhân viên';
  const isBootstrappedAdmin =
    email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

  const userRef = doc(db, 'users', uid);
  const shopRef = doc(db, 'shops', uid);

  let profile: UserProfile;
  try {
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) {
      const role: 'admin' | 'staff' = isBootstrappedAdmin ? 'admin' : 'staff';
      await setDoc(userRef, {
        displayName: safeName,
        role,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      profile = { id: uid, displayName: safeName, role };
    } else {
      const d = userSnap.data();
      profile = {
        id: uid,
        displayName: String(d.displayName || safeName),
        role: d.role === 'admin' ? 'admin' : 'staff',
        createdAt: d.createdAt,
        updatedAt: d.updatedAt,
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }

  let shop: Shop;
  try {
    const shopSnap = await getDoc(shopRef);
    if (!shopSnap.exists()) {
      const defaultShop = {
        name: 'Kteam Coffee House',
        address: '268 Lý Thường Kiệt, Quận 10, TP. Hồ Chí Minh',
        phone: '0909 123 456',
        ownerId: uid,
        seeded: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(shopRef, defaultShop);
      shop = {
        id: uid,
        name: defaultShop.name,
        address: defaultShop.address,
        phone: defaultShop.phone,
        ownerId: uid,
        seeded: false,
      };
    } else {
      const d = shopSnap.data();
      shop = {
        id: uid,
        name: String(d.name || 'Kteam Coffee House'),
        address: String(d.address || ''),
        phone: String(d.phone || ''),
        ownerId: String(d.ownerId || uid),
        seeded: Boolean(d.seeded),
        createdAt: d.createdAt,
        updatedAt: d.updatedAt,
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `shops/${uid}`);
  }

  return { profile, shop };
}

/**
 * Seeds default Vietnamese cafe categories, menu items, 12 tables, and 2 staff entries once.
 * Guarded by shop.seeded sentinel so it never duplicates.
 */
export async function seedShopWorkspace(shopId: string): Promise<void> {
  const path = `shops/${shopId}`;
  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    for (const cat of SEED_CATEGORIES) {
      batch.set(doc(db, 'shops', shopId, 'categories', cat.id), {
        name: cat.name,
        ownerId: shopId,
        createdAt: now,
        updatedAt: now,
      });
    }

    for (const food of SEED_FOODS) {
      batch.set(doc(db, 'shops', shopId, 'foods', food.id), {
        name: food.name,
        categoryId: food.categoryId,
        price: food.price,
        ownerId: shopId,
        createdAt: now,
        updatedAt: now,
      });
    }

    for (const tbl of SEED_TABLES) {
      batch.set(doc(db, 'shops', shopId, 'tables', tbl.id), {
        name: tbl.name,
        status: 'Trống',
        activeBillId: '',
        ownerId: shopId,
        createdAt: now,
        updatedAt: now,
      });
    }

    for (const st of SEED_STAFF) {
      batch.set(doc(db, 'shops', shopId, 'staffAccounts', st.id), {
        userName: st.userName,
        displayName: st.displayName,
        roleType: st.roleType,
        active: true,
        ownerId: shopId,
        createdAt: now,
        updatedAt: now,
      });
    }

    batch.update(doc(db, 'shops', shopId), {
      seeded: true,
      updatedAt: now,
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserDisplayName(uid: string, displayName: string): Promise<void> {
  const safeName = sanitizeText(displayName, 80);
  if (!safeName) throw new Error('Tên hiển thị không được để trống.');
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: safeName,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function updateShopProfile(
  shopId: string,
  payload: { name: string; address: string; phone: string },
): Promise<void> {
  const name = sanitizeText(payload.name, 100);
  if (!name) throw new Error('Tên quán không được để trống.');
  try {
    await updateDoc(doc(db, 'shops', shopId), {
      name,
      address: sanitizeText(payload.address, 200),
      phone: sanitizeText(payload.phone, 30),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `shops/${shopId}`);
  }
}

// ==================== POS / BILL OPERATIONS ====================

export async function addOrAdjustFoodOnTable(params: {
  shopId: string;
  table: TableFood;
  food: Food;
  deltaCount: number;
  currentItems: BillInfo[];
  activeBill: Bill | null;
  staffName: string;
}): Promise<string> {
  const { shopId, table, food, deltaCount, currentItems, activeBill, staffName } = params;
  const intDelta = Math.trunc(deltaCount);
  if (intDelta === 0) return table.activeBillId;

  const safeStaff = sanitizeText(staffName || 'Nhân viên', 80) || 'Nhân viên';

  // Case 1: Table has no active unpaid bill yet
  if (!table.activeBillId || !activeBill) {
    if (intDelta <= 0) {
      throw new Error('Bàn chưa có hóa đơn, số lượng thêm phải lớn hơn 0.');
    }
    const count = Math.min(999, intDelta);
    const lineTotal = food.price * count;
    const newBillId = makeId('bill');
    const newItemId = makeId('item');

    try {
      const batch = writeBatch(db);
      const now = serverTimestamp();

      batch.set(doc(db, 'shops', shopId, 'bills', newBillId), {
        tableId: table.id,
        tableName: sanitizeText(table.name, 60),
        dateCheckIn: now,
        status: 0,
        discount: 0,
        totalPrice: lineTotal,
        finalPrice: lineTotal,
        staffName: safeStaff,
        ownerId: shopId,
        createdAt: now,
        updatedAt: now,
      });

      batch.set(doc(db, 'shops', shopId, 'bills', newBillId, 'items', newItemId), {
        billId: newBillId,
        foodId: food.id,
        foodName: sanitizeText(food.name, 100),
        price: food.price,
        count,
        totalPrice: lineTotal,
        ownerId: shopId,
        createdAt: now,
        updatedAt: now,
      });

      batch.update(doc(db, 'shops', shopId, 'tables', table.id), {
        status: 'Có người',
        activeBillId: newBillId,
        updatedAt: now,
      });

      await batch.commit();
      return newBillId;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `shops/${shopId}/bills/${newBillId}`);
    }
  }

  // Case 2: Table already has an active unpaid bill
  const billId = activeBill.id;
  const existingItem = currentItems.find((item) => item.foodId === food.id);
  const discount = activeBill.discount || 0;

  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    let nextItems: { id: string; totalPrice: number }[] = currentItems.map((i) => ({
      id: i.id,
      totalPrice: i.totalPrice,
    }));

    if (existingItem) {
      const nextCount = existingItem.count + intDelta;
      if (nextCount <= 0) {
        batch.delete(doc(db, 'shops', shopId, 'bills', billId, 'items', existingItem.id));
        nextItems = nextItems.filter((i) => i.id !== existingItem.id);
      } else {
        const boundedCount = Math.min(999, nextCount);
        const lineTotal = existingItem.price * boundedCount;
        batch.update(doc(db, 'shops', shopId, 'bills', billId, 'items', existingItem.id), {
          count: boundedCount,
          totalPrice: lineTotal,
          updatedAt: now,
        });
        nextItems = nextItems.map((i) =>
          i.id === existingItem.id ? { ...i, totalPrice: lineTotal } : i,
        );
      }
    } else {
      if (intDelta <= 0) {
        throw new Error('Món này chưa có trong hóa đơn để trừ số lượng.');
      }
      const boundedCount = Math.min(999, intDelta);
      const lineTotal = food.price * boundedCount;
      const newItemId = makeId('item');
      batch.set(doc(db, 'shops', shopId, 'bills', billId, 'items', newItemId), {
        billId,
        foodId: food.id,
        foodName: sanitizeText(food.name, 100),
        price: food.price,
        count: boundedCount,
        totalPrice: lineTotal,
        ownerId: shopId,
        createdAt: now,
        updatedAt: now,
      });
      nextItems.push({ id: newItemId, totalPrice: lineTotal });
    }

    if (nextItems.length === 0) {
      // All items removed -> delete unpaid bill and reset table to Trống (matches HowKteam UTG_UpdateBillInfo)
      batch.delete(doc(db, 'shops', shopId, 'bills', billId));
      batch.update(doc(db, 'shops', shopId, 'tables', table.id), {
        status: 'Trống',
        activeBillId: '',
        updatedAt: now,
      });
      await batch.commit();
      return '';
    }

    const totalPrice = nextItems.reduce((sum, i) => sum + i.totalPrice, 0);
    const finalPrice = Math.max(0, Math.round(totalPrice - (totalPrice * discount) / 100));

    batch.update(doc(db, 'shops', shopId, 'bills', billId), {
      totalPrice,
      discount,
      finalPrice,
      updatedAt: now,
    });

    await batch.commit();
    return billId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `shops/${shopId}/bills/${billId}`);
  }
}

export async function updateBillDiscount(
  shopId: string,
  bill: Bill,
  discountPercent: number,
): Promise<void> {
  const discount = Math.round(clampNumber(discountPercent, 0, 100));
  const finalPrice = Math.max(0, Math.round(bill.totalPrice - (bill.totalPrice * discount) / 100));
  try {
    await updateDoc(doc(db, 'shops', shopId, 'bills', bill.id), {
      totalPrice: bill.totalPrice,
      discount,
      finalPrice,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `shops/${shopId}/bills/${bill.id}`);
  }
}

export async function checkoutTableBill(params: {
  shopId: string;
  table: TableFood;
  bill: Bill;
  discountPercent: number;
  staffName: string;
}): Promise<void> {
  const { shopId, table, bill, discountPercent, staffName } = params;
  const discount = Math.round(clampNumber(discountPercent, 0, 100));
  const finalPrice = Math.max(0, Math.round(bill.totalPrice - (bill.totalPrice * discount) / 100));
  const safeStaff = sanitizeText(staffName || 'Nhân viên', 80) || 'Nhân viên';

  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    batch.update(doc(db, 'shops', shopId, 'bills', bill.id), {
      status: 1,
      discount,
      totalPrice: bill.totalPrice,
      finalPrice,
      dateCheckOut: now,
      staffName: safeStaff,
      updatedAt: now,
    });

    batch.update(doc(db, 'shops', shopId, 'tables', table.id), {
      status: 'Trống',
      activeBillId: '',
      updatedAt: now,
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `shops/${shopId}/bills/${bill.id}`);
  }
}

/**
 * Mirrors HowKteam's USP_SwitchTable:
 * - If target table is empty: moves the active bill to target table.
 * - If target table is occupied: merges all BillInfo items into target table's bill and closes source bill.
 */
export async function switchOrMergeTable(params: {
  shopId: string;
  sourceTable: TableFood;
  targetTable: TableFood;
  sourceBill: Bill;
  targetBill: Bill | null;
}): Promise<void> {
  const { shopId, sourceTable, targetTable, sourceBill, targetBill } = params;
  if (sourceTable.id === targetTable.id) return;

  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    if (!targetTable.activeBillId || !targetBill) {
      // Simple switch to empty table
      batch.update(doc(db, 'shops', shopId, 'bills', sourceBill.id), {
        tableId: targetTable.id,
        tableName: sanitizeText(targetTable.name, 60),
        totalPrice: sourceBill.totalPrice,
        finalPrice: sourceBill.finalPrice,
        updatedAt: now,
      });

      batch.update(doc(db, 'shops', shopId, 'tables', sourceTable.id), {
        status: 'Trống',
        activeBillId: '',
        updatedAt: now,
      });

      batch.update(doc(db, 'shops', shopId, 'tables', targetTable.id), {
        status: 'Có người',
        activeBillId: sourceBill.id,
        updatedAt: now,
      });

      await batch.commit();
      return;
    }

    // Merge sourceBill items into targetBill
    const sourceItemsSnap = await getDocs(
      query(
        collection(db, 'shops', shopId, 'bills', sourceBill.id, 'items'),
        where('ownerId', '==', shopId),
        limit(100),
      ),
    );
    const targetItemsSnap = await getDocs(
      query(
        collection(db, 'shops', shopId, 'bills', targetBill.id, 'items'),
        where('ownerId', '==', shopId),
        limit(100),
      ),
    );

    const targetByFoodId = new Map<string, BillInfo>();
    targetItemsSnap.forEach((docSnap) => {
      const data = docSnap.data() as Omit<BillInfo, 'id'>;
      targetByFoodId.set(data.foodId, { id: docSnap.id, ...data });
    });

    let addedTotal = 0;
    sourceItemsSnap.forEach((docSnap) => {
      const src = docSnap.data() as Omit<BillInfo, 'id'>;
      const existingTarget = targetByFoodId.get(src.foodId);

      if (existingTarget) {
        const nextCount = Math.min(999, existingTarget.count + src.count);
        const nextLineTotal = existingTarget.price * nextCount;
        addedTotal += nextLineTotal - existingTarget.totalPrice;
        batch.update(
          doc(db, 'shops', shopId, 'bills', targetBill.id, 'items', existingTarget.id),
          {
            count: nextCount,
            totalPrice: nextLineTotal,
            updatedAt: now,
          },
        );
      } else {
        const newItemId = makeId('item');
        addedTotal += src.totalPrice;
        batch.set(doc(db, 'shops', shopId, 'bills', targetBill.id, 'items', newItemId), {
          billId: targetBill.id,
          foodId: src.foodId,
          foodName: src.foodName,
          price: src.price,
          count: src.count,
          totalPrice: src.totalPrice,
          ownerId: shopId,
          createdAt: now,
          updatedAt: now,
        });
      }

      batch.delete(doc(db, 'shops', shopId, 'bills', sourceBill.id, 'items', docSnap.id));
    });

    const newTotal = targetBill.totalPrice + addedTotal;
    const discount = targetBill.discount || 0;
    const newFinal = Math.max(0, Math.round(newTotal - (newTotal * discount) / 100));

    batch.update(doc(db, 'shops', shopId, 'bills', targetBill.id), {
      totalPrice: newTotal,
      discount,
      finalPrice: newFinal,
      updatedAt: now,
    });

    batch.delete(doc(db, 'shops', shopId, 'bills', sourceBill.id));

    batch.update(doc(db, 'shops', shopId, 'tables', sourceTable.id), {
      status: 'Trống',
      activeBillId: '',
      updatedAt: now,
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `shops/${shopId}/tables/${sourceTable.id}`);
  }
}

// ==================== ADMIN CRUD: CATEGORIES ====================

export async function createCategory(shopId: string, name: string): Promise<void> {
  const safeName = sanitizeText(name, 80);
  if (!safeName) throw new Error('Tên danh mục không được để trống.');
  const id = makeId('cat');
  try {
    await setDoc(doc(db, 'shops', shopId, 'categories', id), {
      name: safeName,
      ownerId: shopId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `shops/${shopId}/categories/${id}`);
  }
}

export async function updateCategory(
  shopId: string,
  categoryId: string,
  name: string,
): Promise<void> {
  const safeName = sanitizeText(name, 80);
  if (!safeName) throw new Error('Tên danh mục không được để trống.');
  try {
    await updateDoc(doc(db, 'shops', shopId, 'categories', categoryId), {
      name: safeName,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `shops/${shopId}/categories/${categoryId}`);
  }
}

export async function deleteCategory(shopId: string, categoryId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'shops', shopId, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `shops/${shopId}/categories/${categoryId}`);
  }
}

// ==================== ADMIN CRUD: FOODS ====================

export async function createFood(
  shopId: string,
  payload: { name: string; categoryId: string; price: number },
): Promise<void> {
  const name = sanitizeText(payload.name, 100);
  if (!name) throw new Error('Tên món không được để trống.');
  if (!ID_REGEX.test(payload.categoryId)) throw new Error('Vui lòng chọn danh mục hợp lệ.');
  const price = Math.round(clampNumber(payload.price, 0, 100000000));
  const id = makeId('food');

  try {
    await setDoc(doc(db, 'shops', shopId, 'foods', id), {
      name,
      categoryId: payload.categoryId,
      price,
      ownerId: shopId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `shops/${shopId}/foods/${id}`);
  }
}

export async function updateFood(
  shopId: string,
  foodId: string,
  payload: { name: string; categoryId: string; price: number },
): Promise<void> {
  const name = sanitizeText(payload.name, 100);
  if (!name) throw new Error('Tên món không được để trống.');
  if (!ID_REGEX.test(payload.categoryId)) throw new Error('Vui lòng chọn danh mục hợp lệ.');
  const price = Math.round(clampNumber(payload.price, 0, 100000000));

  try {
    await updateDoc(doc(db, 'shops', shopId, 'foods', foodId), {
      name,
      categoryId: payload.categoryId,
      price,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `shops/${shopId}/foods/${foodId}`);
  }
}

export async function deleteFood(shopId: string, foodId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'shops', shopId, 'foods', foodId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `shops/${shopId}/foods/${foodId}`);
  }
}

// ==================== ADMIN CRUD: TABLES ====================

export async function createTable(shopId: string, name: string): Promise<void> {
  const safeName = sanitizeText(name, 60);
  if (!safeName) throw new Error('Tên bàn không được để trống.');
  const id = makeId('table');

  try {
    await setDoc(doc(db, 'shops', shopId, 'tables', id), {
      name: safeName,
      status: 'Trống',
      activeBillId: '',
      ownerId: shopId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `shops/${shopId}/tables/${id}`);
  }
}

export async function updateTableName(
  shopId: string,
  tableId: string,
  name: string,
): Promise<void> {
  const safeName = sanitizeText(name, 60);
  if (!safeName) throw new Error('Tên bàn không được để trống.');

  try {
    await updateDoc(doc(db, 'shops', shopId, 'tables', tableId), {
      name: safeName,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `shops/${shopId}/tables/${tableId}`);
  }
}

export async function deleteTable(shopId: string, tableId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'shops', shopId, 'tables', tableId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `shops/${shopId}/tables/${tableId}`);
  }
}

// ==================== ADMIN CRUD: STAFF ACCOUNTS ====================

export async function createStaffAccount(
  shopId: string,
  payload: { userName: string; displayName: string; roleType: 0 | 1 },
): Promise<void> {
  const userName = sanitizeText(payload.userName, 40);
  const displayName = sanitizeText(payload.displayName, 80);
  if (userName.length < 2 || !USERNAME_REGEX.test(userName)) {
    throw new Error('Tên đăng nhập chỉ gồm chữ cái, số, dấu gạch dưới, gạch ngang hoặc dấu chấm (2–40 ký tự).');
  }
  if (!displayName) throw new Error('Tên hiển thị không được để trống.');
  const id = makeId('staff');

  try {
    await setDoc(doc(db, 'shops', shopId, 'staffAccounts', id), {
      userName,
      displayName,
      roleType: payload.roleType === 1 ? 1 : 0,
      active: true,
      ownerId: shopId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `shops/${shopId}/staffAccounts/${id}`);
  }
}

export async function updateStaffAccount(
  shopId: string,
  accountId: string,
  payload: { displayName: string; roleType: 0 | 1; active: boolean },
): Promise<void> {
  const displayName = sanitizeText(payload.displayName, 80);
  if (!displayName) throw new Error('Tên hiển thị không được để trống.');

  try {
    await updateDoc(doc(db, 'shops', shopId, 'staffAccounts', accountId), {
      displayName,
      roleType: payload.roleType === 1 ? 1 : 0,
      active: Boolean(payload.active),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `shops/${shopId}/staffAccounts/${accountId}`);
  }
}

export async function deleteStaffAccount(shopId: string, accountId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'shops', shopId, 'staffAccounts', accountId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `shops/${shopId}/staffAccounts/${accountId}`);
  }
}

// ==================== REVENUE QUERY (ONE-TIME READ) ====================

export async function fetchAllShopBills(shopId: string): Promise<Bill[]> {
  const path = `shops/${shopId}/bills`;
  try {
    const q = query(
      collection(db, 'shops', shopId, 'bills'),
      where('ownerId', '==', shopId),
      limit(300),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Bill, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
