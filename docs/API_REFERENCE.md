# ISKCON VOICE – REST API Reference

Base URL: `http://localhost:5000/api` (or configured `VITE_API_URL`)

## Health
- `GET /api/health` — Returns API status (`200 OK`).

## Authentication (`/api/auth`)
- `POST /api/auth/register` — Registers a new user (`role` is always `'user'`). Returns `{ user, token }`.
- `POST /api/auth/login` — Authenticates email/password and returns `{ user, token }`.
- `POST /api/auth/admin/login` — Dedicated Administrator login; verifies credentials AND requires `role === 'admin'` or `role === 'super_admin'` (`403` for normal users).
- `POST /api/auth/forgot-password` — Generates a 15-minute SHA-256-hashed reset token and emails the verification reset link via SMTP (`503` if SMTP is not configured).
- `POST /api/auth/reset-password` — Validates reset token + expiry and updates password with bcrypt.
- `GET /api/auth/me` — *(Auth required)* Returns current user profile (and admin `permissions` if admin/super_admin).
- `PATCH /api/auth/profile` — *(Auth required)* Updates `fullName` only.
- `PATCH /api/auth/password` — *(Auth required)* Updates password after verifying `currentPassword`.
- `GET /api/auth/google/status` — Returns `{ enabled, passwordResetEnabled }`.
- `GET /api/auth/google` — Starts Google OAuth 2.0 flow.
- `GET /api/auth/google/callback` — Completes OAuth verification and redirects to frontend `/auth/callback` with JWT fragment.

## Public Portal & Departments
- `GET /api/portal/settings` — Public non-sensitive portal contact/notice configuration.
- `GET /api/portal/announcements` — Public/user feed of currently published temple & department announcements.
- `GET /api/departments` — *(Auth required)* Lists active departments (`?activeOnly=false` returns all).

## Reports & Private Attachments (`/api/reports`)
- `POST /api/reports` — *(Auth required)* Submits a new report (`departmentId`, `reportType`, `title`, `description`, `priority`: `Low | Medium | High | Urgent`, `anonymous`) with non-sequential `reportId` (`IV-YY-XXXXXX`).
- `GET /api/reports/my` — *(Auth required)* Paginated list of reports owned by the authenticated user (never exposes `internalRemarks`). Supports `search`, `status`, `departmentId`, `sortOrder`, `page`, `pageSize`.
- `GET /api/reports/department-queue` — *(Auth required)* Returns reports assigned to the caller as department in-charge or handler; redacts submitter identity to `"Anonymous Devotee"` when `anonymous = true`.
- `GET /api/reports/:id` — *(Auth required, Owner or Admin/Super Admin)* Returns report details, attachments metadata, and activity timeline (`internalRemarks` returned only to Admin/Super Admin).
- `POST /api/reports/:id/attachments` — *(Auth required, Report Owner only)* Multipart upload (`attachments`, max 3 per report, 5 MB each, magic-byte validated JPG/JPEG/PNG/PDF).
- `GET /api/reports/:id/attachments/:attachmentId/signed-url` — *(Auth required, Owner or Admin)* Generates a 120-second signed private download/preview URL.
- `GET /api/reports/:id/attachments/:attachmentId/download` — *(Verified Bearer JWT or attachment HMAC token)* Streams local private vault file securely.

## Suggestions (`/api/suggestions`)
- `POST /api/suggestions` — *(Auth required)* Submits a new community suggestion (`departmentId`, `title`, `description`, `anonymous`) with unique `suggestionId` (`IV-SUG-YY-XXXXXX`).
- `GET /api/suggestions/my` — *(Auth required)* Paginated list of suggestions submitted by the authenticated user (strips `internalRemarks`).

## Administrator Endpoints (`/api/admin`)
All endpoints require `Authorization: Bearer <token>`, `role` in `['admin', 'super_admin']`, AND matching granular permission for regular `admin` accounts (`super_admin` has unrestricted access).

