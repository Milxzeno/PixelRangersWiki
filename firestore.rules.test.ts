/**
 * Security Rules Verification Spec (Dirty Dozen Test Matrix)
 * Used with @firebase/rules-unit-testing against Firestore Emulator.
 */
export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Profile Read',
    operation: 'get',
    path: 'users/user_abc',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-User Profile Read (PII Leak)',
    operation: 'get',
    path: 'users/user_b',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-User Tracker Spoof',
    operation: 'create',
    path: 'users/user_a/tracker/state',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { uid: 'user_b', redeemedCodes: [], bookmarkedIds: [] },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow Field Injection on Profile',
    operation: 'create',
    path: 'users/user_a',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { uid: 'user_a', displayName: 'Player', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Client-Forged Timestamp',
    operation: 'create',
    path: 'users/user_a',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { uid: 'user_a', displayName: 'Player', createdAt: '2020-01-01T00:00:00Z', updatedAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Immutable UID Mutation on Tracker',
    operation: 'update',
    path: 'users/user_a/tracker/state',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { uid: 'user_b', redeemedCodes: ['WELCOME'], bookmarkedIds: [] },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Unbounded Array Exhaustion (> 50 items)',
    operation: 'update',
    path: 'users/user_a/tracker/state',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: {
      uid: 'user_a',
      redeemedCodes: Array.from({ length: 51 }, (_, i) => `CODE_${i}`),
      bookmarkedIds: [],
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'ID Poisoning via Invalid Characters',
    operation: 'create',
    path: 'users/123$bad!',
    auth: { uid: '123$bad!', email: 'bad@example.com', email_verified: true },
    payload: { uid: '123$bad!', displayName: 'Bad' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Non-Admin Wiki Unit Create',
    operation: 'create',
    path: 'wiki_units/hacked_unit',
    auth: { uid: 'user_a', email: 'user@example.com', email_verified: true },
    payload: { id: 'hacked_unit', name: 'Hacked' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Non-Admin Wiki Code Update',
    operation: 'update',
    path: 'wiki_codes/code_1',
    auth: { uid: 'user_a', email: 'user@example.com', email_verified: true },
    payload: { status: 'Expired' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Unverified Admin Email Spoof',
    operation: 'create',
    path: 'wiki_codes/code_spoof',
    auth: { uid: 'attacker', email: 'zunnedheart@gmail.com', email_verified: false },
    payload: { id: 'code_spoof', code: 'FREE999' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Oversized String DoS on Profile',
    operation: 'create',
    path: 'users/user_a',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { uid: 'user_a', displayName: 'A'.repeat(500) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 13,
    name: 'Non-Admin Wiki Evolution Create',
    operation: 'create',
    path: 'wiki_evolutions/unit_a__to__unit_b',
    auth: { uid: 'user_a', email: 'user@example.com', email_verified: true },
    payload: { id: 'unit_a__to__unit_b', fromUnitId: 'unit_a', toUnitId: 'unit_b' },
    expected: 'PERMISSION_DENIED',
  },
];
