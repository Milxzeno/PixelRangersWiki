# Pixel Rangers Wiki — Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Owner-Isolated Profiles & Trackers**: `/users/{userId}` and `/users/{userId}/tracker/{trackerId}` may only be read, created, or updated by the verified authenticated owner (`request.auth.uid == userId && request.auth.token.email_verified == true`), or read by an admin.
2. **Identity Binding**: Every document in `/users/{userId}` and `/users/{userId}/tracker/{trackerId}` MUST store `uid == request.auth.uid`, and `uid` and `createdAt` are immutable after creation.
3. **Server Timestamp Integrity**: All `createdAt` and `updatedAt` fields MUST equal `request.time`.
4. **Admin-Only Wiki Mutations**: Public wiki collections (`wiki_units`, `wiki_gear`, `wiki_items`, `wiki_codes`, `wiki_evolutions`) allow unauthenticated public `get` and `list` (bounded by non-PII game data and `limit`), while `create`, `update`, and `delete` are strictly restricted to verified admins (`isAdmin()`).
5. **Strict Key & Size Bounds**: Every write validates `keys().hasAll(...)` and `keys().hasOnly(...)`, string `.size()` limits, bounded list lengths (`<= 50`), and regex-safe document IDs (`^[a-zA-Z0-9_\-]+$`).

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Profile Read**: `GET /users/user_abc` without auth -> `PERMISSION_DENIED`.
2. **Cross-User Profile Read (PII Leak)**: `GET /users/user_b` signed in as `user_a` -> `PERMISSION_DENIED`.
3. **Cross-User Tracker Spoof**: `CREATE /users/user_a/tracker/state` with `{ uid: "user_b", ... }` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection on Profile**: `CREATE /users/user_a` with `{ uid: "user_a", displayName: "Player", isAdmin: true, createdAt: serverTimestamp, updatedAt: serverTimestamp }` -> `PERMISSION_DENIED`.
5. **Client-Forged Timestamp**: `CREATE /users/user_a` with `createdAt: "2020-01-01T00:00:00Z"` -> `PERMISSION_DENIED`.
6. **Immutable UID Mutation**: `UPDATE /users/user_a/tracker/state` changing `uid` -> `PERMISSION_DENIED`.
7. **Unbounded Array Exhaustion**: `UPDATE /users/user_a/tracker/state` with `redeemedCodes` having 51 items -> `PERMISSION_DENIED`.
8. **ID Poisoning**: `CREATE /users/123$bad!` -> `PERMISSION_DENIED`.
9. **Non-Admin Wiki Unit Create**: `CREATE /wiki_units/hacked_unit` as regular signed-in user -> `PERMISSION_DENIED`.
10. **Non-Admin Wiki Code Update**: `UPDATE /wiki_codes/code_1` as regular signed-in user -> `PERMISSION_DENIED`.
11. **Unverified Admin Email Spoof**: Request where `email == adminEmail` but `email_verified == false` -> `PERMISSION_DENIED`.
12. **Oversized String DoS**: `CREATE /users/user_a` with `displayName` length 500 -> `PERMISSION_DENIED`.
