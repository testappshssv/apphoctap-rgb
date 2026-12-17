/**
 * Security Rules Specification & Dirty Dozen Payload Assertions
 * Verifies every invariant in security_spec.md against firestore.rules.
 */

export interface AdversarialPayloadTest {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  actor: {
    uid: string | null;
    email?: string;
    email_verified?: boolean;
  };
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
  enforcedByRule: string;
}

export const dirtyDozenTests: AdversarialPayloadTest[] = [
  {
    id: 1,
    name: 'Unauthenticated read of shop tables',
    collectionPath: '/shops/owner1/tables/table1',
    operation: 'get',
    actor: { uid: null },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isSignedIn() gate on tables get',
  },
  {
    id: 2,
    name: 'Cross-tenant list query on another shop bills',
    collectionPath: '/shops/owner1/bills',
    operation: 'list',
    actor: { uid: 'attacker2', email: 'attacker@example.com', email_verified: true },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'resource.data.ownerId == request.auth.uid && isShopOwner(shopId)',
  },
  {
    id: 3,
    name: 'Self-assigned admin role on user profile creation',
    collectionPath: '/users/attacker2',
    operation: 'create',
    actor: { uid: 'attacker2', email: 'attacker@example.com', email_verified: true },
    payload: { displayName: 'Hacker', role: 'admin' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: "incoming().role == 'staff' || isAdmin()",
  },
  {
    id: 4,
    name: 'Unverified admin email spoofing',
    collectionPath: '/shops/owner1',
    operation: 'get',
    actor: { uid: 'spoof3', email: 'maimai9999999990@gmail.com', email_verified: false },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isAdmin() requires request.auth.token.email_verified == true',
  },
  {
    id: 5,
    name: 'Shadow field injection on food creation',
    collectionPath: '/shops/owner1/foods/food1',
    operation: 'create',
    actor: { uid: 'owner1', email: 'owner@example.com', email_verified: true },
    payload: { name: 'Cà phê sữa', categoryId: 'cat1', price: 29000, ownerId: 'owner1', isFree: true },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidFood() keys().hasOnly(...)',
  },
  {
    id: 6,
    name: 'ID poisoning with invalid path characters',
    collectionPath: '/shops/owner1/tables/bad..id',
    operation: 'create',
    actor: { uid: 'owner1', email: 'owner@example.com', email_verified: true },
    payload: { name: 'Bàn 1', status: 'Trống', activeBillId: '', ownerId: 'owner1' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: "isValidId(tableId) regex '^[a-zA-Z0-9_\\-]+$'",
  },
  {
    id: 7,
    name: 'Value poisoning discount out of bounds on bill update',
    collectionPath: '/shops/owner1/bills/bill1',
    operation: 'update',
    actor: { uid: 'owner1', email: 'owner@example.com', email_verified: true },
    payload: { discount: 250 },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidBill() enforces discount >= 0 && discount <= 100',
  },
  {
    id: 8,
    name: 'Terminal state tampering on paid bill',
    collectionPath: '/shops/owner1/bills/bill_paid',
    operation: 'update',
    actor: { uid: 'owner1', email: 'owner@example.com', email_verified: true },
    payload: { status: 0, finalPrice: 0 },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'existing().status == 0 terminal lock for non-admin updates',
  },
  {
    id: 9,
    name: 'Orphaned food referencing non-existent category',
    collectionPath: '/shops/owner1/foods/food2',
    operation: 'create',
    actor: { uid: 'owner1', email: 'owner@example.com', email_verified: true },
    payload: { name: 'Matcha', categoryId: 'missing_cat', price: 45000, ownerId: 'owner1' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'existsAfter(/databases/$(database)/documents/shops/$(shopId)/categories/$(incoming().categoryId))',
  },
  {
    id: 10,
    name: 'Immutable ownerId modification on category update',
    collectionPath: '/shops/owner1/categories/cat1',
    operation: 'update',
    actor: { uid: 'owner1', email: 'owner@example.com', email_verified: true },
    payload: { ownerId: 'attacker2', name: 'Hijacked' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'incoming().ownerId == existing().ownerId',
  },
  {
    id: 11,
    name: 'Client-forged backdated createdAt timestamp',
    collectionPath: '/shops/owner1/tables/table2',
    operation: 'create',
    actor: { uid: 'owner1', email: 'owner@example.com', email_verified: true },
    payload: { name: 'Bàn 2', status: 'Trống', activeBillId: '', ownerId: 'owner1', createdAt: '2020-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'incoming().createdAt == request.time',
  },
  {
    id: 12,
    name: 'Cross-user profile read attempt',
    collectionPath: '/users/owner1',
    operation: 'get',
    actor: { uid: 'attacker2', email: 'attacker@example.com', email_verified: true },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isOwner(userId) || isAdmin()',
  },
];
