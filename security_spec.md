# Security Specification & Payload-First TDD (`security_spec.md`)

## 1. Data Invariants
1. **Authentication & Verification**: Every read/write on application collections (`admins`, `users`, `teachers`, `classes`, `questions`, `answers`) requires `request.auth != null` and `request.auth.token.email_verified == true`.
2. **RBAC & Admin Bootstrap**: Only the bootstrapped admin (`alifersilva0707@gmail.com` with `email_verified == true`) or UIDs registered in `/admins/{uid}` have Director (`diretor`) privileges. Self-assignment of `role: 'diretor'` in `/users/{userId}` is strictly denied for non-admins.
3. **Referential Integrity**: An `Answer` document cannot be created unless its referenced `questionId` exists in `/questions/{questionId}`.
4. **Identity Integrity**: On `Answer` creation by a non-admin teacher, `teacherUid` must strictly equal `request.auth.uid` and `teacherEmail` must strictly equal `request.auth.token.email`.
5. **PII Isolation**: `users/{userId}` and `teachers/{teacherId}` contain PII (`email`, `name`). Non-admins can only read their own `/users/{userId}` document or `/teachers` documents matching their verified `request.auth.token.email`.
6. **Temporal Integrity & Immutability**: `createdAt`/`submittedAt` and `updatedAt` must equal `request.time`. On update, `createdAt`/`submittedAt`, `createdBy`, `id`, and `teacherUid` are immutable.
7. **Volumetric & Key Boundaries**: All document IDs match `^[a-zA-Z0-9_\-]+$` (<= 128 chars). All strings enforce `.size()` bounds matching `firebase-blueprint.json`. All creates enforce `hasAll()` + `hasOnly()`; all updates enforce `affectedKeys().hasOnly(...)` per action.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Write**: Create `/questions/q-999` with `request.auth = null` -> `PERMISSION_DENIED`.
2. **Unverified Email Spoofing**: Create `/classes/c-999` with `email: 'alifersilva0707@gmail.com'`, `email_verified: false` -> `PERMISSION_DENIED`.
3. **Privilege Escalation (Self-Assigned Role)**: Non-admin creates `/users/{uid}` with `role: 'diretor'` -> `PERMISSION_DENIED`.
4. **Shadow / Ghost Field Injection**: Create `/classes/c-999` with valid fields plus `isVerified: true` -> `PERMISSION_DENIED`.
5. **ID Poisoning**: Create `/classes/bad.id$with!junk` -> `PERMISSION_DENIED`.
6. **Resource Exhaustion (Oversized String)**: Create `/questions/q-999` with `title` length > 500 chars -> `PERMISSION_DENIED`.
7. **Unbounded Array Injection**: Create `/teachers/t-999` with `salas` array of 50 items (> 30 max) -> `PERMISSION_DENIED`.
8. **Orphaned Answer Creation**: Create `/answers/ans-999` referencing a non-existent `questionId: 'q-missing'` -> `PERMISSION_DENIED`.
9. **Identity Spoofing on Answer**: Non-admin creates `/answers/ans-999` with `teacherUid: 'other-uid'` -> `PERMISSION_DENIED`.
10. **PII Blanket Read / Scrape**: Non-admin reads `/users/other-uid` or lists `/teachers` without matching email -> `PERMISSION_DENIED`.
11. **Client Timestamp Forgery**: Create `/questions/q-999` with a backdated `createdAt` string instead of `request.time` -> `PERMISSION_DENIED`.
12. **Immortal Field Tampering**: Non-admin updates `/answers/ans-1` attempting to modify `submittedAt`, `questionId`, or `teacherUid` -> `PERMISSION_DENIED`.