- `GET /api/admin/stats` — Aggregated KPI counts (`totalUsers`, `totalReports`, `totalSuggestions`, lifecycle statuses, `attentionReports`, `recentActivities`), daily/weekly/monthly trends, department metrics, suggestion acceptance rate, and priority breakdown.
- `GET /api/admin/directory` — Minimal active user/staff names and IDs for assignee & in-charge selection dropdowns.
- `GET /api/admin/reports` *(Permission: `manageReports`)* — Paginated, searchable, filterable list of all reports (`departmentId`, `status`, `priority`, `reportType`, `startDate`, `endDate`, `showArchived`, `search`).
- `PATCH /api/admin/reports/:id` *(Permission: `manageReports`)* — Updates status (`Submitted`, `Pending`, `In Progress`, `Resolved`, `Rejected`, `Reopened`, `Archived`), priority (`Low`, `Medium`, `High`, `Urgent`), department, assignee, user-visible remarks (`adminRemarks`), admin-only `internalRemarks`, `moderationFlag` (`None`, `Duplicate`, `Inappropriate`), or archive state and appends immutable `ActivityLog` entries.
- `GET /api/admin/suggestions` *(Permission: `manageSuggestions`)* — Paginated/searchable list of all community suggestions.
- `PATCH /api/admin/suggestions/:id` *(Permission: `manageSuggestions`)* — Updates suggestion status (`Submitted`, `Under Review`, `Accepted`, `Rejected`, `Implemented`), department, `adminResponse`, and `internalRemarks`.
- `GET /api/admin/departments` — Departments with `totalReports`, `openReports`, `resolvedReports`, `resolutionRate`, `avgResolutionHours`, `totalSuggestions`, and `inCharge`.
- `GET /api/admin/departments/:id/reports` *(Permission: `manageDepartments`)* — Recent reports & suggestions belonging to a specific department.
- `POST /api/admin/departments` *(Permission: `manageDepartments`)* — Creates a department and logs the action.
- `PATCH /api/admin/departments/:id` *(Permission: `manageDepartments`)* — Updates department name, description, in-charge, or active status and logs the action.
- `DELETE /api/admin/departments/:id` *(Permission: `manageDepartments`)* — Deletes a department **only if zero reports/suggestions reference it** (`409 Conflict` otherwise).
- `GET /api/admin/users` *(Permission: `manageUsers`)* — Lists registered community users (`role: 'user'`) with submission counts (no password hashes).
- `GET /api/admin/users/:id/history` *(Permission: `manageUsers`)* — Returns user profile plus full submitted report & suggestion history.
- `PATCH /api/admin/users/:id` *(Permission: `manageUsers`)* — Activates or deactivates a normal community user account (blocks modifying admin accounts here).
- `GET /api/admin/announcements` *(Permission: `manageAnnouncements`)* — Lists all announcements (drafts + published).
- `POST /api/admin/announcements` *(Permission: `manageAnnouncements`)* — Creates an announcement (`General | Department | Maintenance | Event | Urgent`).
- `PATCH /api/admin/announcements/:id` *(Permission: `manageAnnouncements`)* — Edits content or publishes/unpublishes an announcement.
- `DELETE /api/admin/announcements/:id` *(Permission: `manageAnnouncements`)* — Permanently deletes an announcement and logs the deletion.
- `GET /api/admin/activity-logs` *(Permission: `viewActivityLogs`)* — Immutable audit log across `report`, `suggestion`, `department`, `user`, `announcement`, `admin`, and `settings`.
- `PUT /api/admin/settings` *(Permission: `manageSettings`)* — Updates singleton `PortalSettings`.

## Super Admin Exclusive Endpoints (`/api/admin/admins`)
Strictly enforced by `requireSuperAdmin` (`req.user.role === 'super_admin'`). Returns `403` for normal users and regular admins.

- `GET /api/admin/admins` — Lists all `super_admin` and `admin` accounts and their permissions.
- `POST /api/admin/admins` — Creates a new administrator account with bcrypt password hashing and customizable granular permissions.
- `PATCH /api/admin/admins/:id` — Updates an administrator's `permissions`, `isActive` state, or `role` (`admin` / `super_admin`), enforcing self-protection and last-active-Super-Admin safeguards.
