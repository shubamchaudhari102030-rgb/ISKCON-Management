# ISKCON VOICE – Security Design

## Authentication & Privilege Boundaries
- **No Self-Selected Roles:** `POST /api/auth/register` and Google OAuth provisioning ignore any client-supplied `role` field and strictly assign `role: 'user'`.
- **Server-Side Admin Provisioning:** Admin accounts are created only via trusted database/CLI seed (`backend/scripts/createAdmin.js`) or by an existing administrator through `PATCH /api/admin/users/:id` (with safeguards preventing self-demotion/deactivation or removing the last active administrator).
- **JWT Verification:** Every protected route executes `requireAuth`, verifying the HMAC-SHA256 JWT (`JWT_SECRET`), confirming the user exists in MongoDB, and verifying `isActive === true`.
- **No Secrets in Frontend:** MongoDB URIs, `JWT_SECRET`, `GOOGLE_CLIENT_SECRET`, and `CLOUDINARY_API_SECRET` exist exclusively inside `backend/.env`.

## Authorization & IDOR Prevention
- **Reports:** `GET /api/reports/my` scopes strictly to `{ user: req.user._id, isArchived: false }`. `GET /api/reports/:id` checks `req.user.role === 'admin' || report.user.equals(req.user._id)`.
- **Anonymous Department Protection:** When `report.anonymous === true`, portal administrators still see verified submitter details for accountability, while department-in-charge queue views (`GET /api/reports/department-queue`) redact submitter identity to `"Anonymous Devotee"` and omit emails.
- **Immutable Client Fields:** Normal users cannot set or mutate `status`, `adminRemarks`, `assignedTo`, `resolvedAt`, or `isArchived`, and cannot delete reports (`DELETE` disabled; archive mechanism used instead).

## File Upload & Private Storage Security
- **Validation:** Uploads allow only `JPG`, `JPEG`, `PNG`, and `PDF`, maximum `5 MB` per file, maximum `3` attachments per report.
- **Magic-Byte Inspection:** Server inspects binary file signatures (`FFD8FF`, `89504E47`, `%PDF`) before persisting, blocking disguised executables or scripts.
- **Private Delivery:** Files are never placed in a public static folder. Cloudinary uploads use authenticated/private access mode with 120-second signed URLs; local fallback stores files outside any static directory and serves them only via HMAC-signed short-lived download tokens or verified JWT authorization.

## API Hardening
- `helmet` security headers
- Strict `cors` origin policy
- `express-rate-limit` throttling on authentication & report submission routes
- Zod request validation + MongoDB `ObjectId` format checks + sanitized Mongoose queries
- Safe CSV formula neutralization on admin CSV exports
