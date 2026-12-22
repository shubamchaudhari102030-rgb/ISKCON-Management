# ISKCON VOICE – System Architecture (MERN Stack)

## High-Level Structure

The project is split into two completely independent applications under the root repository:

- `frontend/` — React 19 + TypeScript + Vite + Tailwind CSS v4 + React Router SPA
- `backend/` — Node.js + Express.js REST API + Mongoose (MongoDB Atlas) + JWT + Google OAuth + Private Storage (Cloudinary / local private vault)
- `docs/` — Architecture, API, and Security documentation

```text
[ React + Vite Frontend (Port 5173) ]
               |
               | HTTPS + Bearer JWT (Authorization header)
               v
[ Express.js REST API (Port 5000) ]
   ├── routes/        -> Route mapping & rate limiting
   ├── middleware/    -> Auth (JWT), Role Guard (Admin), Zod validation, Multer, Error handler
   ├── controllers/   -> HTTP request/response orchestration
   ├── services/      -> Business logic, Report ID generation, Private Storage, Analytics, Seeding
   ├── models/        -> Mongoose schemas, indexes, validation rules
   └── config/        -> Environment, MongoDB connection, Cloudinary setup
               |
      +--------+--------+
      |                 |
      v                 v
[ MongoDB Atlas ]  [ Private Storage ]
                   (Cloudinary authenticated delivery
                    or private non-public local vault)
```

## Core Collections (MongoDB)

1. `users`: Stores registered community members and administrators (`role: 'user' | 'admin'`), bcrypt password hashes (excluded by default), and Google OAuth linkage.
2. `departments`: Community departments (`isActive`, optional `inCharge` user reference). Referenced departments cannot be deleted; administrators deactivate them instead.
3. `reports`: Submitted reports with cryptographically non-sequential `reportId` (`IV-YY-XXXXXX`), `user` reference, `department` reference, `reportType`, `description`, `priority`, `anonymous` flag, `status`, `adminRemarks`, `assignedTo`, `isArchived`, and `resolvedAt`.
4. `reportattachments`: Private file metadata (`storageProvider`, `storageKey`, `fileName`, `fileType`, `fileSize`) linked to parent `Report`.
5. `reportactivitylogs`: Immutable audit log capturing every submission, status change, priority change, assignment, remark update, and archive action.
6. `portalsettings`: Singleton community portal configuration (contact email, phone, review hours, announcement notice, anonymous reporting policy).
