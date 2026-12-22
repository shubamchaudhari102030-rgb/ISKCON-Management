# ISKCON VOICE – Department Problem & Suggestion Reporting Portal (MERN Stack)

A production-quality, secure, mobile-first **MERN Stack** (MongoDB, Express.js, React, Node.js) community reporting and administration portal built for ISKCON devotees, students, residents, and administrators.

## Project Structure

The project is organized into **two independent folders** plus root documentation:

```text
├── frontend/               # Independent React + TypeScript + Vite + Tailwind CSS SPA
│   ├── public/             # Brand SVG logo & favicon
│   ├── src/
│   │   ├── components/     # Reusable UI, forms, layouts, report cards, admin drawer
│   │   ├── contexts/       # JWT AuthContext
│   │   ├── hooks/          # Dynamic departments & portal settings hooks
│   │   ├── lib/            # Typed REST API client (fetch + Bearer JWT)
│   │   ├── pages/          # Public, Devotee, and Admin pages
│   │   ├── routes/         # ProtectedRoute & AdminRoute guards
│   │   ├── services/       # Report & Admin API service functions
│   │   ├── types/          # TypeScript interfaces
│   │   └── utils/          # Zod schemas, constants, formatters, error handling
│   ├── tests/              # Validation & React UI / route guard tests
│   ├── .env.example
│   ├── package.json
│   └── vite.config.ts
│
├── backend/                # Independent Node.js + Express + Mongoose REST API
│   ├── config/             # Environment config, MongoDB Atlas connection, Cloudinary config
│   ├── controllers/        # Express route controllers
│   ├── middleware/         # JWT auth, Admin guard, Zod validation, Multer, rate limits, errors
│   ├── models/             # Mongoose schemas (User, Department, Report, Attachment, ActivityLog, PortalSettings)
│   ├── routes/             # Express routers
│   ├── scripts/            # Trusted CLI admin provisioning script
│   ├── services/           # Business logic, private storage (Cloudinary / local vault), seeding
│   ├── tests/              # Supertest + MongoDB integration & security tests
│   ├── utils/              # Report ID generator, magic-byte file validator, Zod schemas
│   ├── .env.example
│   ├── app.js
│   ├── package.json
│   └── server.js
│
├── docs/                   # Architecture, API Reference, and Security Documentation
│   ├── ARCHITECTURE.md
│   ├── API_REFERENCE.md
│   └── SECURITY.md
│
├── .gitignore
├── package.json            # Convenience workspace scripts
└── README.md
```

---

## Prerequisites

- **Node.js** 20+ (tested on Node v24)
- **MongoDB Atlas** cluster (or local MongoDB URI)
- Optional: **Cloudinary** account for private cloud attachment storage (automatically falls back to a private non-public local vault in `backend/private_uploads/` if omitted)
- Optional: **Google Cloud OAuth 2.0** credentials for *"Continue with Google"*

---

## Installation (Independent Setup)

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env`:
```env
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:5173
BACKEND_URL=http://localhost:5000
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/iskcon_voice?retryWrites=true&w=majority
JWT_SECRET=use-a-long-random-64-char-secret
ATTACHMENT_TOKEN_SECRET=use-another-long-random-secret
# Optional SMTP (required for Forgot Password email links)
SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
SMTP_FROM=ISKCON VOICE <noreply@iskconvoice.org>
```

Start the backend independently:
```bash
npm run dev
```
On startup, the backend connects to MongoDB and automatically seeds all **14 official community departments** (`Internal Management Seva (IMS)`, `Kitchen Management`, `Cleanliness Management`, `Deity Seva Management`, `Water Management`, `Accounts & Morning Programme`, `EM & Arjuna Management`, `Sadhana Card Management`, `Board Management`, `Health Management`, `Vehicle Management`, `Maintenance Management`, `Guest Management`, `Event Management`) and default portal settings idempotently.

To migrate an existing database that previously had legacy departments:
```bash
npm run seed:departments --prefix backend
```

### 2. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
```

Edit `frontend/.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend independently:
```bash
npm run dev
```
The frontend runs on `http://localhost:5173` and communicates with the Express backend on `http://localhost:5000`.

---

## Super Admin & Admin Account Creation

New users registering through the public UI or Google OAuth **always receive `role: 'user'`**. Never hardcode admin credentials in frontend code.

To promote an existing user or create the **initial Super Admin** (or an Admin) via trusted server-side CLI:

```bash
cd backend
# Create initial Super Admin (default --role super_admin)
node scripts/createAdmin.js --email superadmin@yourtemple.org --password StrongPassword123 --name "Head Admin" --role super_admin

# Or create/promote a regular Admin directly:
node scripts/createAdmin.js --email admin@yourtemple.org --password StrongPassword123 --name "Temple Admin" --role admin
```

*(Alternatively, set `INITIAL_SUPER_ADMIN_EMAIL`, `INITIAL_SUPER_ADMIN_PASSWORD`, and `INITIAL_SUPER_ADMIN_NAME` in `backend/.env` before starting the server — it creates the initial `super_admin` once if none exists yet. Once signed in at `/admin/login`, a Super Admin can create and manage additional Admin accounts directly from the **Admin Management** UI.)*

---

## Google OAuth Configuration

1. In [Google Cloud Console](https://console.cloud.google.com/apis/credentials), create an **OAuth 2.0 Client ID** (Web application).
2. Add **Authorized redirect URI**: `http://localhost:5000/api/auth/google/callback` (and your production backend callback URL).
3. Add `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_CALLBACK_URL` to `backend/.env`.

---

## Cloudinary Private File Storage

To store report attachments (`JPG`, `JPEG`, `PNG`, `PDF`, max 5 MB, max 3 files) in Cloudinary:
1. Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in `backend/.env`.
2. Files are uploaded with `type: 'authenticated'` (never public URLs) and delivered exclusively via short-lived (120-second) signed URLs after verifying report ownership or admin privileges.

---

## Running Tests & Production Build

Run independently inside each folder or from root:

```bash
# Backend security & API integration tests (Express + Supertest + MongoDB)
cd backend && npm test

# Frontend TypeScript check, unit tests & production build
cd frontend && npm run lint && npm test && npm run build
```

Or from root:
```bash
npm test
npm run build:frontend
```

---

## Production Deployment

- **Backend:** Deploy `backend/` to Render, Railway, Fly.io, or AWS/VPS with `NODE_ENV=production`, `MONGODB_URI`, strong `JWT_SECRET` & `ATTACHMENT_TOKEN_SECRET`, `CLIENT_URL` (your Vercel frontend URL), `BACKEND_URL`, and optional Google/Cloudinary env vars. Start command: `npm start`.
- **Frontend:** Deploy `frontend/` to **Vercel** (set Root Directory to `frontend` and configure `VITE_API_URL=https://your-backend-domain.com/api`). `frontend/vercel.json` handles SPA routing and security headers.

Additional technical details are available in:
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- [docs/API_REFERENCE.md](docs/API_REFERENCE.md)
- [docs/SECURITY.md](docs/SECURITY.md)
