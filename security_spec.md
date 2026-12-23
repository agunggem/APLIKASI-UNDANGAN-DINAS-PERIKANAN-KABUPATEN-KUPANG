# Security Specification — E-Undangan Pemkab Kupang

## 1. Relationship Mapping & Master Source of Truth
- **Super Admin (Bootstrapped)**: `agunggem64@gmail.com` with `request.auth.token.email_verified == true`. Controls `/adminInvites` and `/admins`, and may inspect/manage all `/invitations` and subcollections across OPDs.
- **OPD Admin Allowlist (`/adminInvites/{inviteId}`)**: Only Super Admin can create/delete invites. Each invite binds a verified Google email to a locked `opd` name.
- **Active OPD Admin (`/admins/{userId}`)**: Claimed once by the matching verified Google user (`userId == request.auth.uid`) using an existing `inviteId` whose `email == request.auth.token.email` and `opd == incoming().opd`. Revoking `/admins/{userId}` synchronously revokes write/create privileges for OPD admins.
- **Invitations (`/invitations/{invitationId}`)**: Owned by `ownerId`. An OPD Admin can only create/update/read/delete invitations where `ownerId == request.auth.uid` and `opd == get(/databases/$(database)/documents/admins/$(request.auth.uid)).data.opd`. Archived invitations (`status == 'archived'`) are terminal-locked against non-Super Admin mutation.
- **Participants (`/invitations/{invitationId}/participants/{participantId}`)**: Child subcollection gated via Master Gate `get(/databases/$(database)/documents/invitations/$(invitationId))`. Access requires owning the parent invitation (or being Super Admin) and parent not archived on mutations.

## 2. Core Data Invariants
1. No unverified user (`email_verified != true`) may perform any write or privileged read.
2. No user can self-assign `super_admin` or create `/admins/{uid}` without a matching `/adminInvites/{inviteId}` issued by Super Admin for their exact verified email and OPD.
3. Every document ID on single-document operations (`get`, `create`, `update`, `delete`) must satisfy `^[a-zA-Z0-9_\-]+$` with length `<= 128`.
4. Every string field enforces strict `.size()` bounds synchronized with `firebase-blueprint.json`.
5. Timestamps (`createdAt`, `updatedAt`) strictly equal `request.time`; `createdAt` and `ownerId` are immutable after creation.
6. No PII blanket reads: `adminInvites`, `admins`, and `participants` (emails, WhatsApp numbers) are strictly scoped to Super Admin or their direct owner.
7. Archived invitations (`status == 'archived'`) are terminal-locked against OPD admin updates.

## 3. The "Dirty Dozen" Adversarial Payloads (Must All Be Rejected)
1. **Unverified Admin Email Spoof**: Token has `email: "agunggem64@gmail.com"` with `email_verified: false` attempting to list `/adminInvites`.
2. **Self-Assigned Admin Escalation**: Regular user `uid-attacker` creating `/admins/uid-attacker` with fake `inviteId: "fake_id"` or `role: "super_admin"`.
3. **OPD Tampering on Claim**: Invited user for `"DINAS KESEHATAN"` trying to claim `/admins/{uid}` with `opd: "SEKRETARIAT DAERAH"`.
4. **Shadow Field Injection (Ghost Field)**: Owner creating `/invitations/inv1` with an undeclared key `isApprovedByBupati: true`.
5. **Owner Identity Spoofing**: Admin A creating `/invitations/inv2` with `ownerId: "admin-b-uid"`.
6. **Immutable Field Overwrite**: Owner updating `/invitations/inv1` and changing `ownerId` or `createdAt`.
7. **Client Timestamp Forgery**: Creating `/invitations/inv1` with client-supplied `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
8. **Resource Poisoning via Oversized ID**: Creating `/invitations/<200-char-id>` or ID containing `../$bad`.
9. **Value Poisoning via Oversized String / Wrong Type**: Updating `/invitations/inv1` with `waTemplate` > 1500 chars or `participantCount: "ten"`.
10. **Terminal State Violation**: Non-Super Admin attempting to update an invitation whose existing `status == "archived"`.
11. **Orphaned Participant Write**: Creating `/invitations/nonexistent/participants/p1` where parent `/invitations/nonexistent` does not exist.
12. **Cross-Tenant PII Read / Blanket List**: Admin A attempting `get` or `list` on `/invitations/{adminBInvId}/participants` or `/admins/{adminBUid}`.
