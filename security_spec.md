# Security Specification — ReachPulse Studio

## 1. Data Invariants
1. Every document in `channels`, `posts`, `autoReplyRules`, and `audits` belongs strictly to one authenticated, email-verified user (`ownerId == request.auth.uid`).
2. `ownerId` and `createdAt` are immortal fields: they must equal `request.auth.uid` and `request.time` on create and must never change on update.
3. No unauthenticated or cross-user read, list, create, update, or delete is permitted.
4. Every string field and array field has strict size bounds to prevent storage exhaustion.
5. Every document ID matches `^[a-zA-Z0-9_\-]+$` and length `<= 128`.
6. Once a post transitions to `published`, its metrics (`reach`, `views`, `likes`, `comments`, `shares`, `saves`) may be updated, while editing copy/schedule/status backward is allowed only through explicit owner-scoped actions (never ghost fields).

## 2. Dirty Dozen Adversarial Payloads
1. Unauthenticated read on `/posts` → `PERMISSION_DENIED`
2. Authenticated unverified email write to `/posts/p1` → `PERMISSION_DENIED`
3. Cross-user read `/posts/otherUsersPost` → `PERMISSION_DENIED`
4. Shadow field injection on create (`isAdmin: true`) → `PERMISSION_DENIED`
5. Identity spoofing on create (`ownerId: "victimUid"`) → `PERMISSION_DENIED`
6. Forged past/future `createdAt` timestamp on create → `PERMISSION_DENIED`
7. Oversized ID `/posts/aaa...150chars` → `PERMISSION_DENIED`
8. Invalid platform enum (`platform: "myspace"`) → `PERMISSION_DENIED`
9. Negative metrics poisoning (`reach: -500`) → `PERMISSION_DENIED`
10. Unbounded keywords array (`keywords` with 50 items) → `PERMISSION_DENIED`
11. Unscoped `list` query without `where('ownerId', '==', uid)` → `PERMISSION_DENIED`
12. Owner mutation on update (`ownerId` changed to another UID) → `PERMISSION_DENIED`
