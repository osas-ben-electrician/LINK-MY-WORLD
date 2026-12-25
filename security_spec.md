# Security Specification — LINK MY WORLD Member Private Dashboard

## 1. Data Invariants
1. **Strict Member Isolation**: A member can only read/write their own `/members/{memberId}` profile and `/member_avatars/{memberId}` photo. Listing `/members` or `/member_avatars` is forbidden.
2. **Email Confirmation Link Required**: Write operations require `request.auth.token.email_verified == true`.
3. **Approval Gate (No Self-Approval)**: On submission creation, `status` must equal `'pending'` and `adminNote` must equal `''`. Members can never modify `status` or `adminNote` on update.
4. **Terminal / Moderation State Locking**: Members cannot edit submissions whose status is `'blocked'` or `'suspended'`.
5. **Public Visibility**: Unauthenticated visitors can only read/list `/submissions` where `status == 'live'`. Pending, blocked, and suspended listings are strictly private to their owner.
6. **Zero Generated Verification Codes**: Account verification uses Firebase's email confirmation link (`sendEmailVerification`) and password reset link (`sendPasswordResetEmail`).

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. **Self-Approval on Create**: `POST /submissions/x` with `status: "live"` -> DENIED.
2. **Status Escalation on Update**: Member updates own `'pending'` listing with `status: "live"` -> DENIED.
3. **Cross-Member Profile Read**: User B reads `/members/{userA}` -> DENIED.
4. **Cross-Member Profile List**: User B queries `/members` -> DENIED.
5. **Cross-Member Submission Delete**: User B deletes User A's submission -> DENIED.
6. **Unverified Email Write**: Account with `email_verified: false` creates `/submissions/x` -> DENIED.
7. **Shadow Ghost Field**: Create `/members/{uid}` with `isAdmin: true` -> DENIED (`hasOnly`).
8. **Admin Note Forgery**: Member updates own submission `adminNote: "Approved"` -> DENIED.
9. **Owner UID Spoofing**: Member creates submission with `ownerId: "victimUid"` -> DENIED.
10. **Edit Blocked Listing**: Member modifies `description` on own `'blocked'` submission -> DENIED.
11. **Oversized Image Blob**: Member writes `dataUrl` > 150KB to `/submission_media/{id}` -> DENIED.
12. **Script URL Injection**: Member submits `url: "javascript:alert(1)"` -> DENIED (`^https?://.+`).
