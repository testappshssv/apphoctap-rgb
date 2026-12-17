# Security Specification — CafeManager (Quản Lý Quán Cafe)

## 1. Data Invariants
1. **Workspace Isolation (Master Gate)**: Every subcollection (`categories`, `foods`, `tables`, `bills`, `bills/{billId}/items`, `staffAccounts`) belongs to a parent `shops/{shopId}` document. Access requires `get(/databases/$(database)/documents/shops/$(shopId)).data.ownerId == request.auth.uid` or `isAdmin()`.
2. **No Self-Assigned Admin**: Users cannot create or update `/users/{userId}` with `role: "admin"` unless they are already an authorized admin (`isAdmin()`).
3. **Referential Integrity**:
   - A `Food` cannot be created unless its `categoryId` exists in `/shops/{shopId}/categories/{categoryId}`.
   - A `Bill` cannot be created unless its `tableId` exists in `/shops/{shopId}/tables/{tableId}`.
   - A `BillInfo` item cannot be created unless its parent `Bill` exists and is unpaid (`status == 0`), and its `foodId` exists.
4. **Terminal State Locking**: Once a `Bill` has `status == 1` (Đã thanh toán), non-admin updates to the bill or its `items` subcollection are strictly rejected.
5. **Temporal Integrity**: `createdAt` must equal `request.time` on creation and remain immutable forever; `updatedAt` must equal `request.time` on every mutation.
6. **Strict Schema & Bounds**: Every string field enforces `.size()` limits, IDs match `^[a-zA-Z0-9_\-]+$`, `price >= 0`, `discount` is an integer `0..100`, `count` is an integer `1..999`, and extra shadow fields are rejected via `keys().hasOnly(...)` and `affectedKeys().hasOnly(...)`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Read/Write**: Anonymous caller attempts to read `/shops/u1/tables/t1`. Expected: `PERMISSION_DENIED`.
2. **Cross-Tenant Access**: Authenticated user `u2` attempts to read/list `/shops/u1/bills` with `ownerId: "u1"`. Expected: `PERMISSION_DENIED`.
3. **Admin Privilege Escalation**: Non-admin user `u2` creates `/users/u2` with `role: "admin"`. Expected: `PERMISSION_DENIED`.
4. **Email Spoofing**: Caller with `email: "maimai9999999990@gmail.com"` and `email_verified: false` attempts admin read. Expected: `PERMISSION_DENIED`.
5. **Shadow Field Injection**: Owner creates a `Food` document with an extra field `isFree: true`. Expected: `PERMISSION_DENIED`.
6. **ID Poisoning**: Owner attempts to create a table with document ID containing invalid characters or length > 128 (`"bad/../id"`). Expected: `PERMISSION_DENIED`.
7. **Value Poisoning on Update**: Owner updates a `Bill`'s `discount` to `250` or `"free"`. Expected: `PERMISSION_DENIED`.
8. **Terminal State Tampering**: Owner attempts to modify `finalPrice` or revert `status` to `0` on an already paid bill (`status == 1`). Expected: `PERMISSION_DENIED`.
9. **Orphaned Food Record**: Owner creates a `Food` referencing a non-existent `categoryId: "ghost_cat"`. Expected: `PERMISSION_DENIED`.
10. **Immutable Field Tampering**: Owner attempts to change `createdAt` or `ownerId` on an existing `Bill`. Expected: `PERMISSION_DENIED`.
11. **Backdated Timestamp Forgery**: Owner creates a `Bill` with client-forged `createdAt: Timestamp(2020-01-01)` instead of `request.time`. Expected: `PERMISSION_DENIED`.
12. **PII / Profile Enumeration**: User `u2` attempts `get` or `list` on `/users/u1`. Expected: `PERMISSION_DENIED`.
