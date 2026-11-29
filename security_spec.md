# F.CUTS Admin Panel V3.0 – Security Specification (Phase 0)

## 1. Data Invariants
1. **Default-Deny Baseline**: Every unspecified document path is denied (`allow read, write: if false`).
2. **Identity & Email Verification**: All admin/staff operations require `request.auth != null && request.auth.token.email_verified == true`.
3. **RBAC Role Authority**: Role lookup reads strictly from trusted `admins/{uid}` or `team_members/{uid}` (or bootstrapped Super Admin email `hamazamotaz@gmail.com` with `email_verified == true`). Self-assignment or elevation of `role` is rejected.
4. **Immutable Audit Trail**: `audit_logs` cannot be updated or deleted by any client.
5. **Temporal & Creator Integrity**: `createdAt` must equal `request.time` on creation and remain immutable on update; `updatedAt` must equal `request.time` on update.
6. **Master Gate on Subcollections**: `clients/{clientId}/activities/*` and `projects/{projectId}/comments/*` verify parent existence via `exists(...)`.
7. **PII Isolation**: Client emails/phones, staff records, orders, messages, sessions, and backups are never publicly readable. Only published `portfolio_items`, enabled `services`, and `site_settings/global` are readable by the public website.
8. **No Secrets in Firestore**: `ai_configs` never accepts or stores raw API keys.

## 2. The Dirty Dozen Adversarial Payloads
1. Unauthenticated read on `/clients/{id}` -> `PERMISSION_DENIED`.
2. Unverified-email user claiming bootstrapped admin email (`email_verified: false`) -> `PERMISSION_DENIED`.
3. Non-staff authenticated Google user attempting to list `/orders` -> `PERMISSION_DENIED`.
4. `viewer` role attempting to create a `/projects/{id}` -> `PERMISSION_DENIED`.
5. `video_editor` role attempting to delete `/projects/{id}` or change `admins/{uid}` -> `PERMISSION_DENIED`.
6. Client sending a shadow field `isSuperAdmin: true` in `/clients/{id}` -> `PERMISSION_DENIED` (`hasOnly` check).
7. Oversized 1.5KB document ID in `/projects/{longId}` -> `PERMISSION_DENIED` (`isValidId`).
8. Spoofing `createdBy` to another UID during `/clients/{id}` create -> `PERMISSION_DENIED`.
9. Spoofing client-side `createdAt` timestamp instead of `request.time` -> `PERMISSION_DENIED`.
10. Attempting to mutate immutable `createdAt` or `createdBy` on `/projects/{id}` update -> `PERMISSION_DENIED`.
11. Attempting to update or delete an `/audit_logs/{id}` entry -> `PERMISSION_DENIED`.
12. `content_manager` attempting to write `/backups/{id}` or `/site_settings/global` -> `PERMISSION_DENIED`.
