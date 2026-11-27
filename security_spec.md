# Security Specification — AruSaku Firestore Rules

## 1. Data Invariants
1. Every document under `/users/{userId}` belongs strictly to the verified Google-authenticated user (`request.auth.uid == userId && request.auth.token.email_verified == true`).
2. A category or transaction cannot exist without its parent `/users/{userId}` document (`exists(...) || existsAfter(...)` during atomic migration batches).
3. `uid` / `ownerId`, `id`, and `createdAt` are immutable once created.
4. Every string field has strict length bounds and regex checks where structured (`id`, `date`, `time`).
5. `createdAt` and `updatedAt` MUST equal `request.time` on creation/update; client-forged timestamps are rejected.
6. No shadow/ghost fields are allowed (`keys().hasOnly(...)` on create, `affectedKeys().hasOnly(...)` on update).
7. `allow list` queries strictly evaluate `resource.data.ownerId == request.auth.uid` without invoking `get()` or `exists()`.

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read/write**: `request.auth == null` reading `/users/u1/transactions/t1`.
2. **Unverified email write**: `request.auth.token.email_verified == false` writing `/users/u1`.
3. **Cross-user read**: Authenticated `u2` reading `/users/u1/transactions/t1`.
4. **Identity spoofing on create**: Authenticated `u1` creating `/users/u1/transactions/t1` with `ownerId: "u2"`.
5. **Shadow/Ghost field injection**: Creating transaction with extra `"isAdmin": true` key.
6. **ID path poisoning**: Writing `/users/u1/transactions/bad..id$!` failing `isValidId()`.
7. **Denial-of-wallet oversized note**: Writing `note` with 500 characters (`> 160`).
8. **Invalid date format**: Writing `date: "27-11-2026"` failing `^[0-9]{4}-[0-9]{2}-[0-9]{2}$`.
9. **Negative or zero amount**: Writing `amount: 0` or `amount: -5000`.
10. **Negative tip**: Writing `tip: -100`.
11. **Immutable ownerId/createdAt mutation**: Updating `ownerId` or `createdAt` on an existing transaction.
12. **Client-forged server timestamp**: Creating transaction with `createdAt` set to a manual client timestamp instead of `request.time`.
